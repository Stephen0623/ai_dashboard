import { NextResponse } from "next/server";
import { fetchPRs, enrichPRsWithReviews, fetchCopilotMetrics, fetchCopilotBreakdowns } from "@/lib/github";
import { fetchStories } from "@/lib/ado";
import { generateMockData } from "@/lib/mock-data";
import type { DashboardData, KPIData, WeeklyTrend, SprintVelocity } from "@/lib/types";

/* ══════════════════════════════════════════════════════════════════
 *  数据源切换逻辑（统一由 .env.local 控制）
 *  ─────────────────────────────────────────────────────────────────
 *  当 GITHUB_TOKEN 存在时 → 拉取真实 GitHub / ADO 数据
 *  当 GITHUB_TOKEN 缺失时 → 自动降级为 Mock 数据
 *
 *  配置项统一在 .env.local 中管理，详见该文件注释。
 *  ══════════════════════════════════════════════════════════════════ */
const USE_MOCK = !process.env.GITHUB_TOKEN;

function computeKPI(data: Pick<DashboardData, "prs" | "copilot_daily" | "stories" | "sprints">): KPIData {
  const { prs, copilot_daily, stories } = data;

  const mergedPRs = prs.filter((p) => p.merged_at);
  const leadTimes = mergedPRs
    .map((p) => (new Date(p.merged_at!).getTime() - new Date(p.created_at).getTime()) / 3600000)
    .sort((a, b) => a - b);
  const medianLT = leadTimes.length > 0 ? leadTimes[Math.floor(leadTimes.length / 2)] : 0;

  const agingDays = prs.map((p) => {
    const end = p.merged_at ? new Date(p.merged_at).getTime()
      : p.closed_at ? new Date(p.closed_at).getTime() : Date.now();
    return (end - new Date(p.created_at).getTime()) / 86400000;
  });
  const avgAging = agingDays.length > 0 ? agingDays.reduce((a, b) => a + b, 0) / agingDays.length : 0;

  const totalAccepted = copilot_daily.reduce((s, d) => s + d.accepted_lines, 0);
  const totalSuggested = copilot_daily.reduce((s, d) => s + d.suggested_lines, 0);

  const completedStates = ["Closed", "Done", "Resolved"];
  const velocity = stories
    .filter((s) => completedStates.includes(s.state) && s.story_points)
    .reduce((s, st) => s + (st.story_points || 0), 0);

  const avgComments = prs.length > 0
    ? prs.reduce((s, p) => s + p.review_comments + p.issue_comments, 0) / prs.length : 0;
  const avgActiveUsers = copilot_daily.length > 0
    ? copilot_daily.reduce((s, d) => s + d.active_users, 0) / copilot_daily.length : 0;

  const weeks = new Set(prs.filter(p => p.merged_at).map(p => {
    const d = new Date(p.merged_at!);
    const onejan = new Date(d.getFullYear(), 0, 1);
    return Math.ceil(((d.getTime() - onejan.getTime()) / 86400000 + onejan.getDay() + 1) / 7);
  }));

  return {
    lead_time_h: Math.round(medianLT * 10) / 10,
    pr_aging_days: Math.round(avgAging * 10) / 10,
    deploy_freq_week: weeks.size > 0 ? Math.round(mergedPRs.length / weeks.size * 10) / 10 : 0,
    merge_rate: prs.length > 0 ? mergedPRs.length / prs.length : 0,
    copilot_accept_rate: totalSuggested > 0 ? totalAccepted / totalSuggested : 0,
    velocity_sp: velocity,
    comments_per_pr: Math.round(avgComments * 10) / 10,
    active_copilot_users: Math.round(avgActiveUsers),
    total_prs: prs.length,
    total_merged: mergedPRs.length,
  };
}

function computeWeeklyTrends(prs: DashboardData["prs"]): WeeklyTrend[] {
  const merged = prs.filter((p) => p.merged_at);
  const byWeek = new Map<string, { count: number; lts: number[] }>();
  merged.forEach((p) => {
    const d = new Date(p.merged_at!);
    const wk = `W${Math.ceil((d.getDate()) / 7 + d.getMonth() * 4.3)}`;
    const entry = byWeek.get(wk) || { count: 0, lts: [] };
    entry.count++;
    entry.lts.push((d.getTime() - new Date(p.created_at).getTime()) / 3600000);
    byWeek.set(wk, entry);
  });
  return Array.from(byWeek.entries())
    .slice(-12)
    .map(([week, { count, lts }]) => ({
      week,
      merge_count: count,
      lead_time_h: Math.round((lts.reduce((a, b) => a + b, 0) / lts.length) * 10) / 10,
      deploy_freq: count,
    }));
}

function computeSprintVelocity(stories: DashboardData["stories"]): SprintVelocity[] {
  const byIter = new Map<string, { completed: number; total: number }>();
  stories.forEach((s) => {
    const sp = s.story_points || 0;
    const iter = s.iteration.split("\\").pop() || s.iteration;
    const entry = byIter.get(iter) || { completed: 0, total: 0 };
    entry.total += sp;
    if (["Closed", "Done", "Resolved"].includes(s.state)) entry.completed += sp;
    byIter.set(iter, entry);
  });
  return Array.from(byIter.entries()).map(([sprint, { completed, total }]) => ({
    sprint,
    completed_sp: completed,
    remaining_sp: total - completed,
    total_sp: total,
  }));
}

export async function GET() {
  try {
    if (USE_MOCK) {
      const data = generateMockData();
      return NextResponse.json(data);
    }

    /* ── 并行拉取所有数据源 ── */
    const [rawPRs, copilot_daily, stories, copilotBreakdowns] = await Promise.all([
      fetchPRs(),
      fetchCopilotMetrics(),
      fetchStories(),
      fetchCopilotBreakdowns(),
    ]);

    /* ── 逐 PR 补充 Review 数据（review_rounds / changes_requested / approved） ── */
    const prs = await enrichPRsWithReviews(rawPRs);

    const sprints = computeSprintVelocity(stories);
    const kpi = computeKPI({ prs, copilot_daily, stories, sprints });
    const weekly_trends = computeWeeklyTrends(prs);

    const data: DashboardData = {
      kpi, weekly_trends, prs, copilot_daily, stories, sprints,
      copilot_languages: copilotBreakdowns.languages,
      copilot_editors: copilotBreakdowns.editors,
    };
    return NextResponse.json(data);
  } catch (err: any) {
    console.error("[Dashboard API Error]", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

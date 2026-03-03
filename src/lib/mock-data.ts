import type {
  PRRecord, CopilotDayMetric, StoryRecord,
  WeeklyTrend, KPIData, DashboardData, SprintVelocity, CopilotLanguage, CopilotEditor,
} from "./types";

function daysAgo(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString();
}

function randomBetween(a: number, b: number) {
  return Math.round((a + Math.random() * (b - a)) * 10) / 10;
}

const authors = ["alice", "bob", "carol", "dave", "eve", "frank"];
const repos = ["frontend-app", "backend-api", "infra-config"];

function makePRs(): PRRecord[] {
  const prs: PRRecord[] = [];
  for (let i = 1; i <= 120; i++) {
    const createdDaysAgo = Math.floor(Math.random() * 90);
    const merged = Math.random() > 0.15;
    const mergedDaysAgo = merged ? Math.max(0, createdDaysAgo - Math.floor(Math.random() * 5) - 1) : null;
    const closed = merged || Math.random() > 0.5;
    prs.push({
      number: i,
      title: `PR #${i}: ${["Fix bug", "Add feature", "Refactor", "Update deps", "Improve perf"][i % 5]} in module ${String.fromCharCode(65 + (i % 8))}`,
      state: merged ? "closed" : closed ? "closed" : "open",
      author: authors[i % authors.length],
      created_at: daysAgo(createdDaysAgo),
      merged_at: mergedDaysAgo !== null ? daysAgo(mergedDaysAgo) : null,
      closed_at: closed ? daysAgo(Math.max(0, createdDaysAgo - 2)) : null,
      review_comments: Math.floor(Math.random() * 12),
      issue_comments: Math.floor(Math.random() * 8),
      review_rounds: Math.floor(1 + Math.random() * 4),
      changes_requested: Math.floor(Math.random() * 3),
      approved: Math.floor(1 + Math.random() * 2),
      repo: repos[i % repos.length],
      base_ref: "main",
    });
  }
  return prs;
}

function makeCopilotDaily(): CopilotDayMetric[] {
  const metrics: CopilotDayMetric[] = [];
  for (let i = 28; i >= 0; i--) {
    const suggested = Math.floor(800 + Math.random() * 600);
    metrics.push({
      date: daysAgo(i).split("T")[0],
      suggested_lines: suggested,
      accepted_lines: Math.floor(suggested * (0.25 + Math.random() * 0.15)),
      active_users: Math.floor(8 + Math.random() * 12),
      chat_turns: Math.floor(20 + Math.random() * 40),
      chat_engaged_users: Math.floor(5 + Math.random() * 8),
    });
  }
  return metrics;
}

function makeStories(): StoryRecord[] {
  const states = ["New", "Active", "Closed", "Resolved", "Done"];
  const sprints = ["Sprint 23", "Sprint 24", "Sprint 25"];
  const stories: StoryRecord[] = [];
  for (let i = 1; i <= 45; i++) {
    stories.push({
      id: 1000 + i,
      title: `User Story ${i}: ${["Login flow", "Dashboard", "API endpoint", "Search", "Export"][i % 5]}`,
      state: states[Math.floor(Math.random() * states.length)],
      iteration: sprints[Math.floor(i / 16)],
      story_points: [1, 2, 3, 5, 8, 13][Math.floor(Math.random() * 6)],
      changed_date: daysAgo(Math.floor(Math.random() * 60)),
    });
  }
  return stories;
}

function makeWeeklyTrends(): WeeklyTrend[] {
  const trends: WeeklyTrend[] = [];
  for (let w = 12; w >= 1; w--) {
    const mc = Math.floor(5 + Math.random() * 15);
    trends.push({
      week: `W${52 - w + 1}`,
      merge_count: mc,
      lead_time_h: randomBetween(4, 36),
      deploy_freq: mc,
    });
  }
  return trends;
}

function makeSprintVelocity(): SprintVelocity[] {
  return [
    { sprint: "Sprint 23", completed_sp: 34, remaining_sp: 8, total_sp: 42 },
    { sprint: "Sprint 24", completed_sp: 41, remaining_sp: 5, total_sp: 46 },
    { sprint: "Sprint 25", completed_sp: 29, remaining_sp: 13, total_sp: 42 },
  ];
}

function makeCopilotEditors(): CopilotEditor[] {
  const editors = [
    { editor: "VS Code", active_users: 14, suggested_lines: 8200, accepted_lines: 3280 },
    { editor: "JetBrains IDE", active_users: 6, suggested_lines: 3400, accepted_lines: 1190 },
    { editor: "Neovim", active_users: 2, suggested_lines: 900, accepted_lines: 405 },
    { editor: "Visual Studio", active_users: 3, suggested_lines: 1500, accepted_lines: 525 },
  ];
  return editors.map((e) => ({
    ...e,
    active_users: Math.floor(e.active_users * (0.85 + Math.random() * 0.3)),
    suggested_lines: Math.floor(e.suggested_lines * (0.85 + Math.random() * 0.3)),
    accepted_lines: Math.floor(e.accepted_lines * (0.85 + Math.random() * 0.3)),
  }));
}

function makeCopilotLanguages(): CopilotLanguage[] {
  const langs = [
    { language: "TypeScript", suggested_lines: 4200, accepted_lines: 1680 },
    { language: "Python", suggested_lines: 3100, accepted_lines: 1085 },
    { language: "Java", suggested_lines: 2400, accepted_lines: 840 },
    { language: "Go", suggested_lines: 1800, accepted_lines: 720 },
    { language: "C#", suggested_lines: 1200, accepted_lines: 420 },
    { language: "YAML", suggested_lines: 600, accepted_lines: 330 },
    { language: "SQL", suggested_lines: 500, accepted_lines: 175 },
  ];
  return langs.map((l) => ({
    ...l,
    suggested_lines: Math.floor(l.suggested_lines * (0.85 + Math.random() * 0.3)),
    accepted_lines: Math.floor(l.accepted_lines * (0.85 + Math.random() * 0.3)),
  }));
}

export function generateMockData(): DashboardData {
  const prs = makePRs();
  const copilot_daily = makeCopilotDaily();
  const stories = makeStories();
  const weekly_trends = makeWeeklyTrends();
  const sprints = makeSprintVelocity();
  const copilot_languages = makeCopilotLanguages();
  const copilot_editors = makeCopilotEditors();

  const mergedPRs = prs.filter((p) => p.merged_at);
  const leadTimes = mergedPRs.map((p) => {
    const created = new Date(p.created_at).getTime();
    const merged = new Date(p.merged_at!).getTime();
    return (merged - created) / 3600000;
  });
  leadTimes.sort((a, b) => a - b);
  const medianLT = leadTimes[Math.floor(leadTimes.length / 2)] || 0;

  const agingDays = prs.map((p) => {
    const created = new Date(p.created_at).getTime();
    const end = p.merged_at ? new Date(p.merged_at).getTime()
      : p.closed_at ? new Date(p.closed_at).getTime() : Date.now();
    return (end - created) / 86400000;
  });
  const avgAging = agingDays.reduce((a, b) => a + b, 0) / agingDays.length;

  const totalAccepted = copilot_daily.reduce((s, d) => s + d.accepted_lines, 0);
  const totalSuggested = copilot_daily.reduce((s, d) => s + d.suggested_lines, 0);

  const completedStates = ["Closed", "Done", "Resolved"];
  const velocity = stories
    .filter((s) => completedStates.includes(s.state) && s.story_points)
    .reduce((s, st) => s + (st.story_points || 0), 0);

  const avgComments = prs.reduce((s, p) => s + p.review_comments + p.issue_comments, 0) / prs.length;
  const avgActiveUsers = copilot_daily.reduce((s, d) => s + d.active_users, 0) / copilot_daily.length;

  const kpi: KPIData = {
    lead_time_h: Math.round(medianLT * 10) / 10,
    pr_aging_days: Math.round(avgAging * 10) / 10,
    deploy_freq_week: Math.round(mergedPRs.length / 12 * 10) / 10,
    merge_rate: mergedPRs.length / prs.length,
    copilot_accept_rate: totalAccepted / totalSuggested,
    velocity_sp: velocity,
    comments_per_pr: Math.round(avgComments * 10) / 10,
    active_copilot_users: Math.round(avgActiveUsers),
    total_prs: prs.length,
    total_merged: mergedPRs.length,
  };

  return { kpi, weekly_trends, prs, copilot_daily, stories, sprints, copilot_languages, copilot_editors };
}

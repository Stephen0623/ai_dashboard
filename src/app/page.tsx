"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  Clock, GitPullRequest, CheckCircle2,
  Sparkles, Rocket, Gauge,
  ArrowRight, TrendingUp, TrendingDown, Minus,
  Activity, Filter, ChevronDown,
  Users, GitMerge,
} from "lucide-react";
import {
  AreaChart, Area, BarChart, Bar, LineChart, Line,
  ResponsiveContainer,
} from "recharts";
import {
  MergeTrendChart, PRAgingDistribution, ReviewRoundsChart, CommentsBubbleChart,
  CopilotTrendChart, CopilotUsersChart, CopilotLanguageChart, CopilotEditorChart,
  VelocityChart,
} from "@/components/charts";
import type { DashboardData, PRRecord, KPIData, WeeklyTrend } from "@/lib/types";
import { cn } from "@/lib/utils";

type KPIKey = "lead_time" | "pr_aging" | "deploy_freq" | "merge_rate" | "copilot_accept" | "velocity";

const TIME_RANGES = [
  { label: "Last 4 Weeks", days: 28 },
  { label: "Last 8 Weeks", days: 56 },
  { label: "Last 12 Weeks", days: 84 },
  { label: "Last 6 Months", days: 180 },
] as const;

function recomputeKPI(prs: PRRecord[], data: DashboardData): KPIData {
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

  const weeks = new Set(mergedPRs.map((p) => {
    const d = new Date(p.merged_at!);
    const onejan = new Date(d.getFullYear(), 0, 1);
    return Math.ceil(((d.getTime() - onejan.getTime()) / 86400000 + onejan.getDay() + 1) / 7);
  }));

  const avgComments = prs.length > 0
    ? prs.reduce((s, p) => s + p.review_comments + p.issue_comments, 0) / prs.length : 0;

  return {
    lead_time_h: Math.round(medianLT * 10) / 10,
    pr_aging_days: Math.round(avgAging * 10) / 10,
    deploy_freq_week: weeks.size > 0 ? Math.round(mergedPRs.length / weeks.size * 10) / 10 : 0,
    merge_rate: prs.length > 0 ? mergedPRs.length / prs.length : 0,
    copilot_accept_rate: data.kpi.copilot_accept_rate,
    velocity_sp: data.kpi.velocity_sp,
    comments_per_pr: Math.round(avgComments * 10) / 10,
    active_copilot_users: data.kpi.active_copilot_users,
    total_prs: prs.length,
    total_merged: mergedPRs.length,
  };
}

type KPIStatus = "good" | "warning" | "critical";

function getStatus(value: number, thresholds: [number, number], invert = false): KPIStatus {
  const [good, warn] = thresholds;
  if (!invert) return value >= good ? "good" : value >= warn ? "warning" : "critical";
  return value <= good ? "good" : value <= warn ? "warning" : "critical";
}

const statusStyles: Record<KPIStatus, { dot: string }> = {
  good:     { dot: "bg-[#76bc21]" },
  warning:  { dot: "bg-[#f39c12]" },
  critical: { dot: "bg-[#c0392b]" },
};

/* ── Sparkline: mini area chart ── */
function SparklineArea({ data, dataKey, color, id }: { data: Record<string, unknown>[]; dataKey: string; color: string; id: string }) {
  return (
    <ResponsiveContainer width="100%" height={52}>
      <AreaChart data={data} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
        <defs>
          <linearGradient id={`grad-${id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.3} />
            <stop offset="100%" stopColor={color} stopOpacity={0.03} />
          </linearGradient>
        </defs>
        <Area type="monotone" dataKey={dataKey} stroke={color} strokeWidth={2.5} fill={`url(#grad-${id})`} dot={false} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

/* ── Sparkline: mini bar chart ── */
function SparklineBar({ data, dataKey, color }: { data: Record<string, unknown>[]; dataKey: string; color: string }) {
  return (
    <ResponsiveContainer width="100%" height={52}>
      <BarChart data={data} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
        <Bar dataKey={dataKey} fill={color} fillOpacity={0.6} radius={[2, 2, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

/* ── Sparkline: mini line chart ── */
function SparklineLine({ data, dataKey, color }: { data: Record<string, unknown>[]; dataKey: string; color: string }) {
  return (
    <ResponsiveContainer width="100%" height={52}>
      <LineChart data={data} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
        <Line type="monotone" dataKey={dataKey} stroke={color} strokeWidth={2.5} dot={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}

/* ── Circular Progress Ring (SVG donut for KPI visualization) ── */
function CircularProgress({ value, color, size = 120, strokeWidth = 10 }: { value: number; color: string; size?: number; strokeWidth?: number }) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const pct = Math.min(Math.max(value, 0), 100);
  const offset = circumference * (1 - pct / 100);
  const c = size / 2;
  return (
    <svg width={size} height={size} className="transform -rotate-90">
      <circle cx={c} cy={c} r={radius} fill="none" stroke="#e8ece8" strokeWidth={strokeWidth} />
      <circle cx={c} cy={c} r={radius} fill="none" stroke={color} strokeWidth={strokeWidth}
        strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={offset}
        className="ring-progress"
        style={{ "--ring-circumference": `${circumference}`, "--ring-offset": `${offset}` } as React.CSSProperties}
      />
    </svg>
  );
}

/* ── Summary Stat Mini Card ── */
function SummaryStatCard({ icon: Icon, label, value, color }: { icon: React.ElementType; label: string; value: string | number; color: string }) {
  return (
    <div className="flex items-center gap-3 px-5 py-4 rounded-xl bg-white border border-[#e8ece8] shadow-fluent-2 card-animate">
      <div className="p-2.5 rounded-xl" style={{ backgroundColor: color + "15" }}>
        <Icon className="h-5 w-5" style={{ color }} strokeWidth={2} />
      </div>
      <div>
        <p className="text-2xl font-extrabold text-[#1a2e1a] tabular-nums leading-none">{value}</p>
        <p className="text-xs text-[#5a6b5a] font-medium mt-0.5">{label}</p>
      </div>
    </div>
  );
}

interface BigKPIProps {
  title: string;
  value: string;
  subtitle: string;
  icon: React.ElementType;
  status: KPIStatus;
  trend: "up" | "down" | "neutral";
  trendLabel: string;
  color: string;
  iconBg: string;
  sparkline: React.ReactNode;
  onClick?: () => void;
  ringValue: number;
}

function BigKPI({ title, value, subtitle, icon: Icon, status, trend, trendLabel, color, iconBg, sparkline, onClick, ringValue }: BigKPIProps) {
  const ss = statusStyles[status];
  return (
    <div
      onClick={onClick}
      className={cn(
        "card-animate rounded-xl bg-white shadow-fluent-4 overflow-hidden flex flex-col transition-all duration-200 border border-[#e8ece8]",
        onClick && "cursor-pointer hover:shadow-fluent-8 hover:scale-[1.01] active:scale-[0.99]"
      )}
    >
      {/* Color accent top bar */}
      <div className="h-1.5 w-full" style={{ background: `linear-gradient(90deg, ${color}, ${color}88)` }} />

      {/* Header: title on its own line, icon floated right */}
      <div className="flex items-start justify-between px-4 pt-2.5 pb-0">
        <div className="flex items-center gap-1.5 min-w-0">
          <div className="w-1 self-stretch rounded-full flex-shrink-0" style={{ background: `linear-gradient(180deg, ${color}, ${color}33)` }} />
          <p className="text-lg font-black leading-tight tracking-tight" style={{ color, letterSpacing: '-0.02em' }}>{title}</p>
        </div>
        <div className="flex items-center gap-1.5 flex-shrink-0">
          <span className={cn("w-2.5 h-2.5 rounded-full glow-pulse", ss.dot)} />
          <div className="p-1.5 rounded-lg" style={{ backgroundColor: iconBg }}>
            <Icon className="h-4 w-4" style={{ color }} strokeWidth={2.5} />
          </div>
        </div>
      </div>

      {/* Center: Ring Chart + Value Overlay */}
      <div className="flex-1 flex items-center justify-center px-3 py-0.5">
        <div className="relative flex items-center justify-center">
          <CircularProgress value={ringValue} color={color} size={132} strokeWidth={9} />
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <p
              className="font-black tracking-tight tabular-nums number-animate leading-none"
              style={{
                color,
                fontSize: value.length <= 3 ? 40 : value.length <= 5 ? 32 : value.length <= 7 ? 26 : 22,
              }}
            >{value}</p>
            <p className="text-[12px] text-[#5a6b5a] mt-0.5 text-center leading-tight max-w-[95px] font-semibold">{subtitle}</p>
          </div>
        </div>
      </div>

      {/* Sparkline Trend */}
      <div className="px-1">{sparkline}</div>

      {/* Footer: Trend */}
      <div className="flex items-center justify-between px-4 pb-2.5 pt-0.5">
        <div className="flex items-center gap-1.5">
          {trend === "up" && <TrendingUp className="h-[18px] w-[18px] text-[#3d6410]" />}
          {trend === "down" && <TrendingDown className="h-[18px] w-[18px] text-[#c0392b]" />}
          {trend === "neutral" && <Minus className="h-[18px] w-[18px] text-[#8a9a8a]" />}
          <span className={cn(
            "text-sm font-bold",
            trend === "up" ? "text-[#3d6410]" : trend === "down" ? "text-[#c0392b]" : "text-[#8a9a8a]"
          )}>{trendLabel}</span>
        </div>
        {onClick && <p className="text-xs text-[#8a9a8a] font-semibold">Details ↗</p>}
      </div>
    </div>
  );
}

/* ── KPI Detail Modal ── */
const KPI_META: Record<KPIKey, { title: string; description: string; color: string; icon: React.ElementType }> = {
  lead_time:      { title: "Lead Time to Merge", description: "PR created → merged 的中位数时间趋势及分布", color: "#e67e22", icon: Clock },
  pr_aging:       { title: "PR Aging", description: "PR 平均存活天数分布与按仓库 Review Rounds", color: "#d35400", icon: GitPullRequest },
  deploy_freq:    { title: "Deploy Frequency", description: "以合并到默认分支频次近似生产部署（POC）", color: "#27ae60", icon: Rocket },
  merge_rate:     { title: "PR Merge Rate", description: "合并率趋势与逐 PR 评论密度分析", color: "#76bc21", icon: CheckCircle2 },
  copilot_accept: { title: "Copilot Accept Rate", description: "Copilot 接受率日趋势、活跃用户、语言与编辑器分布", color: "#2980b9", icon: Sparkles },
  velocity:       { title: "Velocity (Story Points)", description: "每 Sprint 完成/未完成故事点堆叠", color: "#8e44ad", icon: Gauge },
};

function KPIDetailModal({
  kpiKey, data, filteredTrends, filteredPRs, kpi, onClose,
}: {
  kpiKey: KPIKey;
  data: DashboardData;
  filteredTrends: WeeklyTrend[];
  filteredPRs: PRRecord[];
  kpi: KPIData;
  onClose: () => void;
}) {
  const meta = KPI_META[kpiKey];
  const Icon = meta.icon;

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", handleEsc);
    return () => document.removeEventListener("keydown", handleEsc);
  }, [onClose]);

  const renderCharts = () => {
    switch (kpiKey) {
      case "lead_time":
        return (
          <div className="space-y-6">
            <MergeTrendChart data={filteredTrends} />
          </div>
        );
      case "pr_aging":
        return (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <PRAgingDistribution prs={filteredPRs} />
            <ReviewRoundsChart prs={filteredPRs} />
          </div>
        );
      case "deploy_freq":
        return (
          <div className="space-y-6">
            <MergeTrendChart data={filteredTrends} />
          </div>
        );
      case "merge_rate":
        return (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <ReviewRoundsChart prs={filteredPRs} />
            <CommentsBubbleChart prs={filteredPRs} />
          </div>
        );
      case "copilot_accept":
        return (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <CopilotTrendChart data={data.copilot_daily} />
              <CopilotUsersChart data={data.copilot_daily} />
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <CopilotLanguageChart data={data.copilot_languages} />
              <CopilotEditorChart data={data.copilot_editors} />
            </div>
          </div>
        );
      case "velocity":
        return (
          <div className="space-y-6">
            <VelocityChart data={data.sprints} />
          </div>
        );
      default:
        return null;
    }
  };

  const getKPIValue = () => {
    switch (kpiKey) {
      case "lead_time": return `${kpi.lead_time_h}h`;
      case "pr_aging": return `${kpi.pr_aging_days}d`;
      case "deploy_freq": return `${kpi.deploy_freq_week}/w`;
      case "merge_rate": return `${(kpi.merge_rate * 100).toFixed(1)}%`;
      case "copilot_accept": return `${(kpi.copilot_accept_rate * 100).toFixed(1)}%`;
      case "velocity": return `${kpi.velocity_sp} SP`;
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 backdrop-blur-sm modal-overlay"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        className="relative w-[95vw] max-w-[1600px] max-h-[92vh] mt-[4vh] bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col modal-panel"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-8 py-5 border-b border-[#e2e8e2]" style={{ borderLeftWidth: 6, borderLeftColor: meta.color }}>
          <div className="flex items-center gap-4">
            <div className="p-3 rounded-xl" style={{ backgroundColor: meta.color + "18" }}>
              <Icon className="h-7 w-7" style={{ color: meta.color }} strokeWidth={2} />
            </div>
            <div>
              <h2 className="text-2xl font-extrabold text-[#1a2e1a] tracking-tight">{meta.title}</h2>
              <p className="text-sm text-[#5a6b5a] mt-0.5">{meta.description}</p>
            </div>
          </div>
          <div className="flex items-center gap-5">
            <div className="text-right">
              <p className="text-4xl font-extrabold tabular-nums tracking-tight" style={{ color: meta.color }}>{getKPIValue()}</p>
              <p className="text-xs text-[#5a6b5a]">Current Value</p>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-lg hover:bg-[#f0f5f0] transition-colors text-[#5a6b5a] hover:text-[#1a2e1a]"
            >
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-8">
          {renderCharts()}
        </div>

        {/* Modal Footer */}
        <div className="px-8 py-3 border-t border-[#e2e8e2] bg-[#f5f7f5] flex items-center justify-between">
          <p className="text-xs text-[#8a9a8a]">ESC 或点击背景关闭</p>
          <button
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#76bc21] text-white text-sm font-semibold hover:bg-[#5e9819] transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export default function OverviewPage() {
  const router = useRouter();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
  const [selectedRepo, setSelectedRepo] = useState<string>("all");
  const [selectedTime, setSelectedTime] = useState<number>(84);
  const [expandedKPI, setExpandedKPI] = useState<KPIKey | null>(null);

  const loadData = useCallback(() => {
    fetch("/api/dashboard")
      .then((r) => r.json())
      .then((d) => {
        setData(d);
        setLastUpdated(new Date());
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const repos = useMemo(() => {
    if (!data) return [];
    return Array.from(new Set(data.prs.map((p) => p.repo))).sort();
  }, [data]);

  const { filteredPRs, kpi, filteredTrends } = useMemo((): { filteredPRs: PRRecord[]; kpi: KPIData | null; filteredTrends: WeeklyTrend[] } => {
    if (!data) return { filteredPRs: [] as PRRecord[], kpi: null, filteredTrends: [] as WeeklyTrend[] };
    const cutoff = Date.now() - selectedTime * 86400000;
    let prs: PRRecord[] = data.prs.filter((p) => new Date(p.created_at).getTime() >= cutoff);
    if (selectedRepo !== "all") prs = prs.filter((p) => p.repo === selectedRepo);
    const weeksToKeep = Math.ceil(selectedTime / 7);
    const trends: WeeklyTrend[] = data.weekly_trends.slice(-weeksToKeep);
    return { filteredPRs: prs, kpi: recomputeKPI(prs, data), filteredTrends: trends };
  }, [data, selectedRepo, selectedTime]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="flex flex-col items-center gap-4">
          <div className="relative">
            <div className="h-16 w-16 rounded-full border-[3px] border-[#e2e8e2]" />
            <div className="absolute inset-0 h-16 w-16 animate-spin rounded-full border-[3px] border-[#76bc21] border-t-transparent" />
          </div>
          <p className="text-base font-medium text-[#5a6b5a]">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (!data || !kpi) return <p className="text-center text-[#c0392b] mt-20 text-lg">Failed to load data. Please refresh.</p>;

  // Sparkline data (from filtered PRs)
  const leadTimeSpark = filteredTrends.map((w) => ({ v: w.lead_time_h }));
  const prAgingSpark = (() => {
    const buckets = [
      { min: 0, max: 1 }, { min: 1, max: 3 }, { min: 3, max: 7 },
      { min: 7, max: 14 }, { min: 14, max: Infinity },
    ];
    return buckets.map(({ min, max }) => {
      const count = filteredPRs.filter((p) => {
        const created = new Date(p.created_at).getTime();
        const end = p.merged_at ? new Date(p.merged_at).getTime()
          : p.closed_at ? new Date(p.closed_at).getTime() : Date.now();
        const days = (end - created) / 86400000;
        return days >= min && days < max;
      }).length;
      return { v: count };
    });
  })();
  const deployFreqSpark = filteredTrends.map((w) => ({ v: w.deploy_freq }));
  const mergeRateSpark = filteredTrends.map((w) => ({
    v: Math.round((w.merge_count / Math.max(w.merge_count + 2, 1)) * 100),
  }));
  const acceptRateSpark = data.copilot_daily.map((d) => ({
    v: d.suggested_lines > 0 ? Math.round((d.accepted_lines / d.suggested_lines) * 1000) / 10 : 0,
  }));
  const velocitySpark = data.sprints.map((s) => ({ v: s.completed_sp }));

  // Ring progress values (0-100) for circular visualizations
  const ringLeadTime = Math.max(0, Math.min(100, 100 - (kpi.lead_time_h / 72) * 100));
  const ringPRAging = Math.max(0, Math.min(100, 100 - (kpi.pr_aging_days / 14) * 100));
  const ringDeployFreq = Math.min(100, (kpi.deploy_freq_week / 15) * 100);
  const ringMergeRate = kpi.merge_rate * 100;
  const ringCopilotAccept = Math.min(100, (kpi.copilot_accept_rate * 100 / 50) * 100);
  const ringVelocity = Math.min(100, (kpi.velocity_sp / 50) * 100);

  return (
    <div className="h-full flex flex-col gap-2.5 overflow-hidden">

      {/* ── Row 1: Header + Filters + Stats (compact single line) ── */}
      <div className="flex items-center justify-between gap-4 flex-shrink-0">
        <div className="flex items-center gap-4">
          <div className="border-l-4 border-[#76bc21] pl-3">
            <h1 className="text-3xl font-black tracking-tight text-[#1a2e1a] leading-none">Executive Overview</h1>
            <p className="text-sm text-[#5a6b5a] mt-0.5 font-medium">DORA · PR · AI · Delivery</p>
          </div>
          <div className="h-6 w-px bg-[#e2e8e2]" />
          {/* Inline filters */}
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-[#5a6b5a]" />
            <div className="relative">
              <select
                value={selectedTime}
                onChange={(e) => setSelectedTime(Number(e.target.value))}
                className="appearance-none pl-3 pr-8 py-1.5 rounded-lg border border-[#c5e68a] bg-white text-sm font-medium text-[#3a4a3a] cursor-pointer hover:border-[#76bc21] focus:outline-none transition-colors"
              >
                {TIME_RANGES.map((tr) => (
                  <option key={tr.days} value={tr.days}>{tr.label}</option>
                ))}
              </select>
              <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#5a6b5a] pointer-events-none" />
            </div>
            <div className="relative">
              <select
                value={selectedRepo}
                onChange={(e) => setSelectedRepo(e.target.value)}
                className="appearance-none pl-3 pr-8 py-1.5 rounded-lg border border-[#c5e68a] bg-white text-sm font-medium text-[#3a4a3a] cursor-pointer hover:border-[#76bc21] focus:outline-none transition-colors"
              >
                <option value="all">All Repos</option>
                {repos.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
              <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#5a6b5a] pointer-events-none" />
            </div>
            {(selectedRepo !== "all" || selectedTime !== 84) && (
              <button
                onClick={() => { setSelectedRepo("all"); setSelectedTime(84); }}
                className="px-3 py-1.5 rounded-lg bg-[#fdecea] text-sm font-semibold text-[#c0392b] hover:bg-[#f5b8b8] transition-colors"
              >
                Reset
              </button>
            )}
          </div>
        </div>
        {/* Right side: quick stats + drill down */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 text-sm text-[#5a6b5a]">
              <GitMerge className="h-5 w-5 text-[#e67e22]" />
              <span className="font-black text-[#1a2e1a] text-lg tabular-nums">{kpi.total_prs}</span> PRs
            </div>
            <div className="flex items-center gap-2 text-sm text-[#5a6b5a]">
              <CheckCircle2 className="h-5 w-5 text-[#76bc21]" />
              <span className="font-black text-[#1a2e1a] text-lg tabular-nums">{kpi.total_merged}</span> Merged
            </div>
            <div className="flex items-center gap-2 text-sm text-[#5a6b5a]">
              <Users className="h-5 w-5 text-[#2980b9]" />
              <span className="font-black text-[#1a2e1a] text-lg tabular-nums">{kpi.active_copilot_users}</span> Copilot
            </div>
          </div>
          <div className="h-5 w-px bg-[#e2e8e2]" />
          <div className="flex items-center gap-1.5 text-sm text-[#5a6b5a]">
            <Activity className="h-4 w-4" />
            {lastUpdated.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}
          </div>
          <button
            onClick={() => router.push("/drilldown")}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-[#76bc21] text-white font-bold text-sm hover:bg-[#5e9819] transition-colors shadow-sm"
          >
            Drill Down <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* ── Row 2: 6 KPI Cards ── */}
      <div className="grid grid-cols-6 gap-3 flex-shrink-0">
        <BigKPI
          title="Lead Time"
          value={`${kpi.lead_time_h}h`}
          subtitle="Created→Merged"
          icon={Clock}
          status={getStatus(kpi.lead_time_h, [24, 72], true)}
          trend={kpi.lead_time_h <= 24 ? "up" : "down"}
          trendLabel={kpi.lead_time_h <= 24 ? "DORA Elite" : "Above 24h"}
          color="#e67e22"
          iconBg="#fef3e6"
          sparkline={<SparklineLine data={leadTimeSpark} dataKey="v" color="#e67e22" />}
          onClick={() => setExpandedKPI("lead_time")}
          ringValue={ringLeadTime}
        />
        <BigKPI
          title="PR Aging"
          value={`${kpi.pr_aging_days}d`}
          subtitle="Avg open"
          icon={GitPullRequest}
          status={getStatus(kpi.pr_aging_days, [3, 7], true)}
          trend={kpi.pr_aging_days <= 3 ? "up" : "down"}
          trendLabel={kpi.pr_aging_days <= 3 ? "< 3d healthy" : "Needs attn"}
          color="#d35400"
          iconBg="#fdebd0"
          sparkline={<SparklineBar data={prAgingSpark} dataKey="v" color="#d35400" />}
          onClick={() => setExpandedKPI("pr_aging")}
          ringValue={ringPRAging}
        />
        <BigKPI
          title="Deploy Freq"
          value={`${kpi.deploy_freq_week}/w`}
          subtitle="Merges≈Deploy"
          icon={Rocket}
          status={getStatus(kpi.deploy_freq_week, [5, 2])}
          trend={kpi.deploy_freq_week >= 5 ? "up" : "down"}
          trendLabel={kpi.deploy_freq_week >= 5 ? "DORA High+" : "Below target"}
          color="#27ae60"
          iconBg="#e8f8f0"
          sparkline={<SparklineBar data={deployFreqSpark} dataKey="v" color="#27ae60" />}
          onClick={() => setExpandedKPI("deploy_freq")}
          ringValue={ringDeployFreq}
        />
        <BigKPI
          title="Merge Rate"
          value={`${(kpi.merge_rate * 100).toFixed(1)}%`}
          subtitle={`${kpi.total_merged}/${kpi.total_prs}`}
          icon={CheckCircle2}
          status={getStatus(kpi.merge_rate * 100, [80, 60])}
          trend={kpi.merge_rate >= 0.8 ? "up" : "down"}
          trendLabel={kpi.merge_rate >= 0.8 ? "> 80% stable" : "< 80%"}
          color="#76bc21"
          iconBg="#eef7dc"
          sparkline={<SparklineArea data={mergeRateSpark} dataKey="v" color="#76bc21" id="merge-rate" />}
          onClick={() => setExpandedKPI("merge_rate")}
          ringValue={ringMergeRate}
        />
        <BigKPI
          title="Copilot Accept"
          value={`${(kpi.copilot_accept_rate * 100).toFixed(1)}%`}
          subtitle="Accept/Suggest"
          icon={Sparkles}
          status={getStatus(kpi.copilot_accept_rate * 100, [30, 20])}
          trend={kpi.copilot_accept_rate >= 0.3 ? "up" : "down"}
          trendLabel={kpi.copilot_accept_rate >= 0.3 ? "> 30% target" : "< 30%"}
          color="#2980b9"
          iconBg="#e8f4fc"
          sparkline={<SparklineArea data={acceptRateSpark} dataKey="v" color="#2980b9" id="accept-rate" />}
          onClick={() => setExpandedKPI("copilot_accept")}
          ringValue={ringCopilotAccept}
        />
        <BigKPI
          title="Velocity"
          value={`${kpi.velocity_sp} SP`}
          subtitle="Story Points"
          icon={Gauge}
          status={getStatus(kpi.velocity_sp, [35, 20])}
          trend={kpi.velocity_sp >= 35 ? "up" : "neutral"}
          trendLabel={kpi.velocity_sp >= 35 ? "On track" : "Below cap"}
          color="#8e44ad"
          iconBg="#f4ecf7"
          sparkline={<SparklineBar data={velocitySpark} dataKey="v" color="#8e44ad" />}
          onClick={() => setExpandedKPI("velocity")}
          ringValue={ringVelocity}
        />
      </div>

      {/* ── Row 3: 2×2 Charts Grid (fills remaining space) ── */}
      <div className="flex-1 grid grid-cols-2 grid-rows-2 gap-3 min-h-0">
        <MergeTrendChart data={filteredTrends} fill />
        <VelocityChart data={data.sprints} fill />
        <CopilotTrendChart data={data.copilot_daily} fill />
        <PRAgingDistribution prs={filteredPRs} fill />
      </div>

      {/* ── KPI Detail Modal ── */}
      {expandedKPI && (
        <KPIDetailModal
          kpiKey={expandedKPI}
          data={data}
          filteredTrends={filteredTrends}
          filteredPRs={filteredPRs}
          kpi={kpi}
          onClose={() => setExpandedKPI(null)}
        />
      )}
    </div>
  );
}

"use client";

import {
  AreaChart, Area, BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  ComposedChart, ScatterChart, Scatter, ReferenceLine, Brush,
  type TooltipProps,
} from "recharts";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import type { WeeklyTrend, CopilotDayMetric, SprintVelocity, PRRecord, CopilotLanguage, CopilotEditor } from "@/lib/types";
import { useState } from "react";
import { ZoomIn, ZoomOut } from "lucide-react";
import { cn } from "@/lib/utils";

const COLORS = ["#76bc21", "#2980b9", "#f39c12", "#c0392b", "#1abc9c", "#5e9819"];

/* ─── Premium Chart Heading (Enterprise-grade style) ─── */
function ChartHeading({ title, description, badge, accentColor, action }: {
  title: string;
  description: string;
  badge?: string;
  accentColor: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between px-5 pt-4 pb-2">
      <div className="flex gap-3">
        <div className="w-1 self-stretch rounded-full mt-0.5" style={{ background: `linear-gradient(180deg, ${accentColor}, ${accentColor}44)` }} />
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2.5">
            <h3 className="text-[17px] font-extrabold text-[#1a2e1a] leading-none" style={{ letterSpacing: '-0.02em' }}>
              {title}
            </h3>
            {badge && (
              <span
                className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider leading-none"
                style={{ backgroundColor: accentColor + '18', color: accentColor, border: `1px solid ${accentColor}30` }}
              >
                {badge}
              </span>
            )}
          </div>
          <p className="text-[13px] text-[#6a7a6a] font-medium leading-none">{description}</p>
        </div>
      </div>
      {action && <div className="flex-shrink-0 mt-0.5">{action}</div>}
    </div>
  );
}

/* ─── Custom Tooltip ─── */
function BambooTooltip({ active, payload, label }: TooltipProps<number, string>) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-[#e2e8e2] rounded-lg shadow-fluent-8 px-4 py-3 min-w-[140px]">
      {label && <p className="text-sm font-bold text-[#1a2e1a] mb-2 border-b border-[#e2e8e2] pb-1.5">{label}</p>}
      {payload.map((entry) => (
        <div key={entry.name} className="flex items-center justify-between gap-4 py-0.5">
          <span className="flex items-center gap-1.5 text-sm text-[#5a6b5a]">
            <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: entry.color }} />
            {entry.name}
          </span>
          <span className="text-sm font-bold text-[#1a2e1a] tabular-nums">
            {typeof entry.value === "number"
              ? entry.name?.toLowerCase().includes("%") || entry.name?.toLowerCase().includes("rate") || entry.name?.toLowerCase().includes("accept")
                ? `${entry.value}%`
                : entry.value.toLocaleString()
              : entry.value}
          </span>
        </div>
      ))}
    </div>
  );
}

const axisStyle = { fontSize: 13, fill: "#5a6b5a", fontWeight: 500 };
const gridProps = { strokeDasharray: "3 3", stroke: "#e2e8e2" };

/* ── Merge Trend + Lead Time dual-axis ── */
export function MergeTrendChart({ data, highlight, fill }: { data: WeeklyTrend[]; highlight?: boolean; fill?: boolean }) {
  const [brushEnabled, setBrushEnabled] = useState(false);
  const avgLeadTime = data.reduce((s, d) => s + d.lead_time_h, 0) / data.length;

  return (
    <Card className={cn(highlight ? "ring-2 ring-[#76bc21]/40 shadow-fluent-8" : "", fill && "h-full flex flex-col")}>
      <ChartHeading
        title="Merge Frequency & Lead Time"
        description="Weekly deployment frequency & lead time for changes"
        badge="DORA"
        accentColor="#e67e22"
        action={
          <button onClick={() => setBrushEnabled((v) => !v)} title={brushEnabled ? "Disable range zoom" : "Enable range zoom"}
            className="p-1.5 rounded hover:bg-[#eef7dc] transition-colors text-[#5a6b5a] hover:text-[#3d6410]">
            {brushEnabled ? <ZoomOut className="h-4 w-4" /> : <ZoomIn className="h-4 w-4" />}
          </button>
        }
      />
      <CardContent className={fill ? "flex-1 min-h-0" : ""}>
        <ResponsiveContainer width="100%" height={fill ? "100%" : 300}>
          <ComposedChart data={data} margin={{ top: 4, right: 16, bottom: 4, left: 0 }}>
            <CartesianGrid {...gridProps} />
            <XAxis dataKey="week" tick={axisStyle} />
            <YAxis yAxisId="left" tick={axisStyle} label={{ value: "Merges", angle: -90, position: "insideLeft", style: { ...axisStyle, fontSize: 12 } }} />
            <YAxis yAxisId="right" orientation="right" tick={axisStyle} label={{ value: "Hours", angle: 90, position: "insideRight", style: { ...axisStyle, fontSize: 12 } }} />
            <Tooltip content={<BambooTooltip />} />
            <Legend iconSize={12} wrapperStyle={{ fontSize: 13, fontWeight: 600 }} />
            <ReferenceLine yAxisId="right" y={avgLeadTime} stroke="#f39c12" strokeDasharray="6 3" strokeWidth={1.5}
              label={{ value: `Avg ${avgLeadTime.toFixed(0)}h`, position: "insideTopRight", style: { fontSize: 13, fill: "#b07800", fontWeight: 600 } }} />
            <Bar yAxisId="left" dataKey="merge_count" name="Merges" fill="#76bc21" radius={[4, 4, 0, 0]} barSize={22} />
            <Line yAxisId="right" dataKey="lead_time_h" name="Lead Time (h)" stroke="#c0392b" strokeWidth={2.5} dot={{ r: 3, fill: "#c0392b" }} activeDot={{ r: 5 }} />
            {brushEnabled && <Brush dataKey="week" height={20} stroke="#76bc21" fill="#f5fbea" travellerWidth={6} />}
          </ComposedChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

/* ── Copilot Acceptance Rate daily trend ── */
export function CopilotTrendChart({ data, highlight, fill }: { data: CopilotDayMetric[]; highlight?: boolean; fill?: boolean }) {
  const chartData = data.map((d) => ({
    ...d,
    accept_rate: d.suggested_lines > 0 ? Math.round((d.accepted_lines / d.suggested_lines) * 1000) / 10 : 0,
  }));
  const [brushEnabled, setBrushEnabled] = useState(false);
  const avg = chartData.reduce((s, d) => s + d.accept_rate, 0) / chartData.length;

  return (
    <Card className={cn(highlight ? "ring-2 ring-[#76bc21]/40 shadow-fluent-8" : "", fill && "h-full flex flex-col")}>
      <ChartHeading
        title="Copilot Acceptance Rate"
        description="Daily AI code suggestions accepted vs suggested"
        badge="COPILOT"
        accentColor="#2980b9"
        action={
          <button onClick={() => setBrushEnabled((v) => !v)}
            className="p-1.5 rounded hover:bg-[#eef7dc] transition-colors text-[#5a6b5a] hover:text-[#3d6410]">
            {brushEnabled ? <ZoomOut className="h-4 w-4" /> : <ZoomIn className="h-4 w-4" />}
          </button>
        }
      />
      <CardContent className={fill ? "flex-1 min-h-0" : ""}>
        <ResponsiveContainer width="100%" height={fill ? "100%" : 300}>
          <AreaChart data={chartData} margin={{ top: 4, right: 16, bottom: 4, left: 0 }}>
            <CartesianGrid {...gridProps} />
            <XAxis dataKey="date" tick={axisStyle} tickFormatter={(v) => v.slice(5)} />
            <YAxis tick={axisStyle} domain={[0, 55]} unit="%" />
            <Tooltip content={<BambooTooltip />} />
            <ReferenceLine y={avg} stroke="#5e9819" strokeDasharray="6 3" strokeWidth={1.5}
              label={{ value: `Avg ${avg.toFixed(1)}%`, position: "insideTopRight", style: { fontSize: 13, fill: "#3d6410", fontWeight: 600 } }} />
            <ReferenceLine y={30} stroke="#76bc21" strokeDasharray="4 4" strokeWidth={1}
              label={{ value: "Target 30%", position: "insideBottomRight", style: { fontSize: 13, fill: "#3d6410", fontWeight: 600 } }} />
            <Area type="monotone" dataKey="accept_rate" name="Accept Rate" stroke="#76bc21" fill="#76bc21" fillOpacity={0.15} strokeWidth={2.5} dot={false} activeDot={{ r: 4 }} />
            {brushEnabled && <Brush dataKey="date" height={20} stroke="#76bc21" fill="#f5fbea" travellerWidth={6} tickFormatter={(v) => v.slice(5)} />}
          </AreaChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

/* ── Copilot Active Users ── */
export function CopilotUsersChart({ data, highlight }: { data: CopilotDayMetric[]; highlight?: boolean }) {
  const [brushEnabled, setBrushEnabled] = useState(false);
  return (
    <Card className={highlight ? "ring-2 ring-[#76bc21]/40 shadow-fluent-8" : ""}>
      <ChartHeading
        title="Copilot Active Users"
        description="Daily IDE + Chat engaged users"
        badge="COPILOT"
        accentColor="#2980b9"
        action={
          <button onClick={() => setBrushEnabled((v) => !v)}
            className="p-1.5 rounded hover:bg-[#eef7dc] transition-colors text-[#5a6b5a] hover:text-[#3d6410]">
            {brushEnabled ? <ZoomOut className="h-4 w-4" /> : <ZoomIn className="h-4 w-4" />}
          </button>
        }
      />
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={data} margin={{ top: 4, right: 16, bottom: 4, left: 0 }}>
            <CartesianGrid {...gridProps} />
            <XAxis dataKey="date" tick={axisStyle} tickFormatter={(v) => v.slice(5)} />
            <YAxis tick={axisStyle} />
            <Tooltip content={<BambooTooltip />} />
            <Legend iconSize={12} wrapperStyle={{ fontSize: 13, fontWeight: 600 }} />
            <Bar dataKey="active_users" name="IDE Users" fill="#76bc21" radius={[3, 3, 0, 0]} barSize={12} />
            <Bar dataKey="chat_engaged_users" name="Chat Users" fill="#2980b9" radius={[3, 3, 0, 0]} barSize={12} />
            {brushEnabled && <Brush dataKey="date" height={20} stroke="#76bc21" fill="#f5fbea" travellerWidth={6} tickFormatter={(v) => v.slice(5)} />}
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

/* ── Sprint Velocity stacked bar ── */
export function VelocityChart({ data, highlight, fill }: { data: SprintVelocity[]; highlight?: boolean; fill?: boolean }) {
  return (
    <Card className={cn(highlight ? "ring-2 ring-[#76bc21]/40 shadow-fluent-8" : "", fill && "h-full flex flex-col")}>
      <ChartHeading
        title="Sprint Velocity"
        description="Completed vs remaining story points per sprint"
        badge="SPRINT"
        accentColor="#8e44ad"
      />
      <CardContent className={fill ? "flex-1 min-h-0" : ""}>
        <ResponsiveContainer width="100%" height={fill ? "100%" : 300}>
          <BarChart data={data} margin={{ top: 4, right: 16, bottom: 4, left: 0 }}>
            <CartesianGrid {...gridProps} />
            <XAxis dataKey="sprint" tick={axisStyle} />
            <YAxis tick={axisStyle} />
            <Tooltip content={<BambooTooltip />} />
            <Legend iconSize={12} wrapperStyle={{ fontSize: 13, fontWeight: 600 }} />
            <ReferenceLine y={40} stroke="#76bc21" strokeDasharray="6 3" strokeWidth={1.5}
              label={{ value: "Target 40 SP", position: "insideTopRight", style: { fontSize: 13, fill: "#3d6410", fontWeight: 600 } }} />
            <Bar dataKey="completed_sp" name="Completed" stackId="a" fill="#76bc21" />
            <Bar dataKey="remaining_sp" name="Remaining" stackId="a" fill="#f39c12" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

/* ── PR Aging Distribution ── */
export function PRAgingDistribution({ prs, fill }: { prs: PRRecord[]; fill?: boolean }) {
  const buckets = [
    { label: "<1d", min: 0, max: 1 },
    { label: "1-3d", min: 1, max: 3 },
    { label: "3-7d", min: 3, max: 7 },
    { label: "7-14d", min: 7, max: 14 },
    { label: ">14d", min: 14, max: Infinity },
  ];
  const chartData = buckets.map(({ label, min, max }) => {
    const count = prs.filter((p) => {
      const created = new Date(p.created_at).getTime();
      const end = p.merged_at ? new Date(p.merged_at).getTime()
        : p.closed_at ? new Date(p.closed_at).getTime() : Date.now();
      const days = (end - created) / 86400000;
      return days >= min && days < max;
    }).length;
    return { label, count };
  });

  return (
    <Card className={fill ? "h-full flex flex-col" : ""}>
      <ChartHeading
        title="PR Aging Distribution"
        description="Time from creation to close/merge"
        badge="GITHUB"
        accentColor="#d35400"
      />
      <CardContent className={fill ? "flex-1 min-h-0" : ""}>
        <ResponsiveContainer width="100%" height={fill ? "100%" : 300}>
          <BarChart data={chartData} margin={{ top: 4, right: 16, bottom: 4, left: 0 }}>
            <CartesianGrid {...gridProps} />
            <XAxis dataKey="label" tick={axisStyle} />
            <YAxis tick={axisStyle} />
            <Tooltip content={<BambooTooltip />} />
            <Bar dataKey="count" name="PRs" radius={[4, 4, 0, 0]}>
              {chartData.map((_, i) => (
                <Cell key={i} fill={COLORS[i % COLORS.length]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

/* ── Comments per PR scatter ── */
export function CommentsDensityChart({ prs }: { prs: PRRecord[] }) {
  const data = prs.slice(0, 60).map((p) => ({
    number: `#${p.number}`,
    review_comments: p.review_comments,
    issue_comments: p.issue_comments,
    total: p.review_comments + p.issue_comments,
    repo: p.repo,
  }));

  return (
    <Card>
      <ChartHeading
        title="Comment Density per PR"
        description="Review comments vs conversation comments"
        badge="GITHUB"
        accentColor="#27ae60"
      />
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <ScatterChart margin={{ top: 4, right: 16, bottom: 4, left: 0 }}>
            <CartesianGrid {...gridProps} />
            <XAxis dataKey="review_comments" name="Review Comments" tick={axisStyle}
              label={{ value: "Review Comments", position: "insideBottom", offset: -5, style: { ...axisStyle, fontSize: 12 } }} />
            <YAxis dataKey="issue_comments" name="Conversation" tick={axisStyle}
              label={{ value: "Conversation", angle: -90, position: "insideLeft", style: { ...axisStyle, fontSize: 12 } }} />
            <Tooltip cursor={{ strokeDasharray: "3 3" }} content={<BambooTooltip />} />
            <Scatter data={data} fill="#76bc21" fillOpacity={0.6} />
          </ScatterChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

/* ── Copilot Lines Suggested vs Accepted ── */
export function CopilotLinesChart({ data }: { data: CopilotDayMetric[] }) {
  const [brushEnabled, setBrushEnabled] = useState(false);
  return (
    <Card>
      <ChartHeading
        title="Copilot Code Lines"
        description="Daily suggested vs accepted lines of code"
        badge="COPILOT"
        accentColor="#2980b9"
        action={
          <button onClick={() => setBrushEnabled((v) => !v)}
            className="p-1.5 rounded hover:bg-[#eef7dc] transition-colors text-[#5a6b5a] hover:text-[#3d6410]">
            {brushEnabled ? <ZoomOut className="h-4 w-4" /> : <ZoomIn className="h-4 w-4" />}
          </button>
        }
      />
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <AreaChart data={data} margin={{ top: 4, right: 16, bottom: 4, left: 0 }}>
            <CartesianGrid {...gridProps} />
            <XAxis dataKey="date" tick={axisStyle} tickFormatter={(v) => v.slice(5)} />
            <YAxis tick={axisStyle} />
            <Tooltip content={<BambooTooltip />} />
            <Legend iconSize={12} wrapperStyle={{ fontSize: 13, fontWeight: 600 }} />
            <Area type="monotone" dataKey="suggested_lines" name="Suggested" stroke="#a8d84a" fill="#a8d84a" fillOpacity={0.12} strokeWidth={1.5} dot={false} />
            <Area type="monotone" dataKey="accepted_lines" name="Accepted" stroke="#5e9819" fill="#5e9819" fillOpacity={0.20} strokeWidth={2.5} dot={false} activeDot={{ r: 4 }} />
            {brushEnabled && <Brush dataKey="date" height={20} stroke="#76bc21" fill="#f5fbea" travellerWidth={6} tickFormatter={(v) => v.slice(5)} />}
          </AreaChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

/* ── Review Rounds with APPROVED / CHANGES_REQUESTED breakdown ── */
export function ReviewRoundsChart({ prs }: { prs: PRRecord[] }) {
  const repos = Array.from(new Set(prs.map((p) => p.repo)));
  const chartData = repos.map((repo) => {
    const repoPRs = prs.filter((p) => p.repo === repo);
    const rounds = repoPRs.map((p) => p.review_rounds).sort((a, b) => a - b);
    const median = rounds[Math.floor(rounds.length * 0.5)] ?? 0;
    const avg = rounds.length ? Math.round((rounds.reduce((a, b) => a + b, 0) / rounds.length) * 10) / 10 : 0;
    const avgCR = repoPRs.length ? Math.round((repoPRs.reduce((s, p) => s + p.changes_requested, 0) / repoPRs.length) * 10) / 10 : 0;
    const avgApproved = repoPRs.length ? Math.round((repoPRs.reduce((s, p) => s + p.approved, 0) / repoPRs.length) * 10) / 10 : 0;
    return { repo, median, avg, changes_requested: avgCR, approved: avgApproved };
  });

  return (
    <Card>
      <ChartHeading
        title="Review Rounds by Repo"
        description="Avg rounds with Approved / Changes Requested breakdown"
        badge="GITHUB"
        accentColor="#e67e22"
      />
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <ComposedChart data={chartData} margin={{ top: 4, right: 16, bottom: 4, left: 0 }}>
            <CartesianGrid {...gridProps} />
            <XAxis dataKey="repo" tick={axisStyle} />
            <YAxis tick={axisStyle} label={{ value: "Avg Count", angle: -90, position: "insideLeft", style: { ...axisStyle, fontSize: 12 } }} />
            <Tooltip content={<BambooTooltip />} />
            <Legend iconSize={12} wrapperStyle={{ fontSize: 13, fontWeight: 600 }} />
            <Bar dataKey="approved" name="Approved" stackId="review" fill="#76bc21" radius={[0, 0, 0, 0]} barSize={28} />
            <Bar dataKey="changes_requested" name="Changes Requested" stackId="review" fill="#f39c12" radius={[4, 4, 0, 0]} barSize={28} />
            <Line type="monotone" dataKey="median" name="Median Rounds" stroke="#c0392b" strokeWidth={2} dot={{ r: 5, fill: "#c0392b" }} />
            <Line type="monotone" dataKey="avg" name="Avg Rounds" stroke="#2980b9" strokeWidth={2} dot={{ r: 4, fill: "#2980b9" }} strokeDasharray="5 3" />
          </ComposedChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

/* ── Comments per PR Bubble by Repo ── */
export function CommentsBubbleChart({ prs }: { prs: PRRecord[] }) {
  const repos = Array.from(new Set(prs.map((p) => p.repo)));
  const repoColors: Record<string, string> = {};
  repos.forEach((r, i) => { repoColors[r] = COLORS[i % COLORS.length]; });

  const data = prs.slice(0, 80).map((p) => ({
    number: `#${p.number}`,
    review_comments: p.review_comments,
    issue_comments: p.issue_comments,
    total: p.review_comments + p.issue_comments,
    repo: p.repo,
    size: Math.max(40, (p.review_comments + p.issue_comments) * 15),
  }));

  return (
    <Card>
      <ChartHeading
        title="Comments per PR"
        description="Bubble size = total comments · Color = repo"
        badge="GITHUB"
        accentColor="#27ae60"
      />
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <ScatterChart margin={{ top: 4, right: 16, bottom: 4, left: 0 }}>
            <CartesianGrid {...gridProps} />
            <XAxis dataKey="review_comments" name="Review" tick={axisStyle}
              label={{ value: "Review Comments", position: "insideBottom", offset: -5, style: { ...axisStyle, fontSize: 12 } }} />
            <YAxis dataKey="issue_comments" name="Conversation" tick={axisStyle}
              label={{ value: "Conversation", angle: -90, position: "insideLeft", style: { ...axisStyle, fontSize: 12 } }} />
            <Tooltip cursor={{ strokeDasharray: "3 3" }} content={<BambooTooltip />} />
            <Legend iconSize={12} wrapperStyle={{ fontSize: 13, fontWeight: 600 }} />
            {repos.map((repo) => (
              <Scatter
                key={repo}
                name={repo}
                data={data.filter((d) => d.repo === repo)}
                fill={repoColors[repo]}
                fillOpacity={0.6}
              />
            ))}
          </ScatterChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

/* ── Copilot Language Distribution ── */
export function CopilotLanguageChart({ data }: { data: CopilotLanguage[] }) {
  const chartData = data
    .map((d) => ({
      ...d,
      accept_rate: d.suggested_lines > 0 ? Math.round((d.accepted_lines / d.suggested_lines) * 1000) / 10 : 0,
    }))
    .sort((a, b) => b.suggested_lines - a.suggested_lines);

  return (
    <Card>
      <ChartHeading
        title="Copilot Usage by Language"
        description="Suggested vs accepted lines & acceptance rate"
        badge="COPILOT"
        accentColor="#3498db"
      />
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <ComposedChart data={chartData} margin={{ top: 4, right: 16, bottom: 4, left: 0 }}>
            <CartesianGrid {...gridProps} />
            <XAxis dataKey="language" tick={axisStyle} />
            <YAxis yAxisId="left" tick={axisStyle} label={{ value: "Lines", angle: -90, position: "insideLeft", style: { ...axisStyle, fontSize: 12 } }} />
            <YAxis yAxisId="right" orientation="right" tick={axisStyle} unit="%" domain={[0, 60]} />
            <Tooltip content={<BambooTooltip />} />
            <Legend iconSize={12} wrapperStyle={{ fontSize: 13, fontWeight: 600 }} />
            <Bar yAxisId="left" dataKey="suggested_lines" name="Suggested" fill="#a8d84a" fillOpacity={0.4} radius={[4, 4, 0, 0]} barSize={18} />
            <Bar yAxisId="left" dataKey="accepted_lines" name="Accepted" fill="#5e9819" radius={[4, 4, 0, 0]} barSize={18} />
            <Line yAxisId="right" dataKey="accept_rate" name="Accept %" stroke="#c0392b" strokeWidth={2} dot={{ r: 4, fill: "#c0392b" }} />
          </ComposedChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

/* ── Copilot Editor Distribution ── */
export function CopilotEditorChart({ data }: { data: CopilotEditor[] }) {
  const chartData = data
    .map((d) => ({
      ...d,
      accept_rate: d.suggested_lines > 0 ? Math.round((d.accepted_lines / d.suggested_lines) * 1000) / 10 : 0,
    }))
    .sort((a, b) => b.active_users - a.active_users);

  return (
    <Card>
      <ChartHeading
        title="Copilot Usage by Editor"
        description="Active users, accepted lines & acceptance rate per IDE"
        badge="COPILOT"
        accentColor="#2471a3"
      />
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <ComposedChart data={chartData} margin={{ top: 4, right: 16, bottom: 4, left: 0 }}>
            <CartesianGrid {...gridProps} />
            <XAxis dataKey="editor" tick={axisStyle} />
            <YAxis yAxisId="left" tick={axisStyle} label={{ value: "Users / Lines", angle: -90, position: "insideLeft", style: { ...axisStyle, fontSize: 12 } }} />
            <YAxis yAxisId="right" orientation="right" tick={axisStyle} unit="%" domain={[0, 60]} />
            <Tooltip content={<BambooTooltip />} />
            <Legend iconSize={12} wrapperStyle={{ fontSize: 13, fontWeight: 600 }} />
            <Bar yAxisId="left" dataKey="active_users" name="Active Users" fill="#2980b9" radius={[4, 4, 0, 0]} barSize={24} />
            <Bar yAxisId="left" dataKey="accepted_lines" name="Accepted Lines" fill="#5e9819" fillOpacity={0.6} radius={[4, 4, 0, 0]} barSize={24} />
            <Line yAxisId="right" dataKey="accept_rate" name="Accept %" stroke="#c0392b" strokeWidth={2} dot={{ r: 4, fill: "#c0392b" }} />
          </ComposedChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

/* ── PR by Author (Top Contributors) ── */
export function PRByAuthorChart({ prs }: { prs: PRRecord[] }) {
  const authorMap = new Map<string, number>();
  prs.forEach((p) => authorMap.set(p.author, (authorMap.get(p.author) || 0) + 1));
  const data = Array.from(authorMap.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([author, count]) => ({ author, count }));

  return (
    <Card>
      <ChartHeading
        title="PRs by Author"
        description="Top contributors in the period"
        badge="GITHUB"
        accentColor="#76bc21"
      />
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={data} layout="vertical" margin={{ top: 4, right: 16, bottom: 4, left: 0 }}>
            <CartesianGrid {...gridProps} />
            <XAxis type="number" tick={axisStyle} />
            <YAxis type="category" dataKey="author" tick={axisStyle} width={70} />
            <Tooltip content={<BambooTooltip />} />
            <Bar dataKey="count" name="PRs" fill="#76bc21" radius={[0, 4, 4, 0]} barSize={18}>
              {data.map((_, i) => (
                <Cell key={i} fill={i === 0 ? "#3d6410" : i === 1 ? "#5e9819" : "#76bc21"} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

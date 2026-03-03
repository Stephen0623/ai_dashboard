"use client";

import { CheckCircle2, AlertTriangle, XCircle, Activity } from "lucide-react";
import { cn } from "@/lib/utils";
import type { KPIData } from "@/lib/types";

interface HealthBannerProps {
  kpi: KPIData;
  lastUpdated: Date;
}

type HealthLevel = "good" | "warning" | "critical";

interface MetricHealth {
  label: string;
  status: HealthLevel;
  detail: string;
}

function evaluateHealth(kpi: KPIData): { overall: HealthLevel; metrics: MetricHealth[] } {
  const metrics: MetricHealth[] = [
    {
      label: "Deploy Freq",
      status: kpi.deploy_freq_week >= 5 ? "good" : kpi.deploy_freq_week >= 2 ? "warning" : "critical",
      detail: `${kpi.deploy_freq_week}/wk`,
    },
    {
      label: "Lead Time",
      status: kpi.lead_time_h <= 24 ? "good" : kpi.lead_time_h <= 72 ? "warning" : "critical",
      detail: `${kpi.lead_time_h}h`,
    },
    {
      label: "Merge Rate",
      status: kpi.merge_rate >= 0.8 ? "good" : kpi.merge_rate >= 0.6 ? "warning" : "critical",
      detail: `${(kpi.merge_rate * 100).toFixed(1)}%`,
    },
    {
      label: "Copilot Accept",
      status: kpi.copilot_accept_rate >= 0.3 ? "good" : kpi.copilot_accept_rate >= 0.2 ? "warning" : "critical",
      detail: `${(kpi.copilot_accept_rate * 100).toFixed(1)}%`,
    },
    {
      label: "Velocity",
      status: kpi.velocity_sp >= 40 ? "good" : kpi.velocity_sp >= 25 ? "warning" : "critical",
      detail: `${kpi.velocity_sp} SP`,
    },
  ];

  const criticalCount = metrics.filter((m) => m.status === "critical").length;
  const warningCount = metrics.filter((m) => m.status === "warning").length;
  const overall: HealthLevel =
    criticalCount >= 2 ? "critical" : criticalCount >= 1 || warningCount >= 3 ? "warning" : "good";

  return { overall, metrics };
}

const levelConfig = {
  good: {
    bg: "bg-[#f0f9e8]",
    border: "border-[#b5dca0]",
    icon: CheckCircle2,
    iconColor: "text-[#3d6410]",
    label: "System Healthy",
    labelColor: "text-[#3d6410]",
    dot: "bg-[#76bc21]",
  },
  warning: {
    bg: "bg-[#fef9ec]",
    border: "border-[#f8d987]",
    icon: AlertTriangle,
    iconColor: "text-[#b07800]",
    label: "Needs Attention",
    labelColor: "text-[#b07800]",
    dot: "bg-[#f39c12]",
  },
  critical: {
    bg: "bg-[#fdf2f2]",
    border: "border-[#f5b8b8]",
    icon: XCircle,
    iconColor: "text-[#c0392b]",
    label: "At Risk",
    labelColor: "text-[#c0392b]",
    dot: "bg-[#c0392b]",
  },
};

const metricStatusColor = {
  good: "text-[#3d6410] bg-[#eef7dc]",
  warning: "text-[#b07800] bg-[#fef6e4]",
  critical: "text-[#c0392b] bg-[#fdecea]",
};

export function HealthBanner({ kpi, lastUpdated }: HealthBannerProps) {
  const { overall, metrics } = evaluateHealth(kpi);
  const cfg = levelConfig[overall];
  const StatusIcon = cfg.icon;

  const goodCount = metrics.filter((m) => m.status === "good").length;
  const warningCount = metrics.filter((m) => m.status === "warning").length;
  const criticalCount = metrics.filter((m) => m.status === "critical").length;

  return (
    <div className={cn("rounded-lg border px-5 py-3.5 flex items-center gap-6 flex-wrap", cfg.bg, cfg.border)}>
      {/* Overall status */}
      <div className="flex items-center gap-3 min-w-fit">
        <div className={cn("p-2 rounded-full", cfg.bg)}>
          <StatusIcon className={cn("h-5 w-5", cfg.iconColor)} strokeWidth={2} />
        </div>
        <div>
          <div className="flex items-center gap-1.5">
            <span className={cn("w-2 h-2 rounded-full", cfg.dot)} />
            <span className={cn("text-sm font-bold", cfg.labelColor)}>{cfg.label}</span>
          </div>
          <p className="text-xs text-[#5a6b5a] mt-0.5">
            {goodCount} good · {warningCount} watch · {criticalCount} alert
          </p>
        </div>
      </div>

      {/* Divider */}
      <div className="h-8 w-px bg-[#c5d8c5] hidden sm:block" />

      {/* Individual metrics */}
      <div className="flex items-center gap-2 flex-wrap flex-1">
        {metrics.map((m) => (
          <span
            key={m.label}
            className={cn(
              "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold",
              metricStatusColor[m.status]
            )}
          >
            <span className={cn(
              "w-1.5 h-1.5 rounded-full flex-shrink-0",
              m.status === "good" ? "bg-[#76bc21]" : m.status === "warning" ? "bg-[#f39c12]" : "bg-[#c0392b]"
            )} />
            {m.label}
            <span className="font-bold">{m.detail}</span>
          </span>
        ))}
      </div>

      {/* Last updated */}
      <div className="flex items-center gap-1.5 text-[11px] text-[#5a6b5a] ml-auto min-w-fit">
        <Activity className="h-3 w-3" />
        <span>Updated {lastUpdated.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}</span>
      </div>
    </div>
  );
}

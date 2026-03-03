"use client";

import { Card, CardContent } from "@/components/ui/card";
import type { LucideIcon } from "lucide-react";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";
import { cn } from "@/lib/utils";

export type KPIStatus = "good" | "warning" | "critical" | "neutral";

interface KPICardProps {
  title: string;
  value: string;
  subtitle?: string;
  icon: LucideIcon;
  trend?: "up" | "down" | "neutral";
  trendValue?: string;
  color?: "blue" | "green" | "amber" | "red" | "purple";
  status?: KPIStatus;
  target?: number;
  current?: number;
  onClick?: () => void;
  active?: boolean;
}

const colorMap = {
  blue: "text-[#2980b9] bg-[#e8f4fc]",
  green: "text-[#3d6410] bg-[#eef7dc]",
  amber: "text-[#b07800] bg-[#fef6e4]",
  red: "text-[#c0392b] bg-[#fdecea]",
  purple: "text-[#76bc21] bg-[#eef7dc]",
};

const statusConfig: Record<KPIStatus, { dot: string; ring: string; label: string }> = {
  good:     { dot: "bg-[#76bc21]", ring: "ring-[#76bc21]/30", label: "Good" },
  warning:  { dot: "bg-[#f39c12]", ring: "ring-[#f39c12]/30", label: "Watch" },
  critical: { dot: "bg-[#c0392b]", ring: "ring-[#c0392b]/30", label: "Alert" },
  neutral:  { dot: "bg-[#8a9a8a]", ring: "ring-[#8a9a8a]/20", label: "" },
};

export function KPICard({
  title, value, subtitle, icon: Icon,
  trend, trendValue, color = "blue",
  status = "neutral", target, current,
  onClick, active,
}: KPICardProps) {
  const sc = statusConfig[status];
  const progress = target && current != null ? Math.min(100, Math.round((current / target) * 100)) : null;

  return (
    <button
      onClick={onClick}
      className={cn(
        "text-left w-full rounded-lg border bg-white shadow-fluent-2 transition-all duration-200",
        "hover:shadow-fluent-8 hover:-translate-y-0.5",
        "border-l-[3px] border-l-[#76bc21]",
        active
          ? "ring-2 ring-[#76bc21]/50 shadow-fluent-8 -translate-y-0.5 border-[#c5e68a]"
          : "border-[#e2e8e2]",
        onClick ? "cursor-pointer" : "cursor-default",
      )}
    >
      <div className="p-5">
        {/* Top row */}
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-2">
            <span className={cn("w-2 h-2 rounded-full flex-shrink-0 animate-pulse", sc.dot)} />
            <p className="text-xs font-semibold text-[#5a6b5a] uppercase tracking-wider leading-tight">{title}</p>
          </div>
          <div className={cn("p-2 rounded-md flex-shrink-0", colorMap[color])}>
            <Icon className="h-4 w-4" strokeWidth={2} />
          </div>
        </div>

        {/* Value */}
        <p className="text-3xl font-bold tracking-tight text-[#1a2e1a] mb-1 tabular-nums">{value}</p>

        {/* Trend + subtitle */}
        <div className="flex items-center justify-between">
          {subtitle && (
            <p className="text-xs text-[#5a6b5a] leading-tight truncate max-w-[70%]">{subtitle}</p>
          )}
          {trend && trend !== "neutral" && (
            <span className={cn(
              "inline-flex items-center gap-0.5 text-xs font-semibold ml-auto",
              trend === "up" ? "text-[#3d6410]" : "text-[#c0392b]"
            )}>
              {trend === "up"
                ? <TrendingUp className="h-3 w-3" />
                : <TrendingDown className="h-3 w-3" />
              }
              {trendValue}
            </span>
          )}
          {trend === "neutral" && trendValue && (
            <span className="inline-flex items-center gap-0.5 text-xs font-medium text-[#8a9a8a] ml-auto">
              <Minus className="h-3 w-3" />
              {trendValue}
            </span>
          )}
        </div>

        {/* Progress bar toward target */}
        {progress !== null && (
          <div className="mt-3">
            <div className="flex justify-between text-[10px] text-[#5a6b5a] mb-1">
              <span>Target attainment</span>
              <span className="font-semibold">{progress}%</span>
            </div>
            <div className="h-1.5 bg-[#e2e8e2] rounded-full overflow-hidden">
              <div
                className={cn(
                  "h-full rounded-full transition-all duration-700",
                  progress >= 80 ? "bg-[#76bc21]" : progress >= 50 ? "bg-[#f39c12]" : "bg-[#c0392b]"
                )}
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}
      </div>
    </button>
  );
}

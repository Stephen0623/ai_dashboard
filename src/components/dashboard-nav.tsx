"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, Search, RefreshCw, Maximize2, Minimize2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useState, useEffect, useCallback } from "react";

const navItems = [
  { href: "/", label: "Overview", icon: BarChart3 },
  { href: "/drilldown", label: "Detailed Analysis", icon: Search },
];

function BambooLogo() {
  return (
    <div className="flex items-center gap-2.5">
      <svg width="30" height="30" viewBox="0 0 30 30" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect width="30" height="30" rx="5" fill="#76bc21" />
        <rect x="7"  y="4"  width="3.5" height="22" rx="1.75" fill="white" />
        <rect x="13" y="6"  width="3.5" height="20" rx="1.75" fill="white" />
        <rect x="19" y="8"  width="3.5" height="18" rx="1.75" fill="white" />
        <path d="M7 11 Q10.5 8.5 13 11"  stroke="white" strokeWidth="1.5" fill="none" strokeLinecap="round" />
        <path d="M13 15 Q16.5 12.5 19 15" stroke="white" strokeWidth="1.5" fill="none" strokeLinecap="round" />
      </svg>
      <div className="flex flex-col leading-tight">
        <span className="font-bold text-[16px] tracking-tight text-[#1a2e1a]">bamboo</span>
        <span className="text-[9px] text-[#5a6b5a] tracking-widest uppercase font-medium">Digital</span>
      </div>
    </div>
  );
}

interface DashboardNavProps {
  onRefresh?: () => void;
  refreshing?: boolean;
  lastUpdated?: Date;
}

export function DashboardNav({ onRefresh, refreshing, lastUpdated }: DashboardNavProps) {
  const pathname = usePathname();
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [countdown, setCountdown] = useState(60);

  useEffect(() => {
    const handler = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", handler);
    return () => document.removeEventListener("fullscreenchange", handler);
  }, []);

  useEffect(() => {
    setCountdown(60);
    const timer = setInterval(() => {
      setCountdown((c) => {
        if (c <= 1) {
          onRefresh?.();
          return 60;
        }
        return c - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [lastUpdated, onRefresh]);

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  }, []);

  const circumference = 2 * Math.PI * 8;
  const dashOffset = circumference * (1 - countdown / 60);

  return (
    <header className="sticky top-0 z-50 bg-white border-b border-[#e2e8e2] shadow-fluent-2">
      <div className="max-w-[1920px] mx-auto flex h-11 items-center px-6 2xl:px-10 gap-5">
        <BambooLogo />

        <div className="h-6 w-px bg-[#e2e8e2]" />

        <nav className="flex gap-1 h-full items-center">
          {navItems.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-[13px] font-medium transition-all duration-150",
                pathname === href
                  ? "bg-[#eef7dc] text-[#3d6410] font-semibold"
                  : "text-[#4a5a4a] hover:text-[#3d6410] hover:bg-[#f5fbea]"
              )}
            >
              <Icon className="h-3.5 w-3.5" strokeWidth={2} />
              {label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-3">
          {/* Status badge */}
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#eef7dc] text-[#3d6410] border border-[#c5e68a]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#76bc21] animate-pulse" />
            Live Dashboard
          </span>

          {/* Last updated */}
          {lastUpdated && (
            <span className="text-[11px] text-[#8a9a8a] hidden md:block">
              {lastUpdated.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
            </span>
          )}

          {/* Auto-refresh countdown ring */}
          <button
            onClick={() => { onRefresh?.(); setCountdown(60); }}
            title="Refresh data"
            className={cn(
              "relative flex items-center justify-center w-8 h-8 rounded-full",
              "hover:bg-[#eef7dc] transition-colors",
              refreshing ? "animate-spin" : ""
            )}
          >
            <svg width="32" height="32" className="absolute inset-0 -rotate-90">
              <circle cx="16" cy="16" r="8" fill="none" stroke="#e2e8e2" strokeWidth="2" />
              <circle
                cx="16" cy="16" r="8" fill="none"
                stroke="#76bc21" strokeWidth="2"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                strokeLinecap="round"
                style={{ transition: "stroke-dashoffset 1s linear" }}
              />
            </svg>
            <RefreshCw className="h-3.5 w-3.5 text-[#5a6b5a] relative z-10" strokeWidth={2} />
          </button>

          {/* Fullscreen toggle */}
          <button
            onClick={toggleFullscreen}
            title={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
            className="flex items-center justify-center w-8 h-8 rounded-full hover:bg-[#eef7dc] transition-colors"
          >
            {isFullscreen
              ? <Minimize2 className="h-3.5 w-3.5 text-[#5a6b5a]" strokeWidth={2} />
              : <Maximize2 className="h-3.5 w-3.5 text-[#5a6b5a]" strokeWidth={2} />
            }
          </button>
        </div>
      </div>

      {/* Bamboo green accent strip */}
      <div className="h-0.5 bg-gradient-to-r from-[#76bc21] via-[#5e9819] to-[#a8d84a]" />
    </header>
  );
}

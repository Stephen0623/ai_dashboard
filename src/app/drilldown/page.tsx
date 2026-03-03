"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import {
  PRAgingDistribution, ReviewRoundsChart, CommentsBubbleChart,
  CopilotTrendChart, CopilotUsersChart, CopilotLanguageChart, CopilotEditorChart,
  VelocityChart, PRByAuthorChart,
} from "@/components/charts";
import type { DashboardData } from "@/lib/types";

export default function DrilldownPage() {
  const router = useRouter();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/dashboard")
      .then((r) => r.json())
      .then((d) => { setData(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-[3px] border-[#76bc21] border-t-transparent" />
          <p className="text-sm text-[#5a6b5a]">Loading drilldown data...</p>
        </div>
      </div>
    );
  }

  if (!data) return <p className="text-center text-[#c0392b] mt-20">Failed to load data</p>;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-end justify-between gap-4">
        <div className="border-l-4 border-[#76bc21] pl-4 py-1">
          <h1 className="text-2xl font-bold tracking-tight text-[#1a2e1a]">Engineering & AI Drill-Down</h1>
          <p className="text-sm text-[#5a6b5a] mt-1">
            PR Efficiency · AI Usage · Delivery
          </p>
        </div>
        <button
          onClick={() => router.push("/")}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#c5e68a] bg-[#f5fbea] text-[#3d6410] font-semibold text-sm hover:bg-[#eef7dc] transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Overview
        </button>
      </div>

      {/* ── Section A: PR Efficiency ── */}
      <div>
        <h2 className="text-lg font-semibold mb-3 flex items-center gap-2 text-[#1a2e1a]">
          <span className="w-1 h-5 bg-[#76bc21] rounded-full inline-block" />
          PR Efficiency
        </h2>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <PRAgingDistribution prs={data.prs} />
          <ReviewRoundsChart prs={data.prs} />
          <CommentsBubbleChart prs={data.prs} />
        </div>
      </div>

      {/* ── Section B: AI Usage ── */}
      <div>
        <h2 className="text-lg font-semibold mb-3 flex items-center gap-2 text-[#1a2e1a]">
          <span className="w-1 h-5 bg-[#5e9819] rounded-full inline-block" />
          AI Usage (GitHub Copilot)
        </h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <CopilotTrendChart data={data.copilot_daily} />
          <CopilotUsersChart data={data.copilot_daily} />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
          <CopilotLanguageChart data={data.copilot_languages} />
          <CopilotEditorChart data={data.copilot_editors} />
        </div>
      </div>

      {/* ── Section C: Delivery ── */}
      <div>
        <h2 className="text-lg font-semibold mb-3 flex items-center gap-2 text-[#1a2e1a]">
          <span className="w-1 h-5 bg-[#a8d84a] rounded-full inline-block" />
          Delivery
        </h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <VelocityChart data={data.sprints} />
          <PRByAuthorChart prs={data.prs} />
        </div>
      </div>

      {/* PR Table */}
      <div>
        <h2 className="text-lg font-semibold mb-3 flex items-center gap-2 text-[#1a2e1a]">
          <span className="w-1 h-5 bg-[#f39c12] rounded-full inline-block" />
          Recent PRs
        </h2>
        <div className="rounded-lg border border-[#e2e8e2] bg-white overflow-hidden shadow-fluent-2">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#e2e8e2] bg-[#f5f7f5]">
                  <th className="text-left p-3 font-semibold text-[#1a2e1a] text-xs">#</th>
                  <th className="text-left p-3 font-semibold text-[#1a2e1a] text-xs">Title</th>
                  <th className="text-left p-3 font-semibold text-[#1a2e1a] text-xs">Author</th>
                  <th className="text-left p-3 font-semibold text-[#1a2e1a] text-xs">Repo</th>
                  <th className="text-left p-3 font-semibold text-[#1a2e1a] text-xs">State</th>
                  <th className="text-right p-3 font-semibold text-[#1a2e1a] text-xs">Rounds</th>
                  <th className="text-right p-3 font-semibold text-[#1a2e1a] text-xs">Comments</th>
                  <th className="text-left p-3 font-semibold text-[#1a2e1a] text-xs">Created</th>
                </tr>
              </thead>
              <tbody>
                {data.prs.slice(0, 20).map((pr) => (
                  <tr key={pr.number} className="border-b border-[#f0f5f0] last:border-0 hover:bg-[#f5fbea] transition-colors">
                    <td className="p-3 font-mono text-xs text-[#5a6b5a]">{pr.number}</td>
                    <td className="p-3 max-w-[300px] truncate text-[#1a2e1a]">{pr.title}</td>
                    <td className="p-3">
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-[#eef7dc] text-[#3d6410]">
                        {pr.author}
                      </span>
                    </td>
                    <td className="p-3 text-xs text-[#5a6b5a]">{pr.repo}</td>
                    <td className="p-3">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                        pr.merged_at ? "bg-[#eef7dc] text-[#3d6410]" :
                        pr.state === "open" ? "bg-[#e8f5e8] text-[#27ae60]" :
                        "bg-[#f0f5f0] text-[#5a6b5a]"
                      }`}>
                        {pr.merged_at ? "merged" : pr.state}
                      </span>
                    </td>
                    <td className="p-3 text-right font-mono text-xs text-[#3a4a3a]">{pr.review_rounds}</td>
                    <td className="p-3 text-right font-mono text-xs text-[#3a4a3a]">{pr.review_comments + pr.issue_comments}</td>
                    <td className="p-3 text-xs text-[#5a6b5a]">{new Date(pr.created_at).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

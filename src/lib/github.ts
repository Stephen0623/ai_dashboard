import type { PRRecord, CopilotDayMetric, CopilotLanguage, CopilotEditor } from "./types";

/* ══════════════════════════════════════════════════════════════════
 *  Configuration — all from .env.local
 *  ─────────────────────────────────────────────────────────────────
 *  GITHUB_TOKEN       : GitHub PAT (repo read; Copilot metrics 需企业角色)
 *  GITHUB_OWNER       : GitHub org 或 user
 *  GITHUB_REPOS       : 逗号分隔的仓库列表，如 "repo-a,repo-b,repo-c"
 *  GITHUB_ENTERPRISE  : 企业 slug（Copilot Metrics API 用，个人账号留空）
 *  ══════════════════════════════════════════════════════════════════ */
const GH_TOKEN = process.env.GITHUB_TOKEN || "";
const GH_OWNER = process.env.GITHUB_OWNER || "";
const GH_REPOS = (process.env.GITHUB_REPOS || process.env.GITHUB_REPO || "")
  .split(",").map((r) => r.trim()).filter(Boolean);
const GH_ENTERPRISE = process.env.GITHUB_ENTERPRISE || "";

const ghHeaders: Record<string, string> = {
  "User-Agent": "AI-Dashboard-POC",
  Accept: "application/vnd.github+json",
  "X-GitHub-Api-Version": "2022-11-28",
  ...(GH_TOKEN ? { Authorization: `Bearer ${GH_TOKEN}` } : {}),
};

/* ── Generic paginated GitHub GET ── */
async function ghFetchAllPages<T>(url: string): Promise<T[]> {
  const all: T[] = [];
  let nextUrl: string | null = url;
  while (nextUrl) {
    const res: Response = await fetch(nextUrl, { headers: ghHeaders, next: { revalidate: 300 } } as RequestInit);
    if (!res.ok) throw new Error(`GitHub API ${res.status}: ${await res.text()}`);
    const body: T[] = await res.json();
    all.push(...body);
    const link = res.headers.get("link") || "";
    const match = link.match(/<([^>]+)>;\s*rel="next"/);
    nextUrl = match ? match[1] : null;
  }
  return all;
}

/* ── Single non-paginated GET (returns JSON or null) ── */
async function ghFetchJSON<T>(url: string): Promise<T | null> {
  try {
    const res = await fetch(url, { headers: ghHeaders, next: { revalidate: 300 } } as RequestInit);
    if (!res.ok) return null;
    return await res.json() as T;
  } catch {
    return null;
  }
}

/* ══════════════════════════════════════════════════════════════════
 *  1. PRs — 支持多仓库，自动合并
 *  ══════════════════════════════════════════════════════════════════ */
export async function fetchPRs(): Promise<PRRecord[]> {
  if (!GH_TOKEN || GH_REPOS.length === 0) return [];
  const allPRs: PRRecord[] = [];
  for (const repo of GH_REPOS) {
    const url = `https://api.github.com/repos/${GH_OWNER}/${repo}/pulls?state=all&per_page=100&sort=created&direction=desc`;
    const raw = await ghFetchAllPages<any>(url);
    allPRs.push(...raw.map((pr: any) => ({
      number: pr.number,
      title: pr.title,
      state: pr.state,
      author: pr.user?.login || "unknown",
      created_at: pr.created_at,
      merged_at: pr.merged_at,
      closed_at: pr.closed_at,
      review_comments: pr.review_comments ?? 0,
      issue_comments: pr.comments ?? 0,
      review_rounds: 0,
      changes_requested: 0,
      approved: 0,
      repo,
      base_ref: pr.base?.ref || "main",
    })));
  }
  return allPRs;
}

/* ══════════════════════════════════════════════════════════════════
 *  2. Reviews — 逐 PR 拉取 /pulls/{n}/reviews，填充 review_rounds
 *     为避免 API 限流，仅拉取最近 N 个 PR 的 reviews
 *  ══════════════════════════════════════════════════════════════════ */
const MAX_REVIEW_FETCH = 80;

export async function enrichPRsWithReviews(prs: PRRecord[]): Promise<PRRecord[]> {
  if (!GH_TOKEN) return prs;
  const toFetch = prs.slice(0, MAX_REVIEW_FETCH);
  const results = await Promise.allSettled(
    toFetch.map(async (pr) => {
      const url = `https://api.github.com/repos/${GH_OWNER}/${pr.repo}/pulls/${pr.number}/reviews?per_page=100`;
      const reviews = await ghFetchAllPages<any>(url);
      const cr = reviews.filter((r: any) => r.state === "CHANGES_REQUESTED").length;
      const ap = reviews.filter((r: any) => r.state === "APPROVED").length;
      return { ...pr, review_rounds: cr + ap, changes_requested: cr, approved: ap };
    })
  );
  const enriched = results.map((r, i) => r.status === "fulfilled" ? r.value : toFetch[i]);
  return [...enriched, ...prs.slice(MAX_REVIEW_FETCH)];
}

/* ══════════════════════════════════════════════════════════════════
 *  3. Copilot Metrics — 企业级 API（含语言/编辑器维度）
 *  ══════════════════════════════════════════════════════════════════ */
export async function fetchCopilotMetrics(): Promise<CopilotDayMetric[]> {
  if (!GH_TOKEN || !GH_ENTERPRISE) return [];
  const url = `https://api.github.com/enterprises/${GH_ENTERPRISE}/copilot/metrics`;
  try {
    const res = await fetch(url, { headers: ghHeaders, next: { revalidate: 300 } });
    if (!res.ok) return [];
    const raw: any[] = await res.json();
    return raw.map((d: any) => ({
      date: d.date,
      accepted_lines: d.copilot_ide_code_completions?.total_code_acceptances ?? d.accepted_lines ?? 0,
      suggested_lines: d.copilot_ide_code_completions?.total_code_suggestions ?? d.suggested_lines ?? 0,
      active_users: d.total_active_users ?? d.active_users ?? 0,
      chat_turns: d.copilot_ide_chat?.total_chats ?? 0,
      chat_engaged_users: d.copilot_ide_chat?.total_engaged_users ?? 0,
    }));
  } catch {
    return [];
  }
}

/* ── Copilot Language & Editor breakdown (从 metrics 端点解析) ── */
export async function fetchCopilotBreakdowns(): Promise<{ languages: CopilotLanguage[]; editors: CopilotEditor[] }> {
  if (!GH_TOKEN || !GH_ENTERPRISE) return { languages: [], editors: [] };
  const url = `https://api.github.com/enterprises/${GH_ENTERPRISE}/copilot/metrics`;
  try {
    const res = await fetch(url, { headers: ghHeaders, next: { revalidate: 300 } });
    if (!res.ok) return { languages: [], editors: [] };
    const raw: any[] = await res.json();
    const langMap = new Map<string, { suggested: number; accepted: number }>();
    const editorMap = new Map<string, { users: number; suggested: number; accepted: number }>();
    for (const day of raw) {
      for (const lang of day.copilot_ide_code_completions?.languages ?? []) {
        const name = lang.name || "Unknown";
        const prev = langMap.get(name) || { suggested: 0, accepted: 0 };
        langMap.set(name, {
          suggested: prev.suggested + (lang.total_code_suggestions ?? 0),
          accepted: prev.accepted + (lang.total_code_acceptances ?? 0),
        });
      }
      for (const ed of day.copilot_ide_code_completions?.editors ?? []) {
        const name = ed.name || "Unknown";
        const prev = editorMap.get(name) || { users: 0, suggested: 0, accepted: 0 };
        editorMap.set(name, {
          users: Math.max(prev.users, ed.total_engaged_users ?? 0),
          suggested: prev.suggested + (ed.total_code_suggestions ?? 0),
          accepted: prev.accepted + (ed.total_code_acceptances ?? 0),
        });
      }
    }
    return {
      languages: Array.from(langMap.entries()).map(([language, v]) => ({
        language, suggested_lines: v.suggested, accepted_lines: v.accepted,
      })),
      editors: Array.from(editorMap.entries()).map(([editor, v]) => ({
        editor, active_users: v.users, suggested_lines: v.suggested, accepted_lines: v.accepted,
      })),
    };
  } catch {
    return { languages: [], editors: [] };
  }
}

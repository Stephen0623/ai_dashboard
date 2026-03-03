export interface PRRecord {
  number: number;
  title: string;
  state: string;
  author: string;
  created_at: string;
  merged_at: string | null;
  closed_at: string | null;
  review_comments: number;
  issue_comments: number;
  review_rounds: number;
  changes_requested: number;
  approved: number;
  repo: string;
  base_ref: string;
}

export interface CopilotDayMetric {
  date: string;
  accepted_lines: number;
  suggested_lines: number;
  active_users: number;
  chat_turns?: number;
  chat_engaged_users?: number;
}

export interface StoryRecord {
  id: number;
  title: string;
  state: string;
  iteration: string;
  story_points: number | null;
  changed_date: string;
}

export interface WeeklyTrend {
  week: string;
  merge_count: number;
  lead_time_h: number;
  deploy_freq: number;
}

export interface KPIData {
  lead_time_h: number;
  pr_aging_days: number;
  deploy_freq_week: number;
  merge_rate: number;
  copilot_accept_rate: number;
  velocity_sp: number;
  comments_per_pr: number;
  active_copilot_users: number;
  total_prs: number;
  total_merged: number;
}

export interface DashboardData {
  kpi: KPIData;
  weekly_trends: WeeklyTrend[];
  prs: PRRecord[];
  copilot_daily: CopilotDayMetric[];
  stories: StoryRecord[];
  sprints: SprintVelocity[];
  copilot_languages: CopilotLanguage[];
  copilot_editors: CopilotEditor[];
}

export interface SprintVelocity {
  sprint: string;
  completed_sp: number;
  remaining_sp: number;
  total_sp: number;
}

export interface CopilotLanguage {
  language: string;
  accepted_lines: number;
  suggested_lines: number;
}

export interface CopilotEditor {
  editor: string;
  active_users: number;
  accepted_lines: number;
  suggested_lines: number;
}

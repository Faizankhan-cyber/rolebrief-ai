import type {
  ArchitectureType,
  HealthStatus,
  LaunchType,
  PricingTier,
  ToolCategory,
  ToolStream,
} from "@/lib/tool-meta";

export interface Profile {
  id: string;
  role: string | null;
  updated_at: string;
}

export interface UpdateItem {
  id: string;
  title: string;
  summary: string;
  why_it_matters: string;
  action_item: string | null;
  source_name: string | null;
  source_url: string;
  roles: string[];
  published_at: string;
  created_at: string;
  tool_url: string | null;
  pricing_tier: PricingTier;
  tool_category: ToolCategory;
  launch_type: LaunchType;
  tagline: string | null;
  stream: ToolStream;
  architecture_type: ArchitectureType;
  underlying_model: string | null;
  supports_byok: boolean;
  supports_local: boolean;
  health_status: HealthStatus;
  last_checked_at: string | null;
  repo_url: string | null;
  benchmark_prompt: string | null;
  benchmark_output: string | null;
}

export interface Bookmark {
  id: string;
  user_id: string;
  update_id: string;
  created_at: string;
}

export interface Upvote {
  id: string;
  user_id: string;
  update_id: string;
  created_at: string;
}

export type ToolSubmissionStatus = "pending" | "approved" | "rejected";

export interface ToolSubmission {
  id: string;
  user_id: string;
  tool_name: string;
  tool_url: string;
  repo_url: string | null;
  tagline: string;
  stream: ToolStream;
  pricing_tier: PricingTier;
  supports_byok: boolean;
  supports_local: boolean;
  notes: string | null;
  status: ToolSubmissionStatus;
  created_at: string;
}

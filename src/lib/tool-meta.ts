export const PRICING_TIERS = [
  "free",
  "free_api",
  "freemium",
  "open_source",
  "paid",
  "unknown",
] as const;

export type PricingTier = (typeof PRICING_TIERS)[number];

export const TOOL_CATEGORIES = [
  "coding",
  "design",
  "cloud_devops",
  "security",
  "data_ai",
  "productivity",
  "automation",
  "other",
] as const;

export type ToolCategory = (typeof TOOL_CATEGORIES)[number];

export const LAUNCH_TYPES = [
  "new_tool",
  "major_release",
  "open_source_drop",
] as const;

export type LaunchType = (typeof LAUNCH_TYPES)[number];

export const TOOL_STREAMS = [
  "dev_tools",
  "ai_agents",
  "study_productivity",
] as const;

export type ToolStream = (typeof TOOL_STREAMS)[number];

export const ARCHITECTURE_TYPES = [
  "native_model",
  "open_source",
  "api_wrapper",
  "unknown",
] as const;

export type ArchitectureType = (typeof ARCHITECTURE_TYPES)[number];

export const HEALTH_STATUSES = [
  "active",
  "stale_90d",
  "offline",
  "unknown",
] as const;

export type HealthStatus = (typeof HEALTH_STATUSES)[number];

export const PRICING_TIER_LABELS: Record<PricingTier, string> = {
  free: "Free",
  free_api: "Free API Tier",
  freemium: "Freemium",
  open_source: "Open Source",
  paid: "Paid",
  unknown: "Unknown",
};

export const TOOL_CATEGORY_LABELS: Record<ToolCategory, string> = {
  coding: "Coding",
  design: "Design",
  cloud_devops: "Cloud & DevOps",
  security: "Security",
  data_ai: "Data & AI",
  productivity: "Productivity",
  automation: "Automation",
  other: "Other",
};

export const LAUNCH_TYPE_LABELS: Record<LaunchType, string> = {
  new_tool: "New Tool",
  major_release: "Major Release",
  open_source_drop: "Open Source",
};

export const TOOL_STREAM_LABELS: Record<ToolStream, string> = {
  dev_tools: "Developer Tools & APIs",
  ai_agents: "AI Agents",
  study_productivity: "Study & Productivity",
};

export const ARCHITECTURE_TYPE_LABELS: Record<ArchitectureType, string> = {
  native_model: "Native Model",
  open_source: "Open Source",
  api_wrapper: "API Wrapper",
  unknown: "Unknown",
};

export const HEALTH_STATUS_LABELS: Record<HealthStatus, string> = {
  active: "Active",
  stale_90d: "Stale 90d+",
  offline: "Offline",
  unknown: "Unknown",
};

const PRICING_TIER_SET: ReadonlySet<string> = new Set(PRICING_TIERS);
const TOOL_CATEGORY_SET: ReadonlySet<string> = new Set(TOOL_CATEGORIES);
const LAUNCH_TYPE_SET: ReadonlySet<string> = new Set(LAUNCH_TYPES);
const TOOL_STREAM_SET: ReadonlySet<string> = new Set(TOOL_STREAMS);
const ARCHITECTURE_TYPE_SET: ReadonlySet<string> = new Set(ARCHITECTURE_TYPES);
const HEALTH_STATUS_SET: ReadonlySet<string> = new Set(HEALTH_STATUSES);

export function normalizePricingTier(value: unknown): PricingTier {
  if (typeof value !== "string") return "unknown";
  const normalized = value.trim().toLowerCase();
  return PRICING_TIER_SET.has(normalized)
    ? (normalized as PricingTier)
    : "unknown";
}

export function normalizeToolCategory(value: unknown): ToolCategory {
  if (typeof value !== "string") return "other";
  const normalized = value.trim().toLowerCase();
  return TOOL_CATEGORY_SET.has(normalized)
    ? (normalized as ToolCategory)
    : "other";
}

export function normalizeLaunchType(value: unknown): LaunchType {
  if (typeof value !== "string") return "new_tool";
  const normalized = value.trim().toLowerCase();
  return LAUNCH_TYPE_SET.has(normalized)
    ? (normalized as LaunchType)
    : "new_tool";
}

export function normalizeToolStream(value: unknown): ToolStream {
  if (typeof value !== "string") return "dev_tools";
  const normalized = value.trim().toLowerCase();
  return TOOL_STREAM_SET.has(normalized)
    ? (normalized as ToolStream)
    : "dev_tools";
}

export function normalizeArchitectureType(value: unknown): ArchitectureType {
  if (typeof value !== "string") return "unknown";
  const normalized = value.trim().toLowerCase();
  return ARCHITECTURE_TYPE_SET.has(normalized)
    ? (normalized as ArchitectureType)
    : "unknown";
}

export function normalizeHealthStatus(value: unknown): HealthStatus {
  if (typeof value !== "string") return "unknown";
  const normalized = value.trim().toLowerCase();
  return HEALTH_STATUS_SET.has(normalized)
    ? (normalized as HealthStatus)
    : "unknown";
}

export function parsePricingFilter(
  value: string | null | undefined,
): PricingTier | "all" {
  if (!value) return "all";
  const normalized = value.trim().toLowerCase();
  if (normalized === "unknown") return "all";
  return PRICING_TIER_SET.has(normalized)
    ? (normalized as PricingTier)
    : "all";
}

export function parseCategoryFilter(
  value: string | null | undefined,
): ToolCategory | "all" {
  if (!value) return "all";
  const normalized = value.trim().toLowerCase();
  return TOOL_CATEGORY_SET.has(normalized)
    ? (normalized as ToolCategory)
    : "all";
}

export function parseStreamFilter(
  value: string | null | undefined,
): ToolStream | "all" {
  if (!value) return "all";
  const normalized = value.trim().toLowerCase();
  return TOOL_STREAM_SET.has(normalized)
    ? (normalized as ToolStream)
    : "all";
}

export function parseArchitectureFilter(
  value: string | null | undefined,
): ArchitectureType | "all" {
  if (!value) return "all";
  const normalized = value.trim().toLowerCase();
  if (normalized === "unknown") return "all";
  return ARCHITECTURE_TYPE_SET.has(normalized)
    ? (normalized as ArchitectureType)
    : "all";
}

export function parseBooleanFilter(value: string | null | undefined): boolean {
  if (!value) return false;
  const normalized = value.trim().toLowerCase();
  return normalized === "1" || normalized === "true";
}

export function parseLaunchTypeFilter(
  value: string | null | undefined,
): LaunchType | "all" {
  if (!value) return "all";
  const normalized = value.trim().toLowerCase();
  return LAUNCH_TYPE_SET.has(normalized)
    ? (normalized as LaunchType)
    : "all";
}

export const FEED_SORT_OPTIONS = [
  "newest",
  "most_upvoted",
  "free_first",
] as const;

export type FeedSortOption = (typeof FEED_SORT_OPTIONS)[number];

export const FEED_SORT_LABELS: Record<FeedSortOption, string> = {
  newest: "Newest Launches",
  most_upvoted: "Most Upvoted",
  free_first: "Free & Open Source First",
};

const FEED_SORT_SET: ReadonlySet<string> = new Set(FEED_SORT_OPTIONS);

export function parseSortFilter(
  value: string | null | undefined,
): FeedSortOption {
  if (!value) return "newest";
  const normalized = value.trim().toLowerCase();
  return FEED_SORT_SET.has(normalized)
    ? (normalized as FeedSortOption)
    : "newest";
}

export function getPrimaryToolUrl(tool: {
  tool_url?: string | null;
  source_url: string;
}): string {
  const directUrl = tool.tool_url?.trim();
  return directUrl && directUrl.length > 0 ? directUrl : tool.source_url;
}

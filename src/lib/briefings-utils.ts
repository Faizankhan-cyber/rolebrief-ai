import {
  LAUNCH_TYPES,
  PRICING_TIERS,
  TOOL_CATEGORIES,
  TOOL_STREAMS,
  getPrimaryToolUrl,
  normalizeArchitectureType,
  normalizeHealthStatus,
  normalizeLaunchType,
  normalizePricingTier,
  normalizeToolCategory,
  normalizeToolStream,
  parseArchitectureFilter,
  parseBooleanFilter,
  parseCategoryFilter,
  parseLaunchTypeFilter,
  parsePricingFilter,
  parseSortFilter,
  parseStreamFilter,
  type ArchitectureType,
  type FeedSortOption,
  type HealthStatus,
  type LaunchType,
  type PricingTier,
  type ToolCategory,
  type ToolStream,
} from "./tool-meta.ts";

export { getPrimaryToolUrl };

export interface BriefingUpdate {
  id: string;
  title: string;
  source_name: string;
  source_url: string;
  published_at: string;
  roles: string[];
  summary: string;
  why_it_matters: string;
  action_item: string | null;
  created_at?: string;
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

export const BRIEFING_SELECT_COLUMNS =
  "id, title, source_name, source_url, published_at, roles, summary, why_it_matters, action_item, created_at, tool_url, pricing_tier, tool_category, launch_type, tagline, stream, architecture_type, underlying_model, supports_byok, supports_local, health_status, last_checked_at, repo_url, benchmark_prompt, benchmark_output";

function toNullableTrimmedString(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function normalizeBriefingUpdate(row: unknown): BriefingUpdate | null {
  if (!row || typeof row !== "object") {
    return null;
  }

  const candidate = row as Record<string, unknown>;
  if (
    typeof candidate.id !== "string" ||
    candidate.id.trim().length === 0 ||
    typeof candidate.title !== "string" ||
    candidate.title.trim().length === 0 ||
    typeof candidate.source_url !== "string" ||
    candidate.source_url.trim().length === 0 ||
    !Array.isArray(candidate.roles)
  ) {
    return null;
  }

  return {
    id: candidate.id,
    title: candidate.title,
    source_name:
      typeof candidate.source_name === "string" ? candidate.source_name : "",
    source_url: candidate.source_url,
    published_at:
      typeof candidate.published_at === "string" ? candidate.published_at : "",
    roles: candidate.roles.filter(
      (role): role is string => typeof role === "string"
    ),
    summary: typeof candidate.summary === "string" ? candidate.summary : "",
    why_it_matters:
      typeof candidate.why_it_matters === "string"
        ? candidate.why_it_matters
        : "",
    action_item: toNullableTrimmedString(candidate.action_item),
    ...(typeof candidate.created_at === "string"
      ? { created_at: candidate.created_at }
      : {}),
    tool_url: toNullableTrimmedString(candidate.tool_url),
    pricing_tier: normalizePricingTier(candidate.pricing_tier),
    tool_category: normalizeToolCategory(candidate.tool_category),
    launch_type: normalizeLaunchType(candidate.launch_type),
    tagline: toNullableTrimmedString(candidate.tagline),
    stream: normalizeToolStream(candidate.stream),
    architecture_type: normalizeArchitectureType(candidate.architecture_type),
    underlying_model: toNullableTrimmedString(candidate.underlying_model),
    supports_byok: candidate.supports_byok === true,
    supports_local: candidate.supports_local === true,
    health_status: normalizeHealthStatus(candidate.health_status),
    last_checked_at: toNullableTrimmedString(candidate.last_checked_at),
    repo_url: toNullableTrimmedString(candidate.repo_url),
    benchmark_prompt: toNullableTrimmedString(candidate.benchmark_prompt),
    benchmark_output: toNullableTrimmedString(candidate.benchmark_output),
  };
}

export function getLastUpdatedAt(updates: BriefingUpdate[]): string | null {
  if (updates.length === 0) {
    return null;
  }

  let latestTimestamp: string | null = null;
  let latestEpoch = -Infinity;

  for (const update of updates) {
    const candidate = update.published_at || update.created_at;
    if (!candidate) continue;

    const epoch = Date.parse(candidate);
    if (!Number.isNaN(epoch) && epoch > latestEpoch) {
      latestEpoch = epoch;
      latestTimestamp = candidate;
    } else if (latestTimestamp === null) {
      latestTimestamp = candidate;
    }
  }

  return latestTimestamp;
}

export type FilterBriefingsOptions = {
  query?: string | null;
  source?: string | null;
  pricing?: string | null;
  category?: string | null;
  launchType?: string | null;
  stream?: string | null;
  architecture?: string | null;
  byok?: boolean | string | null;
  local?: boolean | string | null;
  hideWrappers?: boolean | string | null;
  hasBenchmark?: boolean | string | null;
  activeOnly?: boolean | string | null;
};

function resolveBooleanFilter(
  value: boolean | string | null | undefined
): boolean {
  if (typeof value === "boolean") return value;
  return parseBooleanFilter(value);
}

export function getAvailableSources(updates: BriefingUpdate[]): string[] {
  const uniqueSources = new Set<string>();

  for (const update of updates) {
    const source = update.source_name?.trim();
    if (source) {
      uniqueSources.add(source);
    }
  }

  return Array.from(uniqueSources).sort((a, b) => a.localeCompare(b));
}

export function getAvailableCategories(
  updates: BriefingUpdate[]
): ToolCategory[] {
  const present = new Set<ToolCategory>();

  for (const update of updates) {
    present.add(update.tool_category);
  }

  return TOOL_CATEGORIES.filter((category) => present.has(category));
}

export function getAvailablePricingTiers(
  updates: BriefingUpdate[]
): PricingTier[] {
  const present = new Set<PricingTier>();

  for (const update of updates) {
    if (update.pricing_tier !== "unknown") {
      present.add(update.pricing_tier);
    }
  }

  return PRICING_TIERS.filter(
    (tier) => tier !== "unknown" && present.has(tier)
  );
}

export function getAvailableLaunchTypes(
  updates: BriefingUpdate[]
): LaunchType[] {
  const present = new Set<LaunchType>();

  for (const update of updates) {
    present.add(update.launch_type);
  }

  return LAUNCH_TYPES.filter((launchType) => present.has(launchType));
}

export function getAvailableStreams(updates: BriefingUpdate[]): ToolStream[] {
  const present = new Set<ToolStream>();

  for (const update of updates) {
    present.add(update.stream);
  }

  return TOOL_STREAMS.filter((stream) => present.has(stream));
}

export function getStreamCounts(
  updates: BriefingUpdate[]
): Record<ToolStream | "all", number> {
  const counts: Record<ToolStream | "all", number> = {
    all: updates.length,
    dev_tools: 0,
    ai_agents: 0,
    study_productivity: 0,
  };

  for (const update of updates) {
    counts[update.stream] += 1;
  }

  return counts;
}

export type FeedStats = {
  total: number;
  openSource: number;
  freeOrFreeApi: number;
  supportsLocal: number;
  supportsByok: number;
  verifiedBenchmarks: number;
};

export function getFeedStats(updates: BriefingUpdate[]): FeedStats {
  let openSource = 0;
  let freeOrFreeApi = 0;
  let supportsLocal = 0;
  let supportsByok = 0;
  let verifiedBenchmarks = 0;

  for (const update of updates) {
    if (
      update.pricing_tier === "open_source" ||
      update.architecture_type === "open_source"
    ) {
      openSource += 1;
    }
    if (
      update.pricing_tier === "free" ||
      update.pricing_tier === "free_api" ||
      update.pricing_tier === "open_source"
    ) {
      freeOrFreeApi += 1;
    }
    if (update.supports_local) {
      supportsLocal += 1;
    }
    if (update.supports_byok) {
      supportsByok += 1;
    }
    if (update.benchmark_prompt && update.benchmark_output) {
      verifiedBenchmarks += 1;
    }
  }

  return {
    total: updates.length,
    openSource,
    freeOrFreeApi,
    supportsLocal,
    supportsByok,
    verifiedBenchmarks,
  };
}

export function filterBriefings(
  updates: BriefingUpdate[],
  options?: FilterBriefingsOptions
): BriefingUpdate[] {
  const normalizedQuery = options?.query?.trim().toLowerCase() ?? "";
  const normalizedSource = options?.source?.trim() ?? "";
  const filterBySource =
    normalizedSource.length > 0 && normalizedSource.toLowerCase() !== "all";
  const normalizedSourceLower = normalizedSource.toLowerCase();

  const pricing = parsePricingFilter(options?.pricing);
  const filterByPricing = pricing !== "all";

  const category = parseCategoryFilter(options?.category);
  const filterByCategory = category !== "all";

  const launchType = parseLaunchTypeFilter(options?.launchType);
  const filterByLaunchType = launchType !== "all";

  const stream = parseStreamFilter(options?.stream);
  const filterByStream = stream !== "all";

  const architecture = parseArchitectureFilter(options?.architecture);
  const filterByArchitecture = architecture !== "all";

  const filterByByok = resolveBooleanFilter(options?.byok);
  const filterByLocal = resolveBooleanFilter(options?.local);
  const filterHideWrappers = resolveBooleanFilter(options?.hideWrappers);
  const filterByBenchmark = resolveBooleanFilter(options?.hasBenchmark);
  const filterActiveOnly = resolveBooleanFilter(options?.activeOnly);

  if (
    !normalizedQuery &&
    !filterBySource &&
    !filterByPricing &&
    !filterByCategory &&
    !filterByLaunchType &&
    !filterByStream &&
    !filterByArchitecture &&
    !filterByByok &&
    !filterByLocal &&
    !filterHideWrappers &&
    !filterByBenchmark &&
    !filterActiveOnly
  ) {
    return updates;
  }

  return updates.filter((update) => {
    if (filterBySource) {
      const updateSource = update.source_name?.trim().toLowerCase() ?? "";
      if (updateSource !== normalizedSourceLower) {
        return false;
      }
    }

    if (filterByPricing && update.pricing_tier !== pricing) {
      return false;
    }

    if (filterByCategory && update.tool_category !== category) {
      return false;
    }

    if (filterByLaunchType && update.launch_type !== launchType) {
      return false;
    }

    if (filterByStream && update.stream !== stream) {
      return false;
    }

    if (filterByArchitecture && update.architecture_type !== architecture) {
      return false;
    }

    if (filterByByok && !update.supports_byok) {
      return false;
    }

    if (filterByLocal && !update.supports_local) {
      return false;
    }

    if (filterHideWrappers && update.architecture_type === "api_wrapper") {
      return false;
    }

    if (
      filterByBenchmark &&
      !(update.benchmark_prompt && update.benchmark_output)
    ) {
      return false;
    }

    if (filterActiveOnly && update.health_status !== "active") {
      return false;
    }

    if (normalizedQuery) {
      const haystack = [
        update.title,
        update.tagline ?? "",
        update.summary,
        update.why_it_matters,
        update.action_item ?? "",
        update.source_name,
        update.underlying_model ?? "",
      ];

      const matchesQuery = haystack.some((field) =>
        field.toLowerCase().includes(normalizedQuery)
      );

      if (!matchesQuery) {
        return false;
      }
    }

    return true;
  });
}

const PRICING_SORT_RANK: Record<PricingTier, number> = {
  free: 0,
  open_source: 1,
  free_api: 2,
  freemium: 3,
  paid: 4,
  unknown: 5,
};

function publishedEpoch(update: BriefingUpdate): number {
  const epoch = Date.parse(update.published_at || update.created_at || "");
  return Number.isNaN(epoch) ? 0 : epoch;
}

export function sortBriefings(
  updates: BriefingUpdate[],
  sortBy: FeedSortOption | string | null | undefined,
  upvoteCounts?: Record<string, number>
): BriefingUpdate[] {
  const resolvedSort = parseSortFilter(
    typeof sortBy === "string" ? sortBy : undefined
  );

  if (resolvedSort === "newest" || updates.length <= 1) {
    return updates;
  }

  const copy = [...updates];

  if (resolvedSort === "most_upvoted") {
    const counts = upvoteCounts ?? {};
    copy.sort((a, b) => {
      const diff = (counts[b.id] ?? 0) - (counts[a.id] ?? 0);
      if (diff !== 0) return diff;
      return publishedEpoch(b) - publishedEpoch(a);
    });
    return copy;
  }

  if (resolvedSort === "free_first") {
    copy.sort((a, b) => {
      const rankDiff =
        PRICING_SORT_RANK[a.pricing_tier] - PRICING_SORT_RANK[b.pricing_tier];
      if (rankDiff !== 0) return rankDiff;
      return publishedEpoch(b) - publishedEpoch(a);
    });
    return copy;
  }

  return copy;
}

export const DEFAULT_FEED_LIMIT = 24;
export const FEED_LIMIT_STEP = 24;
export const MAX_FEED_LIMIT = 120;

export function parseFeedLimit(value: string | null | undefined): number {
  if (!value) return DEFAULT_FEED_LIMIT;
  const parsed = Number.parseInt(value.trim(), 10);
  if (!Number.isFinite(parsed) || parsed < 1) {
    return DEFAULT_FEED_LIMIT;
  }
  return Math.min(MAX_FEED_LIMIT, Math.max(DEFAULT_FEED_LIMIT, parsed));
}

export type LaunchDateSectionLabel =
  | "Launched Today"
  | "This Week"
  | "Earlier";

export type LaunchDateGroup = {
  label: LaunchDateSectionLabel;
  updates: BriefingUpdate[];
};

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const MS_PER_WEEK = 7 * MS_PER_DAY;

function utcDateKey(date: Date): string {
  return `${date.getUTCFullYear()}-${date.getUTCMonth()}-${date.getUTCDate()}`;
}

export function groupUpdatesByLaunchDate(
  updates: BriefingUpdate[],
  now: Date = new Date()
): LaunchDateGroup[] {
  if (updates.length === 0) {
    return [];
  }

  const nowEpoch = now.getTime();
  const todayUtcKey = utcDateKey(now);

  const todayBucket: BriefingUpdate[] = [];
  const weekBucket: BriefingUpdate[] = [];
  const earlierBucket: BriefingUpdate[] = [];

  for (const update of updates) {
    const rawTimestamp = update.published_at || update.created_at || "";
    const parsedEpoch = Date.parse(rawTimestamp);

    if (Number.isNaN(parsedEpoch)) {
      earlierBucket.push(update);
      continue;
    }

    const ageMs = nowEpoch - parsedEpoch;
    const isSameUtcDay = utcDateKey(new Date(parsedEpoch)) === todayUtcKey;

    if (isSameUtcDay || (ageMs >= 0 && ageMs <= MS_PER_DAY)) {
      todayBucket.push(update);
    } else if (ageMs > MS_PER_DAY && ageMs <= MS_PER_WEEK) {
      weekBucket.push(update);
    } else if (ageMs < 0) {
      todayBucket.push(update);
    } else {
      earlierBucket.push(update);
    }
  }

  const groups: LaunchDateGroup[] = [];
  if (todayBucket.length > 0) {
    groups.push({ label: "Launched Today", updates: todayBucket });
  }
  if (weekBucket.length > 0) {
    groups.push({ label: "This Week", updates: weekBucket });
  }
  if (earlierBucket.length > 0) {
    groups.push({ label: "Earlier", updates: earlierBucket });
  }

  return groups;
}

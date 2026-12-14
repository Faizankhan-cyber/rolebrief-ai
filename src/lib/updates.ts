import { createClient } from "@/lib/supabase/server";
import {
  normalizeLaunchType,
  normalizePricingTier,
  normalizeToolCategory,
  type LaunchType,
  type PricingTier,
  type ToolCategory,
} from "./tool-meta";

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
}

export type GetBriefingsOptions = {
  role?: string | null;
  limit?: number;
};

export type GetBriefingsResult = {
  updates: BriefingUpdate[];
  error: string | null;
};

export const BRIEFING_SELECT_COLUMNS =
  "id, title, source_name, source_url, published_at, roles, summary, why_it_matters, action_item, created_at, tool_url, pricing_tier, tool_category, launch_type, tagline";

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
  };
}

export async function getBriefings(
  options?: GetBriefingsOptions
): Promise<GetBriefingsResult> {
  try {
    const supabase = await createClient();
    const limit = options?.limit ?? 30;
    const role = options?.role?.trim() ?? null;

    let query = supabase
      .from("updates")
      .select(BRIEFING_SELECT_COLUMNS)
      .order("published_at", { ascending: false })
      .limit(limit);

    if (role && role !== "all") {
      query = query.contains("roles", [role]);
    }

    const { data, error } = await query;

    if (error) {
      console.error("Failed to fetch briefings from Supabase:", error.message);
      return { updates: [], error: "Unable to load briefings right now." };
    }

    const updates: BriefingUpdate[] = [];
    for (const row of (data ?? []) as unknown[]) {
      const normalized = normalizeBriefingUpdate(row);
      if (normalized) {
        updates.push(normalized);
      }
    }

    return {
      updates,
      error: null,
    };
  } catch (err) {
    console.error("Unexpected error fetching briefings:", err);
    return { updates: [], error: "Unable to load briefings right now." };
  }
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
};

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

export function filterBriefings(
  updates: BriefingUpdate[],
  options?: FilterBriefingsOptions
): BriefingUpdate[] {
  const normalizedQuery = options?.query?.trim().toLowerCase() ?? "";
  const normalizedSource = options?.source?.trim() ?? "";
  const filterBySource =
    normalizedSource.length > 0 && normalizedSource.toLowerCase() !== "all";
  const normalizedSourceLower = normalizedSource.toLowerCase();

  if (!normalizedQuery && !filterBySource) {
    return updates;
  }

  return updates.filter((update) => {
    if (filterBySource) {
      const updateSource = update.source_name?.trim().toLowerCase() ?? "";
      if (updateSource !== normalizedSourceLower) {
        return false;
      }
    }

    if (normalizedQuery) {
      const haystack = [
        update.title,
        update.summary,
        update.why_it_matters,
        update.action_item ?? "",
        update.source_name,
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

import { createClient } from "@/lib/supabase/server";
import {
  BRIEFING_SELECT_COLUMNS,
  normalizeBriefingUpdate,
  type BriefingUpdate,
} from "./briefings-utils";

export {
  BRIEFING_SELECT_COLUMNS,
  DEFAULT_FEED_LIMIT,
  FEED_LIMIT_STEP,
  MAX_FEED_LIMIT,
  filterBriefings,
  getAvailableCategories,
  getAvailableLaunchTypes,
  getAvailablePricingTiers,
  getAvailableSources,
  getAvailableStreams,
  getFeedStats,
  getLastUpdatedAt,
  getPrimaryToolUrl,
  getStreamCounts,
  groupUpdatesByLaunchDate,
  normalizeBriefingUpdate,
  parseFeedLimit,
  sortBriefings,
  type BriefingUpdate,
  type FeedStats,
  type FilterBriefingsOptions,
  type LaunchDateGroup,
  type LaunchDateSectionLabel,
} from "./briefings-utils";

export type GetBriefingsOptions = {
  role?: string | null;
  limit?: number;
};

export type GetBriefingsResult = {
  updates: BriefingUpdate[];
  error: string | null;
  totalCount?: number;
  hasMore?: boolean;
};

export async function getBriefings(
  options?: GetBriefingsOptions
): Promise<GetBriefingsResult> {
  try {
    const supabase = await createClient();
    const limit = Math.min(120, Math.max(1, options?.limit ?? 24));
    const role = options?.role?.trim() ?? null;

    let query = supabase
      .from("updates")
      .select(BRIEFING_SELECT_COLUMNS, { count: "exact" })
      .order("published_at", { ascending: false })
      .limit(limit);

    if (role && role !== "all") {
      query = query.contains("roles", [role]);
    }

    const { data, count, error } = await query;

    if (error) {
      console.error("Failed to fetch briefings from Supabase:", error.message);
      return {
        updates: [],
        totalCount: 0,
        hasMore: false,
        error: "Unable to load briefings right now.",
      };
    }

    const updates: BriefingUpdate[] = [];
    for (const row of (data ?? []) as unknown[]) {
      const normalized = normalizeBriefingUpdate(row);
      if (normalized) {
        updates.push(normalized);
      }
    }

    const totalCount =
      typeof count === "number" && count >= updates.length
        ? count
        : updates.length;

    return {
      updates,
      totalCount,
      hasMore: totalCount > updates.length && limit < 120,
      error: null,
    };
  } catch (err) {
    console.error("Unexpected error fetching briefings:", err);
    return {
      updates: [],
      totalCount: 0,
      hasMore: false,
      error: "Unable to load briefings right now.",
    };
  }
}

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function getBriefingById(
  id: string
): Promise<{ update: BriefingUpdate | null; error: string | null }> {
  const trimmedId = id.trim();
  if (!UUID_PATTERN.test(trimmedId)) {
    return { update: null, error: null };
  }

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("updates")
      .select(BRIEFING_SELECT_COLUMNS)
      .eq("id", trimmedId)
      .maybeSingle();

    if (error) {
      console.error("Failed to fetch briefing by ID:", error.message);
      return { update: null, error: "Unable to load tool details right now." };
    }

    return {
      update: data ? normalizeBriefingUpdate(data) : null,
      error: null,
    };
  } catch (err) {
    console.error("Unexpected error fetching briefing by ID:", err);
    return { update: null, error: "Unable to load tool details right now." };
  }
}

export async function getRelatedBriefings(
  target: BriefingUpdate,
  limit = 3
): Promise<BriefingUpdate[]> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("updates")
      .select(BRIEFING_SELECT_COLUMNS)
      .eq("stream", target.stream)
      .neq("id", target.id)
      .order("published_at", { ascending: false })
      .limit(limit * 3);

    if (error || !data) {
      return [];
    }

    const candidates: BriefingUpdate[] = [];
    for (const row of data as unknown[]) {
      const normalized = normalizeBriefingUpdate(row);
      if (normalized) {
        candidates.push(normalized);
      }
    }

    const targetRoles = new Set(target.roles);
    candidates.sort((a, b) => {
      const aCategoryScore = a.tool_category === target.tool_category ? 2 : 0;
      const bCategoryScore = b.tool_category === target.tool_category ? 2 : 0;
      const aRoleOverlap = a.roles.filter((r) => targetRoles.has(r)).length;
      const bRoleOverlap = b.roles.filter((r) => targetRoles.has(r)).length;
      return bCategoryScore + bRoleOverlap - (aCategoryScore + aRoleOverlap);
    });

    return candidates.slice(0, limit);
  } catch (err) {
    console.error("Unexpected error fetching related briefings:", err);
    return [];
  }
}

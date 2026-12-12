import { createClient } from "@/lib/supabase/server";
import type {
  BriefingUpdate,
  GetBriefingsOptions,
  GetBriefingsResult,
} from "@/lib/updates";

const BOOKMARKED_UPDATES_SELECT =
  "id, title, source_name, source_url, published_at, roles, summary, why_it_matters, action_item, created_at";

interface BookmarkIdRow {
  update_id: string | null;
}

interface BookmarkWithUpdateRow {
  created_at: string;
  updates: BriefingUpdate | BriefingUpdate[] | null;
}

function isValidBriefingUpdate(value: unknown): value is BriefingUpdate {
  if (!value || typeof value !== "object") {
    return false;
  }

  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.id === "string" &&
    typeof candidate.title === "string" &&
    typeof candidate.source_url === "string" &&
    Array.isArray(candidate.roles)
  );
}

export async function getUserBookmarkIds(userId: string): Promise<Set<string>> {
  try {
    const supabase = await createClient();

    const { data, error } = await supabase
      .from("bookmarks")
      .select("update_id")
      .eq("user_id", userId);

    if (error) {
      console.error(
        "Failed to fetch user bookmark IDs from Supabase:",
        error.message
      );
      return new Set<string>();
    }

    const ids = new Set<string>();
    for (const row of (data ?? []) as BookmarkIdRow[]) {
      if (typeof row.update_id === "string" && row.update_id.length > 0) {
        ids.add(row.update_id);
      }
    }

    return ids;
  } catch (err) {
    console.error("Unexpected error fetching user bookmark IDs:", err);
    return new Set<string>();
  }
}

export async function getBookmarkedBriefings(
  userId: string,
  options?: GetBriefingsOptions
): Promise<GetBriefingsResult> {
  try {
    const supabase = await createClient();
    const limit = options?.limit ?? 50;
    const role = options?.role?.trim() ?? null;

    const { data, error } = await supabase
      .from("bookmarks")
      .select(`created_at, updates (${BOOKMARKED_UPDATES_SELECT})`)
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(limit);

    if (error) {
      console.error(
        "Failed to fetch bookmarked briefings from Supabase:",
        error.message
      );
      return {
        updates: [],
        error: "Unable to load saved briefings right now.",
      };
    }

    const extracted: BriefingUpdate[] = [];
    for (const row of (data ?? []) as BookmarkWithUpdateRow[]) {
      const joined = Array.isArray(row.updates) ? row.updates[0] : row.updates;
      if (isValidBriefingUpdate(joined)) {
        extracted.push(joined);
      }
    }

    const updates =
      role && role !== "all"
        ? extracted.filter((update) => update.roles.includes(role))
        : extracted;

    return {
      updates,
      error: null,
    };
  } catch (err) {
    console.error("Unexpected error fetching bookmarked briefings:", err);
    return {
      updates: [],
      error: "Unable to load saved briefings right now.",
    };
  }
}

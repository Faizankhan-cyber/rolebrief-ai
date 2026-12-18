import { createClient } from "@/lib/supabase/server";

export type UpvoteSummary = {
  counts: Record<string, number>;
  userUpvotedIds: Set<string>;
};

interface UpvoteRow {
  update_id: string | null;
  user_id: string | null;
}

export async function getUpvoteSummary(
  userId: string,
  updateIds: string[]
): Promise<UpvoteSummary> {
  const counts: Record<string, number> = {};
  const userUpvotedIds = new Set<string>();

  if (updateIds.length === 0) {
    return { counts, userUpvotedIds };
  }

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("upvotes")
      .select("update_id, user_id")
      .in("update_id", updateIds);

    if (error) {
      console.error("Failed to fetch upvotes from Supabase:", error.message);
      return { counts, userUpvotedIds };
    }

    for (const row of (data ?? []) as UpvoteRow[]) {
      if (typeof row.update_id !== "string" || row.update_id.length === 0) {
        continue;
      }

      counts[row.update_id] = (counts[row.update_id] ?? 0) + 1;
      if (row.user_id === userId) {
        userUpvotedIds.add(row.update_id);
      }
    }

    return { counts, userUpvotedIds };
  } catch (err) {
    console.error("Unexpected error fetching upvotes:", err);
    return { counts, userUpvotedIds };
  }
}

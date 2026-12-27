import { createClient } from "@/lib/supabase/server";
import { normalizePricingTier, normalizeToolStream } from "@/lib/tool-meta";
import type { ToolSubmission, ToolSubmissionStatus } from "@/types/database";

const VALID_STATUSES = new Set<ToolSubmissionStatus>([
  "pending",
  "approved",
  "rejected",
]);

function normalizeStatus(value: unknown): ToolSubmissionStatus {
  if (
    typeof value === "string" &&
    VALID_STATUSES.has(value as ToolSubmissionStatus)
  ) {
    return value as ToolSubmissionStatus;
  }
  return "pending";
}

export async function getUserSubmissions(
  userId: string,
  limit = 10
): Promise<ToolSubmission[]> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("tool_submissions")
      .select(
        "id, user_id, tool_name, tool_url, repo_url, tagline, stream, pricing_tier, supports_byok, supports_local, notes, status, created_at"
      )
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(limit);

    if (error || !data) {
      return [];
    }

    const submissions: ToolSubmission[] = [];
    for (const row of data as Record<string, unknown>[]) {
      if (
        typeof row.id !== "string" ||
        typeof row.tool_name !== "string" ||
        typeof row.tool_url !== "string" ||
        typeof row.tagline !== "string"
      ) {
        continue;
      }

      submissions.push({
        id: row.id,
        user_id: typeof row.user_id === "string" ? row.user_id : userId,
        tool_name: row.tool_name,
        tool_url: row.tool_url,
        repo_url: typeof row.repo_url === "string" ? row.repo_url : null,
        tagline: row.tagline,
        stream: normalizeToolStream(row.stream),
        pricing_tier: normalizePricingTier(row.pricing_tier),
        supports_byok: row.supports_byok === true,
        supports_local: row.supports_local === true,
        notes: typeof row.notes === "string" ? row.notes : null,
        status: normalizeStatus(row.status),
        created_at:
          typeof row.created_at === "string"
            ? row.created_at
            : new Date().toISOString(),
      });
    }

    return submissions;
  } catch (err) {
    console.error("Unexpected error fetching tool submissions:", err);
    return [];
  }
}

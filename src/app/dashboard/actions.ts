"use server";

import { revalidatePath } from "next/cache";
import { SUPPORTED_ROLES } from "@/lib/roles";
import { createClient } from "@/lib/supabase/server";
import { normalizePricingTier, normalizeToolStream } from "@/lib/tool-meta";

const VALID_ROLE_IDS = new Set(SUPPORTED_ROLES.map((role) => role.id));
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function updateDefaultRole(
  newRole: string
): Promise<{ error?: string }> {
  const trimmedRole = newRole.trim();
  if (!VALID_ROLE_IDS.has(trimmedRole)) {
    return { error: "Invalid role selected." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "You must be signed in." };
  }

  const { error } = await supabase.from("profiles").upsert(
    {
      id: user.id,
      role: trimmedRole,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "id" }
  );

  if (error) {
    console.error("Failed to update default role:", error.message);
    return { error: "Couldn't update your default role. Please try again." };
  }

  revalidatePath("/dashboard");
  return {};
}

export async function toggleBookmark(
  updateId: string,
  shouldBookmark: boolean
): Promise<{ bookmarked?: boolean; error?: string }> {
  const trimmedUpdateId = updateId.trim();
  if (!UUID_REGEX.test(trimmedUpdateId)) {
    return { error: "Invalid briefing ID." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "You must be signed in to save briefings." };
  }

  if (shouldBookmark) {
    const { error } = await supabase.from("bookmarks").upsert(
      {
        user_id: user.id,
        update_id: trimmedUpdateId,
      },
      { onConflict: "user_id,update_id", ignoreDuplicates: true }
    );

    if (error) {
      console.error("Failed to save bookmark:", error.message);
      return { error: "Couldn't update bookmark. Please try again." };
    }
  } else {
    const { error } = await supabase
      .from("bookmarks")
      .delete()
      .eq("user_id", user.id)
      .eq("update_id", trimmedUpdateId);

    if (error) {
      console.error("Failed to remove bookmark:", error.message);
      return { error: "Couldn't update bookmark. Please try again." };
    }
  }

  revalidatePath("/dashboard");
  revalidatePath(`/tools/${trimmedUpdateId}`);
  return { bookmarked: shouldBookmark };
}

export async function toggleUpvote(
  updateId: string,
  shouldUpvote: boolean
): Promise<{ upvoted?: boolean; error?: string }> {
  const trimmedUpdateId = updateId.trim();
  if (!UUID_REGEX.test(trimmedUpdateId)) {
    return { error: "Invalid tool ID." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "You must be signed in to upvote tools." };
  }

  if (shouldUpvote) {
    const { error } = await supabase.from("upvotes").upsert(
      {
        user_id: user.id,
        update_id: trimmedUpdateId,
      },
      { onConflict: "user_id,update_id", ignoreDuplicates: true }
    );

    if (error) {
      console.error("Failed to save upvote:", error.message);
      return { error: "Couldn't update upvote. Please try again." };
    }
  } else {
    const { error } = await supabase
      .from("upvotes")
      .delete()
      .eq("user_id", user.id)
      .eq("update_id", trimmedUpdateId);

    if (error) {
      console.error("Failed to remove upvote:", error.message);
      return { error: "Couldn't update upvote. Please try again." };
    }
  }

  revalidatePath("/dashboard");
  revalidatePath(`/tools/${trimmedUpdateId}`);
  return { upvoted: shouldUpvote };
}

export type SubmitToolInput = {
  toolName: string;
  toolUrl: string;
  repoUrl?: string;
  tagline: string;
  stream: string;
  pricingTier: string;
  supportsByok: boolean;
  supportsLocal: boolean;
  notes?: string;
};

function parseHttpUrl(raw: string | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export async function submitToolLaunch(
  input: SubmitToolInput
): Promise<{ submitted?: boolean; error?: string }> {
  const toolName = input.toolName.trim();
  if (toolName.length < 2 || toolName.length > 120) {
    return { error: "Tool name must be between 2 and 120 characters." };
  }

  const tagline = input.tagline.trim();
  if (tagline.length < 6 || tagline.length > 200) {
    return { error: "Tagline must be between 6 and 200 characters." };
  }

  const toolUrl = parseHttpUrl(input.toolUrl);
  if (!toolUrl) {
    return { error: "Please enter a valid http:// or https:// tool URL." };
  }

  const rawRepo = input.repoUrl?.trim() ?? "";
  const repoUrl = rawRepo ? parseHttpUrl(rawRepo) : null;
  if (rawRepo && !repoUrl) {
    return { error: "Repository URL must be a valid http:// or https:// URL." };
  }

  const notes = input.notes?.trim() || null;
  if (notes && notes.length > 500) {
    return { error: "Notes must be 500 characters or fewer." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "You must be signed in to submit a tool." };
  }

  const { error } = await supabase.from("tool_submissions").insert({
    user_id: user.id,
    tool_name: toolName,
    tool_url: toolUrl,
    repo_url: repoUrl,
    tagline,
    stream: normalizeToolStream(input.stream),
    pricing_tier: normalizePricingTier(input.pricingTier),
    supports_byok: Boolean(input.supportsByok),
    supports_local: Boolean(input.supportsLocal),
    notes,
    status: "pending",
  });

  if (error) {
    if (error.code === "23505") {
      return { error: "You have already submitted this tool URL." };
    }
    console.error("Failed to submit tool launch:", error.message);
    return {
      error: "Couldn't submit tool right now. Please try again later.",
    };
  }

  revalidatePath("/dashboard");
  return { submitted: true };
}

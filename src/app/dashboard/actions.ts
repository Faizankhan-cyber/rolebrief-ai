"use server";

import { revalidatePath } from "next/cache";
import { SUPPORTED_ROLES } from "@/lib/roles";
import { createClient } from "@/lib/supabase/server";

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

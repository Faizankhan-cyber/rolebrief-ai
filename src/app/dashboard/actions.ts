"use server";

import { revalidatePath } from "next/cache";
import { SUPPORTED_ROLES } from "@/lib/roles";
import { createClient } from "@/lib/supabase/server";

const VALID_ROLE_IDS = new Set(SUPPORTED_ROLES.map((role) => role.id));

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

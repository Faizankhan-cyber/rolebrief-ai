"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { SUPPORTED_ROLES } from "@/lib/roles";
import { createClient } from "@/lib/supabase/client";

type DashboardClientProps = {
  userId: string;
  userEmail: string;
  initialRole: string | null;
};

export function DashboardClient({
  userId,
  userEmail,
  initialRole,
}: DashboardClientProps) {
  const router = useRouter();
  const [selectedRole, setSelectedRole] = useState<string | null>(initialRole);
  const [isSaving, setIsSaving] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [saveStatus, setSaveStatus] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleSelectRole(roleId: string) {
    if (isSaving || roleId === selectedRole) return;

    const previousRole = selectedRole;
    setSelectedRole(roleId);
    setIsSaving(true);
    setSaveStatus(null);
    setErrorMessage(null);

    try {
      const supabase = createClient();
      const { error } = await supabase.from("profiles").upsert(
        {
          id: userId,
          role: roleId,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "id" }
      );

      if (error) {
        setSelectedRole(previousRole);
        setErrorMessage(error.message);
        return;
      }

      const matched = SUPPORTED_ROLES.find((r) => r.id === roleId);
      setSaveStatus(`Saved role: ${matched?.label ?? roleId}`);
      router.refresh();
    } catch {
      setSelectedRole(previousRole);
      setErrorMessage("Failed to save your role. Please try again.");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleSignOut() {
    setIsSigningOut(true);
    setErrorMessage(null);

    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      router.push("/login");
      router.refresh();
    } catch {
      setErrorMessage("Failed to sign out. Please try again.");
      setIsSigningOut(false);
    }
  }

  return (
    <div className="relative z-10 mx-auto w-full max-w-5xl space-y-10">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-zinc-800/80 pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Signed in as <span className="text-zinc-200">{userEmail}</span>
          </p>
        </div>

        <button
          type="button"
          onClick={handleSignOut}
          disabled={isSigningOut}
          className="inline-flex items-center justify-center self-start rounded-xl border border-zinc-800 bg-zinc-900/80 px-4 py-2 text-xs font-medium text-zinc-200 transition-colors hover:border-zinc-700 hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-60 sm:self-auto"
        >
          {isSigningOut ? "Signing out..." : "Sign Out"}
        </button>
      </div>

      {/* Role Selector */}
      <section aria-labelledby="role-selector-heading">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2
              id="role-selector-heading"
              className="text-sm font-semibold text-white"
            >
              Your Role
            </h2>
            <p className="mt-1 text-xs text-zinc-400">
              Select your primary role to tailor your daily AI updates.
            </p>
          </div>

          <div className="min-h-6">
            {isSaving && (
              <span className="inline-flex items-center rounded-full border border-zinc-800 bg-zinc-900 px-3 py-1 text-xs text-zinc-300">
                Saving...
              </span>
            )}
            {!isSaving && saveStatus && (
              <span
                role="status"
                className="inline-flex items-center rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300"
              >
                {saveStatus}
              </span>
            )}
          </div>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-300"
          >
            {errorMessage}
          </div>
        )}

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {SUPPORTED_ROLES.map((role) => {
            const isSelected = selectedRole === role.id;

            return (
              <button
                key={role.id}
                type="button"
                aria-pressed={isSelected}
                disabled={isSaving}
                onClick={() => handleSelectRole(role.id)}
                className={`flex flex-col justify-between rounded-2xl border p-5 text-left backdrop-blur-sm transition-all disabled:cursor-not-allowed disabled:opacity-70 ${
                  isSelected
                    ? "border-indigo-500 bg-indigo-500/10 ring-1 ring-indigo-500/50"
                    : "border-zinc-800/80 bg-zinc-900/40 hover:border-zinc-700 hover:bg-zinc-900/60"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-white">
                      {role.label}
                    </h3>
                    {isSelected && (
                      <span className="rounded-full bg-indigo-500/20 px-2 py-0.5 text-[10px] font-medium text-indigo-300">
                        Selected
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
                    {role.description}
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap gap-1.5">
                  {role.focusAreas.map((area) => (
                    <span
                      key={area}
                      className="rounded-full border border-zinc-800 bg-zinc-950/70 px-2.5 py-0.5 text-[11px] font-medium text-zinc-300"
                    >
                      {area}
                    </span>
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Daily Briefing Placeholder */}
      <section aria-labelledby="briefing-placeholder-heading">
        <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/40 p-6 backdrop-blur-sm sm:p-8">
          <span className="inline-flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-950/70 px-3 py-1 text-[11px] font-medium text-zinc-400">
            Daily Briefing
          </span>
          <h2
            id="briefing-placeholder-heading"
            className="mt-4 text-base font-medium text-zinc-200"
          >
            Your daily role-tailored AI briefing will appear here soon.
          </h2>
        </div>
      </section>
    </div>
  );
}

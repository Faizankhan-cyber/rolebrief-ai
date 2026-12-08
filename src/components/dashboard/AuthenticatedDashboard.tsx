"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { SUPPORTED_ROLES, getRoleAccent } from "@/lib/roles";
import { SAMPLE_BRIEFINGS } from "@/lib/sample-briefings";
import { createClient } from "@/lib/supabase/client";

type AuthenticatedDashboardProps = {
  userId: string;
  userEmail: string;
  initialRole: string | null;
};

export function AuthenticatedDashboard({
  userId,
  userEmail,
  initialRole,
}: AuthenticatedDashboardProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const roleParam = searchParams.get("role");
  const didAutoApply = useRef(false);

  const [selectedRole, setSelectedRole] = useState<string | null>(initialRole);
  const [isSwitchingRole, setIsSwitchingRole] = useState<boolean>(
    initialRole === null
  );
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const activeRole = SUPPORTED_ROLES.find((r) => r.id === selectedRole) ?? null;
  const activeAccent = getRoleAccent(activeRole?.id);
  const briefings = activeRole ? SAMPLE_BRIEFINGS[activeRole.id] ?? [] : [];

  useEffect(() => {
    if (didAutoApply.current || initialRole !== null) return;
    if (!roleParam || !SUPPORTED_ROLES.some((r) => r.id === roleParam)) return;
    didAutoApply.current = true;
    void handleSelectRole(roleParam);
    // Auto-save preselected guest role once on initial load when profile has no role yet.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialRole, roleParam]);

  async function handleSelectRole(roleId: string) {
    if (isSaving) return;
    if (roleId === selectedRole) {
      setIsSwitchingRole(false);
      return;
    }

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
      setIsSwitchingRole(false);
      router.refresh();
    } catch {
      setSelectedRole(previousRole);
      setErrorMessage("Failed to save your role. Please try again.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="relative z-10 mx-auto w-full max-w-5xl space-y-8">
      {/* Personal Workspace Header */}
      <div className="flex flex-col gap-4 border-b border-zinc-800/80 pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
              Personal Workspace
            </span>
            {activeRole ? (
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${activeAccent.badge}`}
              >
                <span
                  aria-hidden="true"
                  className={`h-1.5 w-1.5 rounded-full ${activeAccent.dot}`}
                />
                Active Role: {activeRole.label}
              </span>
            ) : (
              <span className="inline-flex items-center rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-medium text-amber-300">
                Select a role to begin
              </span>
            )}
            {saveStatus && !isSaving && (
              <span
                role="status"
                className="inline-flex items-center rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300"
              >
                {saveStatus}
              </span>
            )}
          </div>
          <h1 className="mt-3 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            Your RoleBrief Feed
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Signed in as <span className="text-zinc-200">{userEmail}</span>
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsSwitchingRole((prev) => !prev)}
          aria-expanded={isSwitchingRole}
          className="inline-flex items-center justify-center self-start rounded-xl border border-zinc-800 bg-zinc-900/80 px-4 py-2 text-xs font-medium text-zinc-200 transition-colors hover:border-zinc-700 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950 sm:self-auto"
        >
          {isSwitchingRole
            ? "Hide Role Switcher"
            : activeRole
              ? "Change Role"
              : "Choose Role"}
        </button>
      </div>

      {/* Collapsible Switch Role Section */}
      {isSwitchingRole && (
        <section
          aria-labelledby="switch-role-heading"
          className="rounded-2xl border border-zinc-800/80 bg-zinc-900/40 p-5 backdrop-blur-sm sm:p-6"
        >
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2
                id="switch-role-heading"
                className="text-sm font-semibold text-white"
              >
                {activeRole ? "Switch Role" : "Pick Your Primary Role"}
              </h2>
              <p className="mt-0.5 text-xs text-zinc-400">
                Your selected role is saved to your profile and filters your
                daily briefing.
              </p>
            </div>

            {isSaving && (
              <span className="inline-flex items-center rounded-full border border-zinc-800 bg-zinc-950 px-3 py-1 text-xs text-zinc-300">
                Saving...
              </span>
            )}
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-300"
            >
              {errorMessage}
            </div>
          )}

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {SUPPORTED_ROLES.map((role) => {
              const isSelected = selectedRole === role.id;
              const accent = getRoleAccent(role.id);

              return (
                <button
                  key={role.id}
                  type="button"
                  aria-pressed={isSelected}
                  disabled={isSaving}
                  onClick={() => handleSelectRole(role.id)}
                  className={`flex flex-col justify-between rounded-xl border p-4 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950 disabled:cursor-not-allowed disabled:opacity-70 ${
                    isSelected
                      ? accent.cardActive
                      : `border-zinc-800/80 bg-zinc-950/50 hover:bg-zinc-900/70 ${accent.cardHover}`
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          aria-hidden="true"
                          className={`h-2 w-2 rounded-full ${accent.dot}`}
                        />
                        <h3 className="text-sm font-semibold text-white">
                          {role.label}
                        </h3>
                      </div>
                      {isSelected && (
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${accent.badge}`}
                        >
                          Active
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                      {role.description}
                    </p>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {role.focusAreas.map((area) => (
                      <span
                        key={area}
                        className="rounded-full border border-zinc-800 bg-zinc-950/80 px-2 py-0.5 text-[10px] font-medium text-zinc-300"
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
      )}

      {/* Personalized Briefing Feed */}
      <section aria-labelledby="briefing-feed-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2
              id="briefing-feed-heading"
              className="text-sm font-semibold text-white"
            >
              Daily Briefing Feed
            </h2>
            {activeRole && (
              <p className="mt-1 text-xs text-zinc-400">
                Focus areas:{" "}
                <span className="text-zinc-300">
                  {activeRole.focusAreas.join(" · ")}
                </span>
              </p>
            )}
          </div>

          {activeRole && (
            <span className="rounded-full border border-zinc-800 bg-zinc-900/80 px-3 py-1 text-[11px] font-medium text-zinc-300">
              Preview Feed · Live daily pipeline coming soon
            </span>
          )}
        </div>

        {activeRole ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {briefings.map((card, index) => (
              <article
                key={card.title}
                className="flex flex-col justify-between rounded-2xl border border-zinc-800/80 bg-zinc-900/40 p-5 backdrop-blur-sm"
              >
                <div>
                  <span
                    className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${activeAccent.badge}`}
                  >
                    {activeRole.focusAreas[index] ?? activeRole.label}
                  </span>

                  <h3 className="mt-4 text-sm font-semibold leading-snug text-white">
                    {card.title}
                  </h3>

                  <div className="mt-4 space-y-3 text-xs leading-relaxed">
                    <div>
                      <p className="font-semibold uppercase tracking-wider text-zinc-200">
                        What changed
                      </p>
                      <p className="mt-1 text-zinc-300">{card.whatChanged}</p>
                    </div>
                    <div>
                      <p className="font-semibold uppercase tracking-wider text-indigo-300">
                        Why it matters
                      </p>
                      <p className="mt-1 text-zinc-400">{card.whyItMatters}</p>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/40 p-6 backdrop-blur-sm sm:p-8">
            <p className="text-sm font-medium text-zinc-200">
              Choose a role above to configure your daily briefing feed.
            </p>
            <p className="mt-1.5 text-xs text-zinc-400">
              Once you pick a role, your tailored AI updates will appear right
              here.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { SUPPORTED_ROLES, getRoleAccent } from "@/lib/roles";
import { SAMPLE_BRIEFINGS } from "@/lib/sample-briefings";

const DEFAULT_ROLE_ID = SUPPORTED_ROLES[2]?.id ?? SUPPORTED_ROLES[0].id;
const STORAGE_KEY = "rolebrief_preview_role";

function isValidRoleId(id: string | null): id is string {
  return Boolean(id && SUPPORTED_ROLES.some((role) => role.id === id));
}

export function GuestDashboard() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const roleParam = searchParams.get("role");

  const [selectedRoleId, setSelectedRoleId] = useState<string>(() => {
    if (isValidRoleId(roleParam)) return roleParam;
    if (typeof window !== "undefined") {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (isValidRoleId(stored)) return stored;
    }
    return DEFAULT_ROLE_ID;
  });

  const activeRoleId = isValidRoleId(roleParam) ? roleParam : selectedRoleId;

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, activeRoleId);
  }, [activeRoleId]);

  function handleSelectRole(roleId: string) {
    setSelectedRoleId(roleId);
    window.localStorage.setItem(STORAGE_KEY, roleId);
    router.replace(`/dashboard?role=${roleId}`, { scroll: false });
  }

  const activeRole =
    SUPPORTED_ROLES.find((role) => role.id === activeRoleId) ??
    SUPPORTED_ROLES[0];
  const activeAccent = getRoleAccent(activeRole.id);
  const sampleCards = SAMPLE_BRIEFINGS[activeRole.id] ?? [];
  const loginHref = `/login?role=${encodeURIComponent(activeRole.id)}`;

  return (
    <div className="relative z-10 mx-auto w-full max-w-5xl space-y-10">
      {/* Guest Welcome Header */}
      <div className="flex flex-col gap-5 rounded-2xl border border-zinc-800/80 bg-zinc-900/40 p-6 backdrop-blur-sm sm:flex-row sm:items-center sm:justify-between sm:p-8">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-300">
            Preview Mode
          </span>
          <h1 className="mt-3 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            Explore RoleBrief
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-zinc-400">
            You&apos;re viewing an interactive preview of RoleBrief. Pick a role
            below to see how daily AI releases and tooling shifts are filtered
            for your workflow.
          </p>
        </div>

        <Link
          href={loginHref}
          className="inline-flex shrink-0 items-center justify-center rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950"
        >
          Sign In / Create Account
        </Link>
      </div>

      {/* Interactive Role Filter Preview */}
      <section aria-labelledby="guest-role-filter-heading" className="space-y-5">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2
              id="guest-role-filter-heading"
              className="text-sm font-semibold text-white"
            >
              Preview by Role
            </h2>
            <p className="mt-1 text-xs text-zinc-400">
              Click any role to preview sample daily briefings.
            </p>
          </div>
          <span className="text-xs text-zinc-400">
            Showing sample updates for{" "}
            <span className="font-medium text-zinc-200">{activeRole.label}</span>
          </span>
        </div>

        <div
          role="group"
          aria-label="Preview role filter"
          className="flex flex-wrap gap-2"
        >
          {SUPPORTED_ROLES.map((role) => {
            const isSelected = role.id === activeRole.id;
            const accent = getRoleAccent(role.id);

            return (
              <button
                key={role.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => handleSelectRole(role.id)}
                className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950 ${
                  isSelected
                    ? accent.tabActive
                    : "border-zinc-800 bg-zinc-900/60 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`h-1.5 w-1.5 rounded-full ${accent.dot}`}
                />
                {role.label}
              </button>
            );
          })}
        </div>

        {/* 3 Sample AI Briefing Cards */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {sampleCards.map((card, index) => (
            <article
              key={card.title}
              className="flex flex-col justify-between rounded-2xl border border-zinc-800/80 bg-zinc-900/40 p-5 backdrop-blur-sm"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${activeAccent.badge}`}
                  >
                    {activeRole.focusAreas[index] ?? activeRole.label}
                  </span>
                  <span className="text-[11px] font-medium text-zinc-400">
                    Sample Preview
                  </span>
                </div>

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
      </section>

      {/* Bottom CTA Card */}
      <section aria-labelledby="guest-cta-heading">
        <div className="flex flex-col gap-4 rounded-2xl border border-indigo-500/25 bg-indigo-500/5 p-6 backdrop-blur-sm sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div>
            <h2
              id="guest-cta-heading"
              className="text-base font-semibold text-white"
            >
              Save {activeRole.label} and unlock daily automated briefings
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-zinc-400">
              Sign in with GitHub or email to store your role preference and get
              personalized AI updates in your workspace.
            </p>
          </div>

          <Link
            href={loginHref}
            className="inline-flex shrink-0 items-center justify-center rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950"
          >
            Get Started
          </Link>
        </div>
      </section>
    </div>
  );
}

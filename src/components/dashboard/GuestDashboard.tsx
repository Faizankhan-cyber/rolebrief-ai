"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { SUPPORTED_ROLES, getRoleAccent } from "@/lib/roles";
import { SAMPLE_BRIEFINGS } from "@/lib/sample-briefings";
import {
  ARCHITECTURE_TYPE_LABELS,
  PRICING_TIER_LABELS,
  TOOL_STREAM_LABELS,
} from "@/lib/tool-meta";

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
  const [hideWrappers, setHideWrappers] = useState(false);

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
  const allSampleCards = SAMPLE_BRIEFINGS[activeRole.id] ?? [];
  const sampleCards = hideWrappers
    ? allSampleCards.filter((card) => card.architectureType !== "api_wrapper")
    : allSampleCards;
  const loginHref = `/login?role=${encodeURIComponent(activeRole.id)}`;

  return (
    <div className="relative z-10 mx-auto w-full max-w-5xl space-y-10">
      {/* Guest Welcome Header */}
      <div className="flex flex-col gap-5 rounded-2xl border border-zinc-800/80 bg-zinc-900/45 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-300">
            Interactive Preview
          </span>
          <h1 className="mt-3 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            Explore RoleBrief v2
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-zinc-400">
            Preview daily AI tool launches filtered by role, pricing tier, and
            architecture trust signals. Sign in to unlock live feeds, community
            upvotes, verified benchmark previews, and saved tools.
          </p>
        </div>

        <Link
          href={loginHref}
          className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950"
        >
          Sign In with GitHub
        </Link>
      </div>

      {/* Interactive Role Filter Preview */}
      <section aria-labelledby="guest-role-filter-heading" className="space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2
              id="guest-role-filter-heading"
              className="text-sm font-semibold text-white"
            >
              Preview Tool Launches by Role
            </h2>
            <p className="mt-1 text-xs text-zinc-400">
              Switch roles or hide API wrappers to see how RoleBrief filters the
              signal.
            </p>
          </div>
          <button
            type="button"
            aria-pressed={hideWrappers}
            onClick={() => setHideWrappers((prev) => !prev)}
            className={`inline-flex min-h-9 items-center self-start rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950 sm:self-auto ${
              hideWrappers
                ? "border-amber-500/45 bg-amber-500/15 text-amber-200"
                : "border-zinc-800 bg-zinc-900/70 text-zinc-300 hover:border-zinc-700 hover:text-white"
            }`}
          >
            {hideWrappers ? "Hiding API Wrappers" : "Hide API Wrappers"}
          </button>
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
                className={`inline-flex min-h-9 items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950 ${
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

        {/* Sample v2 AI Tool Launch Cards */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {sampleCards.map((card) => (
            <article
              key={card.title}
              className="flex flex-col justify-between rounded-2xl border border-zinc-800/80 bg-zinc-900/45 p-5 transition-colors hover:border-zinc-700/80"
            >
              <div className="space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <span className="rounded-full border border-zinc-800 bg-zinc-950/80 px-2.5 py-0.5 text-[11px] font-medium text-zinc-300">
                    {card.sourceName}
                  </span>
                  <span className="rounded-full border border-indigo-500/25 bg-indigo-500/10 px-2 py-0.5 text-[10px] font-medium text-indigo-200">
                    {TOOL_STREAM_LABELS[card.stream]}
                  </span>
                </div>

                <div>
                  <h3 className="text-sm font-semibold leading-snug text-white">
                    {card.title}
                  </h3>
                  <p className="mt-1 text-xs font-medium leading-relaxed text-zinc-200">
                    {card.tagline}
                  </p>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  <span className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-200">
                    {PRICING_TIER_LABELS[card.pricingTier]}
                  </span>
                  <span className="rounded-md border border-zinc-700/80 bg-zinc-950/80 px-2 py-0.5 text-[11px] font-medium text-zinc-200">
                    {ARCHITECTURE_TYPE_LABELS[card.architectureType]}
                  </span>
                  {card.supportsByok && (
                    <span className="rounded-md border border-cyan-500/35 bg-cyan-500/10 px-2 py-0.5 text-[11px] font-medium text-cyan-200">
                      BYOK
                    </span>
                  )}
                  {card.supportsLocal && (
                    <span className="rounded-md border border-emerald-500/35 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-200">
                      Local
                    </span>
                  )}
                </div>

                <div className="space-y-2.5 text-xs leading-relaxed">
                  <p className="text-zinc-300">{card.whatChanged}</p>
                  <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/50 p-3">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-indigo-300">
                      Why it matters
                    </p>
                    <p className="mt-1 text-zinc-300">{card.whyItMatters}</p>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Bottom CTA Card */}
      <section aria-labelledby="guest-cta-heading">
        <div className="flex flex-col gap-4 rounded-2xl border border-indigo-500/25 bg-indigo-500/5 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div>
            <h2
              id="guest-cta-heading"
              className="text-base font-semibold text-white"
            >
              Save {activeRole.label} and track daily AI tool launches
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-zinc-400">
              Sign in with GitHub to persist your role, upvote standout tools,
              inspect benchmark outputs, and bookmark launches for later.
            </p>
          </div>

          <Link
            href={loginHref}
            className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950"
          >
            Get Started
          </Link>
        </div>
      </section>
    </div>
  );
}

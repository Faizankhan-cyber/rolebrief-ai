"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { BenchmarkPreview } from "@/components/BenchmarkPreview";
import { SUPPORTED_ROLES, getRoleAccent } from "@/lib/roles";
import { SAMPLE_BRIEFINGS } from "@/lib/sample-briefings";
import {
  ARCHITECTURE_TYPE_LABELS,
  PRICING_TIER_LABELS,
  TOOL_STREAMS,
  TOOL_STREAM_LABELS,
  parseStreamFilter,
  type ToolStream,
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
  const streamParam = parseStreamFilter(searchParams.get("stream"));

  const [selectedRoleId, setSelectedRoleId] = useState<string>(() => {
    if (isValidRoleId(roleParam)) return roleParam;
    if (typeof window !== "undefined") {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (isValidRoleId(stored)) return stored;
    }
    return DEFAULT_ROLE_ID;
  });
  const [selectedStream, setSelectedStream] = useState<ToolStream | "all">(
    streamParam
  );
  const [query, setQuery] = useState("");
  const [hideWrappers, setHideWrappers] = useState(false);
  const [byokOnly, setByokOnly] = useState(false);
  const [localOnly, setLocalOnly] = useState(false);

  const activeRoleId = isValidRoleId(roleParam) ? roleParam : selectedRoleId;

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, activeRoleId);
  }, [activeRoleId]);

  function handleSelectRole(roleId: string) {
    setSelectedRoleId(roleId);
    window.localStorage.setItem(STORAGE_KEY, roleId);
    const params = new URLSearchParams();
    params.set("role", roleId);
    if (selectedStream !== "all") {
      params.set("stream", selectedStream);
    }
    router.replace(`/dashboard?${params.toString()}`, { scroll: false });
  }

  function handleResetPreviewFilters() {
    setSelectedStream("all");
    setQuery("");
    setHideWrappers(false);
    setByokOnly(false);
    setLocalOnly(false);
  }

  const activeRole =
    SUPPORTED_ROLES.find((role) => role.id === activeRoleId) ??
    SUPPORTED_ROLES[0];
  const allSampleCards = SAMPLE_BRIEFINGS[activeRole.id] ?? [];
  const normalizedQuery = query.trim().toLowerCase();

  const sampleCards = allSampleCards.filter((card) => {
    if (selectedStream !== "all" && card.stream !== selectedStream) {
      return false;
    }
    if (hideWrappers && card.architectureType === "api_wrapper") {
      return false;
    }
    if (byokOnly && !card.supportsByok) {
      return false;
    }
    if (localOnly && !card.supportsLocal) {
      return false;
    }
    if (normalizedQuery) {
      const haystack = [
        card.title,
        card.tagline,
        card.whatChanged,
        card.whyItMatters,
        card.sourceName,
        card.underlyingModel ?? "",
      ];
      if (!haystack.some((f) => f.toLowerCase().includes(normalizedQuery))) {
        return false;
      }
    }
    return true;
  });

  const hasPreviewFilters = Boolean(
    selectedStream !== "all" ||
      normalizedQuery ||
      hideWrappers ||
      byokOnly ||
      localOnly
  );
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
            Preview daily AI tool launches filtered by role, stream, pricing
            tier, and architecture trust signals. Sign in to unlock live feeds,
            community upvotes, side-by-side comparison, and Saved Stack exports.
          </p>
        </div>

        <Link
          href={loginHref}
          className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950"
        >
          Sign In with GitHub
        </Link>
      </div>

      {/* Interactive Role & Stream Filter Preview */}
      <section aria-labelledby="guest-role-filter-heading" className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2
              id="guest-role-filter-heading"
              className="text-sm font-semibold text-white"
            >
              Preview Tool Launches by Role &amp; Stream
            </h2>
            <p className="mt-1 text-xs text-zinc-400">
              Switch roles, filter streams, or toggle BYOK, Local, and
              Anti-Wrapper signals.
            </p>
          </div>
          <span className="text-xs text-zinc-400 tabular-nums">
            Showing {sampleCards.length} of {allSampleCards.length} sample tools
          </span>
        </div>

        {/* Stream selector */}
        <div
          role="group"
          aria-label="Preview stream filter"
          className="flex flex-wrap items-center gap-1.5 rounded-xl border border-zinc-800/80 bg-zinc-900/50 p-1.5"
        >
          <button
            type="button"
            aria-pressed={selectedStream === "all"}
            onClick={() => setSelectedStream("all")}
            className={`inline-flex min-h-9 items-center rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
              selectedStream === "all"
                ? "bg-zinc-800 text-white shadow-sm"
                : "text-zinc-400 hover:bg-zinc-800/50 hover:text-zinc-200"
            }`}
          >
            All Streams
          </button>
          {TOOL_STREAMS.map((stream) => (
            <button
              key={stream}
              type="button"
              aria-pressed={selectedStream === stream}
              onClick={() => setSelectedStream(stream)}
              className={`inline-flex min-h-9 items-center rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                selectedStream === stream
                  ? "bg-indigo-600/90 text-white shadow-sm"
                  : "text-zinc-400 hover:bg-zinc-800/50 hover:text-zinc-200"
              }`}
            >
              {TOOL_STREAM_LABELS[stream]}
            </button>
          ))}
        </div>

        {/* Role pills */}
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

        {/* Instant Search + Trust Toggles */}
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative min-w-0 flex-1 sm:max-w-sm">
            <label htmlFor="guest-preview-search" className="sr-only">
              Search preview tools
            </label>
            <input
              id="guest-preview-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Filter sample tools or models..."
              className="min-h-9 w-full rounded-xl border border-zinc-800 bg-zinc-900/90 px-3 py-1.5 text-xs text-zinc-100 placeholder:text-zinc-500 transition-colors hover:border-zinc-700 focus-visible:border-indigo-500/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              aria-pressed={hideWrappers}
              onClick={() => setHideWrappers((prev) => !prev)}
              className={`inline-flex min-h-9 items-center rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                hideWrappers
                  ? "border-amber-500/45 bg-amber-500/15 text-amber-200"
                  : "border-zinc-800 bg-zinc-900/70 text-zinc-300 hover:border-zinc-700 hover:text-white"
              }`}
            >
              Hide API Wrappers
            </button>

            <button
              type="button"
              aria-pressed={byokOnly}
              onClick={() => setByokOnly((prev) => !prev)}
              className={`inline-flex min-h-9 items-center rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                byokOnly
                  ? "border-cyan-500/45 bg-cyan-500/15 text-cyan-200"
                  : "border-zinc-800 bg-zinc-900/70 text-zinc-300 hover:border-zinc-700 hover:text-white"
              }`}
            >
              BYOK
            </button>

            <button
              type="button"
              aria-pressed={localOnly}
              onClick={() => setLocalOnly((prev) => !prev)}
              className={`inline-flex min-h-9 items-center rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                localOnly
                  ? "border-emerald-500/45 bg-emerald-500/15 text-emerald-200"
                  : "border-zinc-800 bg-zinc-900/70 text-zinc-300 hover:border-zinc-700 hover:text-white"
              }`}
            >
              Runs Locally
            </button>

            {hasPreviewFilters && (
              <button
                type="button"
                onClick={handleResetPreviewFilters}
                className="inline-flex min-h-9 items-center rounded-lg border border-zinc-800 bg-zinc-950/80 px-3 py-1.5 text-xs font-medium text-zinc-300 hover:border-zinc-700 hover:text-white"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Sample v2 AI Tool Launch Cards */}
        {sampleCards.length === 0 ? (
          <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/40 p-6 text-center">
            <p className="text-sm font-medium text-white">
              No sample tools match those preview filters
            </p>
            <p className="mt-1 text-xs text-zinc-400">
              Try resetting your preview filters or switching roles above.
            </p>
            <button
              type="button"
              onClick={handleResetPreviewFilters}
              className="mt-4 inline-flex min-h-9 items-center rounded-xl bg-indigo-600 px-4 py-1.5 text-xs font-medium text-white hover:bg-indigo-500"
            >
              Reset preview filters
            </button>
          </div>
        ) : (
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
                      {card.underlyingModel ? ` · ${card.underlyingModel}` : ""}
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

                  {card.benchmarkPrompt && card.benchmarkOutput && (
                    <BenchmarkPreview
                      prompt={card.benchmarkPrompt}
                      output={card.benchmarkOutput}
                    />
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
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
              compare launches side-by-side, and export your saved stack.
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

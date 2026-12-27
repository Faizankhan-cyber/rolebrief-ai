import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { BenchmarkPreview } from "@/components/BenchmarkPreview";
import { BookmarkButton } from "@/components/BookmarkButton";
import { CopyTextButton } from "@/components/CopyTextButton";
import { ShareToolButton } from "@/components/ShareToolButton";
import { ToolTrustBadges } from "@/components/ToolTrustBadges";
import { UpvoteButton } from "@/components/UpvoteButton";
import { getUserBookmarkIds } from "@/lib/bookmarks";
import { SUPPORTED_ROLES, getRoleAccent } from "@/lib/roles";
import { createClient } from "@/lib/supabase/server";
import {
  ARCHITECTURE_TYPE_LABELS,
  HEALTH_STATUS_LABELS,
  LAUNCH_TYPE_LABELS,
  PRICING_TIER_LABELS,
  TOOL_CATEGORY_LABELS,
  TOOL_STREAM_LABELS,
} from "@/lib/tool-meta";
import {
  getBriefingById,
  getPrimaryToolUrl,
  getRelatedBriefings,
} from "@/lib/updates";
import { getUpvoteSummary } from "@/lib/upvotes";

export const metadata: Metadata = {
  title: "Tool Details",
  description:
    "Detailed trust profile, benchmark verification, and role impact breakdown on RoleBrief.",
};

type ToolPageParams = Promise<{ id: string }>;

const ROLE_LABELS = new Map(
  SUPPORTED_ROLES.map((role) => [role.id, role.label])
);

const UTC_DATE_FORMATTER = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

function formatUtcDate(isoString: string | null): string | null {
  if (!isoString) return null;
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) return null;
  return UTC_DATE_FORMATTER.format(parsed);
}

function ToolDetailSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading tool details"
      className="relative z-10 mx-auto w-full max-w-4xl animate-pulse space-y-6"
    >
      <div className="h-4 w-48 rounded bg-zinc-800/70" />
      <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/45 p-6 sm:p-8 space-y-5">
        <div className="flex gap-2">
          <div className="h-5 w-24 rounded-full bg-zinc-800/80" />
          <div className="h-5 w-32 rounded-full bg-zinc-800/60" />
        </div>
        <div className="h-8 w-2/3 rounded-lg bg-zinc-800/80" />
        <div className="h-4 w-5/6 rounded bg-zinc-800/60" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="h-16 rounded-xl border border-zinc-800/70 bg-zinc-950/60"
            />
          ))}
        </div>
      </div>
    </div>
  );
}

async function ToolDetailContent({ params }: { params: ToolPageParams }) {
  await connection();
  const { id } = await params;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <div className="relative z-10 mx-auto w-full max-w-2xl rounded-2xl border border-zinc-800/80 bg-zinc-900/45 p-6 text-center sm:p-8">
        <span className="inline-flex items-center rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-300">
          RoleBrief Tool Radar
        </span>
        <h1 className="mt-4 text-2xl font-semibold tracking-tight text-white">
          Sign in to inspect full tool details
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-zinc-400">
          Verified tool profiles, benchmark previews, community upvotes, and
          saved stacks are available to signed-in members.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/login"
            className="inline-flex min-h-11 items-center justify-center rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950"
          >
            Sign In with GitHub
          </Link>
          <Link
            href="/dashboard"
            className="inline-flex min-h-11 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900/80 px-5 py-2.5 text-sm font-medium text-zinc-200 transition-colors hover:border-zinc-700 hover:text-white"
          >
            Explore Preview
          </Link>
        </div>
      </div>
    );
  }

  const [{ update, error }, bookmarkIds, upvoteSummary] = await Promise.all([
    getBriefingById(id),
    getUserBookmarkIds(user.id),
    getUpvoteSummary(user.id, [id]),
  ]);

  if (error) {
    return (
      <div className="relative z-10 mx-auto w-full max-w-4xl space-y-4">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 transition-colors hover:text-zinc-200"
        >
          <span aria-hidden="true">←</span>
          <span>Back to Tool Radar</span>
        </Link>
        <div
          role="alert"
          className="rounded-2xl border border-red-500/30 bg-red-500/10 px-5 py-4 text-sm text-red-300"
        >
          {error}
        </div>
      </div>
    );
  }

  if (!update) {
    notFound();
  }

  const relatedTools = await getRelatedBriefings(update, 3);
  const primaryUrl = getPrimaryToolUrl(update);
  const publishedDate = formatUtcDate(update.published_at);
  const checkedDate = formatUtcDate(update.last_checked_at);
  const hasDistinctSourceUrl =
    Boolean(update.tool_url) && update.tool_url !== update.source_url;
  const hasBenchmark = Boolean(
    update.benchmark_prompt && update.benchmark_output
  );

  const technicalSpecs = [
    {
      label: "Pricing Tier",
      value: PRICING_TIER_LABELS[update.pricing_tier],
    },
    {
      label: "Architecture",
      value: ARCHITECTURE_TYPE_LABELS[update.architecture_type],
    },
    {
      label: "Underlying Model",
      value: update.underlying_model ?? "Not disclosed",
    },
    {
      label: "Category & Launch",
      value: `${TOOL_CATEGORY_LABELS[update.tool_category]} · ${LAUNCH_TYPE_LABELS[update.launch_type]}`,
    },
    {
      label: "Deployment & Keys",
      value:
        [
          update.supports_local ? "Runs Locally" : null,
          update.supports_byok ? "BYOK Supported" : null,
        ]
          .filter(Boolean)
          .join(" · ") || "Hosted / Managed",
    },
    {
      label: "Health Status",
      value: checkedDate
        ? `${HEALTH_STATUS_LABELS[update.health_status]} (checked ${checkedDate})`
        : HEALTH_STATUS_LABELS[update.health_status],
    },
  ];

  return (
    <div className="relative z-10 mx-auto w-full max-w-4xl space-y-8">
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-2 text-xs text-zinc-400"
      >
        <Link
          href="/dashboard"
          className="rounded transition-colors hover:text-zinc-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
        >
          Tool Radar
        </Link>
        <span aria-hidden="true" className="text-zinc-600">
          /
        </span>
        <Link
          href={`/dashboard?stream=${update.stream}`}
          className="rounded transition-colors hover:text-zinc-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
        >
          {TOOL_STREAM_LABELS[update.stream]}
        </Link>
        <span aria-hidden="true" className="text-zinc-600">
          /
        </span>
        <span className="truncate text-zinc-200">{update.title}</span>
      </nav>

      {/* Main Tool Profile Card */}
      <article className="space-y-6 rounded-2xl border border-zinc-800/80 bg-zinc-900/45 p-6 sm:p-8">
        <div className="space-y-4 border-b border-zinc-800/80 pb-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              {update.source_name && (
                <span className="inline-flex items-center rounded-full border border-zinc-800 bg-zinc-950/80 px-3 py-0.5 text-xs font-medium text-zinc-300">
                  {update.source_name}
                </span>
              )}
              <span className="inline-flex items-center rounded-full border border-indigo-500/25 bg-indigo-500/10 px-3 py-0.5 text-xs font-medium text-indigo-200">
                {TOOL_STREAM_LABELS[update.stream]}
              </span>
            </div>
            {publishedDate && (
              <time
                dateTime={update.published_at}
                className="text-xs text-zinc-400"
              >
                Launched {publishedDate}
              </time>
            )}
          </div>

          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
              {update.title}
            </h1>
            {update.tagline && (
              <p className="mt-2 text-sm font-medium leading-relaxed text-zinc-200 sm:text-base">
                {update.tagline}
              </p>
            )}
          </div>

          <ToolTrustBadges
            pricingTier={update.pricing_tier}
            toolCategory={update.tool_category}
            launchType={update.launch_type}
            architectureType={update.architecture_type}
            underlyingModel={update.underlying_model}
            supportsByok={update.supports_byok}
            supportsLocal={update.supports_local}
            healthStatus={update.health_status}
            interactive
          />

          {/* Primary Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <a
                href={primaryUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950"
              >
                <span>Try Tool</span>
                <svg
                  aria-hidden="true"
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.8}
                  className="h-3.5 w-3.5 shrink-0"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M6.5 13.5 13.5 6.5m0 0H8m5.5 0V12"
                  />
                </svg>
              </a>

              {hasDistinctSourceUrl && (
                <a
                  href={update.source_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-10 items-center rounded-xl border border-zinc-800 bg-zinc-950/70 px-3.5 py-2 text-xs font-medium text-zinc-200 transition-colors hover:border-zinc-700 hover:text-white"
                >
                  Launch Discussion
                </a>
              )}

              {update.repo_url && update.repo_url !== primaryUrl && (
                <a
                  href={update.repo_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-10 items-center rounded-xl border border-zinc-800 bg-zinc-950/70 px-3.5 py-2 text-xs font-medium text-zinc-200 transition-colors hover:border-zinc-700 hover:text-white"
                >
                  Source Repo
                </a>
              )}
            </div>

            <div className="flex items-center gap-2">
              <ShareToolButton toolId={update.id} toolTitle={update.title} />
              <UpvoteButton
                updateId={update.id}
                initialUpvoted={upvoteSummary.userUpvotedIds.has(update.id)}
                initialCount={upvoteSummary.counts[update.id] ?? 0}
              />
              <BookmarkButton
                updateId={update.id}
                initialBookmarked={bookmarkIds.has(update.id)}
              />
            </div>
          </div>
        </div>

        {/* Technical Trust Spec Grid */}
        <section aria-labelledby="tech-specs-heading" className="space-y-3">
          <h2
            id="tech-specs-heading"
            className="text-xs font-semibold uppercase tracking-wider text-zinc-400"
          >
            Technical &amp; Trust Profile
          </h2>
          <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {technicalSpecs.map((spec) => (
              <div
                key={spec.label}
                className="rounded-xl border border-zinc-800/80 bg-zinc-950/60 p-3.5"
              >
                <dt className="text-[11px] font-medium text-zinc-400">
                  {spec.label}
                </dt>
                <dd className="mt-1 text-xs font-semibold text-zinc-100">
                  {spec.value}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        {/* Relevant Roles */}
        {update.roles.length > 0 && (
          <section aria-labelledby="roles-heading" className="space-y-2.5">
            <h2
              id="roles-heading"
              className="text-xs font-semibold uppercase tracking-wider text-zinc-400"
            >
              Best Fit Roles
            </h2>
            <div className="flex flex-wrap gap-2">
              {update.roles.map((roleSlug) => {
                const accent = getRoleAccent(roleSlug);
                return (
                  <Link
                    key={roleSlug}
                    href={`/dashboard?role=${encodeURIComponent(roleSlug)}`}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-opacity hover:opacity-90 ${accent.badge}`}
                  >
                    <span
                      aria-hidden="true"
                      className={`h-1.5 w-1.5 rounded-full ${accent.dot}`}
                    />
                    {ROLE_LABELS.get(roleSlug) ?? roleSlug}
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {/* Executive Analysis */}
        <section className="space-y-4">
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              What Shipped
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-zinc-200">
              {update.summary}
            </p>
          </div>

          <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/55 p-4">
            <h2 className="text-[11px] font-semibold uppercase tracking-wider text-indigo-300">
              Why It Matters
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-zinc-300">
              {update.why_it_matters}
            </p>
          </div>

          {update.action_item && (
            <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
                  Try It in 2 Minutes
                </h2>
                <CopyTextButton text={update.action_item} />
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-zinc-200">
                {update.action_item}
              </p>
            </div>
          )}

          {hasBenchmark && (
            <BenchmarkPreview
              prompt={update.benchmark_prompt!}
              output={update.benchmark_output!}
            />
          )}
        </section>
      </article>

      {/* Related Tools */}
      {relatedTools.length > 0 && (
        <section aria-labelledby="related-tools-heading" className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2
              id="related-tools-heading"
              className="text-sm font-semibold text-white"
            >
              Related Tools in {TOOL_STREAM_LABELS[update.stream]}
            </h2>
            <Link
              href={`/dashboard?stream=${update.stream}`}
              className="text-xs font-medium text-indigo-300 hover:text-indigo-200"
            >
              View stream →
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {relatedTools.map((tool) => (
              <Link
                key={tool.id}
                href={`/tools/${tool.id}`}
                className="group flex flex-col justify-between rounded-2xl border border-zinc-800/80 bg-zinc-900/45 p-5 transition-colors hover:border-indigo-500/40 hover:bg-zinc-900/75"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-[11px] text-zinc-400">
                    <span className="truncate">{tool.source_name}</span>
                    <span className="shrink-0 text-emerald-300">
                      {PRICING_TIER_LABELS[tool.pricing_tier]}
                    </span>
                  </div>
                  <h3 className="text-sm font-semibold text-white group-hover:text-indigo-200">
                    {tool.title}
                  </h3>
                  {tool.tagline && (
                    <p className="line-clamp-2 text-xs leading-relaxed text-zinc-400">
                      {tool.tagline}
                    </p>
                  )}
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-indigo-300">
                  Inspect tool →
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default function ToolDetailPage({
  params,
}: {
  params: ToolPageParams;
}) {
  return (
    <main className="relative flex flex-1 flex-col overflow-hidden bg-zinc-950 px-4 py-10 text-zinc-50 sm:px-6 sm:py-16">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/4 left-1/2 -z-0 h-[420px] w-[640px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-indigo-500/10 blur-3xl"
      />
      <Suspense fallback={<ToolDetailSkeleton />}>
        <ToolDetailContent params={params} />
      </Suspense>
    </main>
  );
}

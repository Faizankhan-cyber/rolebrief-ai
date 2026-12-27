import Link from "next/link";
import { BenchmarkPreview } from "@/components/BenchmarkPreview";
import { BookmarkButton } from "@/components/BookmarkButton";
import { CopyTextButton } from "@/components/CopyTextButton";
import { ShareToolButton } from "@/components/ShareToolButton";
import { CompareToggleButton } from "@/components/ToolCompareProvider";
import { ToolTrustBadges } from "@/components/ToolTrustBadges";
import { UpvoteButton } from "@/components/UpvoteButton";
import { SUPPORTED_ROLES, getRoleAccent } from "@/lib/roles";
import { TOOL_STREAM_LABELS } from "@/lib/tool-meta";
import { getPrimaryToolUrl, type BriefingUpdate } from "@/lib/updates";

export type BriefingCardProps = {
  update: BriefingUpdate;
  activeRole?: string | null;
  isBookmarked?: boolean;
  upvoteCount?: number;
  isUpvoted?: boolean;
};

const ROLE_LABELS = new Map(
  SUPPORTED_ROLES.map((role) => [role.id, role.label])
);

const UTC_DATE_FORMATTER = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

function formatPublishedDate(isoString: string): string {
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) {
    return "";
  }
  return UTC_DATE_FORMATTER.format(parsed);
}

function resolveRoleLabel(roleSlug: string): string {
  return ROLE_LABELS.get(roleSlug) ?? roleSlug;
}

export function BriefingCard({
  update,
  activeRole = null,
  isBookmarked = false,
  upvoteCount = 0,
  isUpvoted = false,
}: BriefingCardProps) {
  const formattedDate = formatPublishedDate(update.published_at);
  const actionItem = update.action_item?.trim() || null;
  const primaryUrl = getPrimaryToolUrl(update);
  const hasDistinctSourceUrl =
    Boolean(update.tool_url) && update.tool_url !== update.source_url;
  const hasBenchmark = Boolean(
    update.benchmark_prompt && update.benchmark_output
  );

  return (
    <article className="flex min-w-0 flex-col justify-between rounded-2xl border border-zinc-800/80 bg-zinc-900/45 p-5 transition-colors hover:border-zinc-700/90 sm:p-6">
      <div className="min-w-0 space-y-4">
        {/* Header row: source + stream + published date */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
            {update.source_name && (
              <Link
                href={`/dashboard?source=${encodeURIComponent(update.source_name)}`}
                title={`Filter by ${update.source_name}`}
                className="inline-flex max-w-full items-center truncate rounded-full border border-zinc-800 bg-zinc-950/80 px-2.5 py-0.5 text-[11px] font-medium text-zinc-300 transition-colors hover:border-zinc-700 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              >
                {update.source_name}
              </Link>
            )}
            <Link
              href={`/dashboard?stream=${encodeURIComponent(update.stream)}`}
              title={`Filter by ${TOOL_STREAM_LABELS[update.stream]}`}
              className="inline-flex items-center rounded-full border border-indigo-500/25 bg-indigo-500/10 px-2.5 py-0.5 text-[11px] font-medium text-indigo-200 transition-opacity hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              {TOOL_STREAM_LABELS[update.stream]}
            </Link>
          </div>
          {formattedDate && (
            <time
              dateTime={update.published_at}
              className="shrink-0 text-xs text-zinc-400"
            >
              {formattedDate}
            </time>
          )}
        </div>

        {/* Title & Tagline */}
        <div className="space-y-1.5">
          <h3 className="break-words text-base font-semibold leading-snug text-white">
            <a
              href={primaryUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded transition-colors hover:text-indigo-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950"
            >
              {update.title}
            </a>
          </h3>
          {update.tagline && (
            <p className="break-words text-xs font-medium leading-relaxed text-zinc-200">
              {update.tagline}
            </p>
          )}
        </div>

        {/* Trust, Pricing & Architecture Badges */}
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

        {/* Role badges */}
        {update.roles.length > 0 && (
          <div className="flex flex-wrap gap-1.5" aria-label="Relevant roles">
            {update.roles.map((roleSlug) => {
              const isActive = activeRole === roleSlug;
              const accent = getRoleAccent(roleSlug);

              return (
                <Link
                  key={roleSlug}
                  href={`/dashboard?role=${encodeURIComponent(roleSlug)}`}
                  title={`Filter by ${resolveRoleLabel(roleSlug)}`}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-opacity hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                    isActive
                      ? `${accent.badge} ring-1 ring-inset ring-white/10`
                      : "border-zinc-800 bg-zinc-950/60 text-zinc-300 hover:border-zinc-700"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`h-1.5 w-1.5 rounded-full ${accent.dot}`}
                  />
                  {resolveRoleLabel(roleSlug)}
                </Link>
              );
            })}
          </div>
        )}

        {/* Summary */}
        <p className="break-words text-sm leading-relaxed text-zinc-300">
          {update.summary}
        </p>

        {/* Why it matters */}
        <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/50 p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-300">
            Why it matters
          </p>
          <p className="mt-1 break-words text-xs leading-relaxed text-zinc-300">
            {update.why_it_matters}
          </p>
        </div>

        {/* Optional Action item */}
        {actionItem && (
          <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-3.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
                Try it in 2 minutes
              </p>
              <CopyTextButton text={actionItem} />
            </div>
            <p className="mt-1 break-words text-xs leading-relaxed text-zinc-200">
              {actionItem}
            </p>
          </div>
        )}

        {/* Optional Verified Benchmark Preview */}
        {hasBenchmark && (
          <BenchmarkPreview
            prompt={update.benchmark_prompt!}
            output={update.benchmark_output!}
          />
        )}
      </div>

      {/* Footer actions */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-800/60 pt-3.5">
        <div className="flex flex-wrap items-center gap-3">
          <a
            href={primaryUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950"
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

          <Link
            href={`/tools/${update.id}`}
            className="inline-flex min-h-10 items-center rounded text-xs font-medium text-zinc-400 transition-colors hover:text-zinc-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950"
          >
            Details
          </Link>

          {hasDistinctSourceUrl && (
            <a
              href={update.source_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-10 items-center rounded text-xs font-medium text-zinc-400 transition-colors hover:text-zinc-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950"
            >
              Discussion
            </a>
          )}

          {update.repo_url && update.repo_url !== primaryUrl && (
            <a
              href={update.repo_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-10 items-center rounded text-xs font-medium text-zinc-400 transition-colors hover:text-zinc-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950"
            >
              Repo
            </a>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <CompareToggleButton update={update} upvoteCount={upvoteCount} />
          <ShareToolButton
            toolId={update.id}
            toolTitle={update.title}
            compact
          />
          <UpvoteButton
            updateId={update.id}
            initialUpvoted={isUpvoted}
            initialCount={upvoteCount}
          />
          <BookmarkButton
            updateId={update.id}
            initialBookmarked={isBookmarked}
          />
        </div>
      </div>
    </article>
  );
}

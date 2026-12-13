import { BookmarkButton } from "@/components/BookmarkButton";
import { SUPPORTED_ROLES, getRoleAccent } from "@/lib/roles";
import type { BriefingUpdate } from "@/lib/updates";

export type BriefingCardProps = {
  update: BriefingUpdate;
  activeRole?: string | null;
  isBookmarked?: boolean;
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
}: BriefingCardProps) {
  const formattedDate = formatPublishedDate(update.published_at);
  const actionItem = update.action_item?.trim() || null;

  return (
    <article className="flex min-w-0 flex-col justify-between rounded-2xl border border-zinc-800/80 bg-zinc-900/40 p-5 backdrop-blur-sm transition-colors hover:border-zinc-700/80 sm:p-6">
      <div className="min-w-0 space-y-4">
        {/* Header row: source + published date */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex max-w-full items-center truncate rounded-full border border-zinc-800 bg-zinc-950/80 px-2.5 py-0.5 text-[11px] font-medium text-zinc-300">
            {update.source_name}
          </span>
          {formattedDate && (
            <time
              dateTime={update.published_at}
              className="shrink-0 text-xs text-zinc-400"
            >
              {formattedDate}
            </time>
          )}
        </div>

        {/* Title */}
        <h3 className="break-words text-base font-semibold leading-snug text-white">
          <a
            href={update.source_url}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded transition-colors hover:text-indigo-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950"
          >
            {update.title}
          </a>
        </h3>

        {/* Role badges */}
        {update.roles.length > 0 && (
          <div className="flex flex-wrap gap-1.5" aria-label="Relevant roles">
            {update.roles.map((roleSlug) => {
              const isActive = activeRole === roleSlug;
              const accent = getRoleAccent(roleSlug);

              return (
                <span
                  key={roleSlug}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                    isActive
                      ? `${accent.badge} ring-1 ring-inset ring-white/10`
                      : "border-zinc-800 bg-zinc-950/60 text-zinc-300"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`h-1.5 w-1.5 rounded-full ${accent.dot}`}
                  />
                  {resolveRoleLabel(roleSlug)}
                </span>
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
            <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
              Action item
            </p>
            <p className="mt-1 break-words text-xs leading-relaxed text-zinc-200">
              {actionItem}
            </p>
          </div>
        )}
      </div>

      {/* Footer actions */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-800/60 pt-3.5">
        <a
          href={update.source_url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-10 items-center gap-1 rounded text-xs font-medium text-zinc-400 transition-colors hover:text-indigo-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950"
        >
          <span>Read original source</span>
          <span aria-hidden="true">↗</span>
        </a>
        <BookmarkButton updateId={update.id} initialBookmarked={isBookmarked} />
      </div>
    </article>
  );
}

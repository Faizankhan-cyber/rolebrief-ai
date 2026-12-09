const ROLE_PILL_WIDTHS = [
  "w-32",
  "w-20",
  "w-28",
  "w-32",
  "w-28",
  "w-24",
];

const SKELETON_CARDS = [0, 1, 2];

export default function DashboardLoading() {
  return (
    <main className="relative flex flex-1 flex-col overflow-hidden bg-zinc-950 px-6 py-12 text-zinc-50 sm:py-16">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/4 left-1/2 -z-0 h-[420px] w-[640px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-indigo-500/10 blur-3xl"
      />

      <div
        role="status"
        aria-label="Loading briefings"
        className="relative z-10 mx-auto w-full max-w-5xl animate-pulse space-y-8"
      >
        <span className="sr-only">Loading briefings...</span>

        {/* Header + metadata strip skeleton */}
        <div className="flex flex-col gap-4 border-b border-zinc-800/80 pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="h-5 w-28 rounded-full bg-zinc-800/80" />
              <div className="h-5 w-24 rounded-full bg-zinc-800/70" />
            </div>
            <div className="h-8 w-56 rounded-lg bg-zinc-800/80" />
            <div className="h-4 w-48 rounded bg-zinc-800/60" />
          </div>

          <div className="flex items-center gap-2">
            <div className="h-7 w-24 rounded-full bg-zinc-800/70" />
            <div className="h-7 w-36 rounded-full bg-zinc-800/70" />
          </div>
        </div>

        {/* RoleFilterBar pill skeletons */}
        <div className="flex flex-wrap items-center gap-2">
          {ROLE_PILL_WIDTHS.map((widthClass, index) => (
            <div
              key={index}
              className={`h-8 ${widthClass} rounded-full border border-zinc-800/80 bg-zinc-900/60`}
            />
          ))}
        </div>

        {/* BriefingCard grid skeletons */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {SKELETON_CARDS.map((cardIndex) => (
            <div
              key={cardIndex}
              className="flex flex-col justify-between rounded-2xl border border-zinc-800/80 bg-zinc-900/40 p-5 sm:p-6"
            >
              <div className="space-y-4">
                {/* Source & date */}
                <div className="flex items-center justify-between gap-2">
                  <div className="h-5 w-24 rounded-full bg-zinc-800/80" />
                  <div className="h-4 w-20 rounded bg-zinc-800/60" />
                </div>

                {/* Title lines */}
                <div className="space-y-2">
                  <div className="h-5 w-11/12 rounded bg-zinc-800/80" />
                  <div className="h-5 w-3/4 rounded bg-zinc-800/70" />
                </div>

                {/* Role badges */}
                <div className="flex flex-wrap gap-1.5">
                  <div className="h-5 w-28 rounded-full bg-zinc-800/70" />
                  <div className="h-5 w-24 rounded-full bg-zinc-800/60" />
                </div>

                {/* Summary lines */}
                <div className="space-y-2">
                  <div className="h-3.5 w-full rounded bg-zinc-800/60" />
                  <div className="h-3.5 w-5/6 rounded bg-zinc-800/60" />
                </div>

                {/* Why it matters callout */}
                <div className="space-y-2 rounded-xl border border-zinc-800/80 bg-zinc-950/50 p-3.5">
                  <div className="h-3 w-24 rounded bg-zinc-800/80" />
                  <div className="h-3 w-full rounded bg-zinc-800/60" />
                  <div className="h-3 w-4/5 rounded bg-zinc-800/60" />
                </div>
              </div>

              {/* Footer link */}
              <div className="mt-5 border-t border-zinc-800/60 pt-3.5">
                <div className="h-3.5 w-32 rounded bg-zinc-800/60" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}

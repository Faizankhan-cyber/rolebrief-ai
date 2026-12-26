const STREAM_TAB_WIDTHS = ["w-24", "w-36", "w-24", "w-36"];

const ROLE_PILL_WIDTHS = [
  "w-32",
  "w-20",
  "w-28",
  "w-32",
  "w-28",
  "w-24",
];

const SKELETON_CARDS = [0, 1, 2, 3];

export default function DashboardLoading() {
  return (
    <main className="relative flex flex-1 flex-col overflow-hidden bg-zinc-950 px-4 py-10 text-zinc-50 sm:px-6 sm:py-16">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/4 left-1/2 -z-0 h-[420px] w-[640px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-indigo-500/10 blur-3xl"
      />

      <div
        role="status"
        aria-label="Loading AI tool launches"
        className="relative z-10 mx-auto w-full max-w-5xl animate-pulse space-y-8"
      >
        <span className="sr-only">Loading AI tool launches...</span>

        {/* Header + metadata strip skeleton */}
        <div className="flex flex-col gap-4 border-b border-zinc-800/80 pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="h-5 w-28 rounded-full bg-zinc-800/80" />
              <div className="h-5 w-24 rounded-full bg-zinc-800/70" />
            </div>
            <div className="h-8 w-60 rounded-lg bg-zinc-800/80" />
            <div className="h-4 w-48 rounded bg-zinc-800/60" />
          </div>

          <div className="flex items-center gap-2">
            <div className="h-7 w-24 rounded-full bg-zinc-800/70" />
            <div className="h-7 w-36 rounded-full bg-zinc-800/70" />
          </div>
        </div>

        {/* Signal summary strip skeleton */}
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {[0, 1, 2, 3].map((tile) => (
            <div
              key={tile}
              className="h-20 rounded-xl border border-zinc-800/80 bg-zinc-900/45 p-3.5"
            >
              <div className="h-3 w-24 rounded bg-zinc-800/70" />
              <div className="mt-3 h-6 w-12 rounded bg-zinc-800/80" />
            </div>
          ))}
        </div>

        {/* Stream tabs, role pills & filter bar skeletons */}
        <div className="space-y-3.5">
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-zinc-800/80 bg-zinc-900/50 p-1.5">
            {STREAM_TAB_WIDTHS.map((widthClass, index) => (
              <div
                key={index}
                className={`h-8 ${widthClass} rounded-lg bg-zinc-800/70`}
              />
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {ROLE_PILL_WIDTHS.map((widthClass, index) => (
              <div
                key={index}
                className={`h-9 ${widthClass} rounded-full border border-zinc-800/80 bg-zinc-900/60`}
              />
            ))}
          </div>

          <div className="flex flex-col gap-2.5 lg:flex-row">
            <div className="h-10 flex-1 rounded-xl border border-zinc-800 bg-zinc-900/70" />
            <div className="grid grid-cols-3 gap-2 lg:flex">
              <div className="h-10 w-full rounded-xl border border-zinc-800 bg-zinc-900/70 lg:w-36" />
              <div className="h-10 w-full rounded-xl border border-zinc-800 bg-zinc-900/70 lg:w-36" />
              <div className="h-10 w-full rounded-xl border border-zinc-800 bg-zinc-900/70 lg:w-36" />
            </div>
          </div>
        </div>

        {/* Tool Card grid skeletons */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {SKELETON_CARDS.map((cardIndex) => (
            <div
              key={cardIndex}
              className="flex flex-col justify-between rounded-2xl border border-zinc-800/80 bg-zinc-900/40 p-5 sm:p-6"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <div className="h-5 w-24 rounded-full bg-zinc-800/80" />
                    <div className="h-5 w-28 rounded-full bg-zinc-800/60" />
                  </div>
                  <div className="h-4 w-20 rounded bg-zinc-800/60" />
                </div>

                <div className="space-y-2">
                  <div className="h-5 w-3/4 rounded bg-zinc-800/80" />
                  <div className="h-3.5 w-11/12 rounded bg-zinc-800/60" />
                </div>

                <div className="flex flex-wrap gap-1.5">
                  <div className="h-5 w-20 rounded-md bg-zinc-800/70" />
                  <div className="h-5 w-20 rounded-md bg-zinc-800/70" />
                  <div className="h-5 w-24 rounded-md bg-zinc-800/70" />
                  <div className="h-5 w-14 rounded-md bg-zinc-800/60" />
                </div>

                <div className="space-y-2">
                  <div className="h-3.5 w-full rounded bg-zinc-800/60" />
                  <div className="h-3.5 w-5/6 rounded bg-zinc-800/60" />
                </div>

                <div className="space-y-2 rounded-xl border border-zinc-800/80 bg-zinc-950/50 p-3.5">
                  <div className="h-3 w-24 rounded bg-zinc-800/80" />
                  <div className="h-3 w-full rounded bg-zinc-800/60" />
                  <div className="h-3 w-4/5 rounded bg-zinc-800/60" />
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-zinc-800/60 pt-3.5">
                <div className="h-9 w-24 rounded-lg bg-zinc-800/80" />
                <div className="flex items-center gap-2">
                  <div className="h-9 w-16 rounded-lg bg-zinc-800/70" />
                  <div className="h-9 w-16 rounded-lg bg-zinc-800/70" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}

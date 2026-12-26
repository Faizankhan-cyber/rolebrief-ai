import Link from "next/link";
import type { ToolStream } from "@/lib/tool-meta";
import type { FeedStats } from "@/lib/updates";

export type FeedStatsBarProps = {
  stats: FeedStats;
  activeRoleParam: string | null;
  activeStream: ToolStream | "all";
  view?: "feed" | "saved";
};

function buildMetricHref(
  base: {
    roleParam: string | null;
    stream: ToolStream | "all";
    view: "feed" | "saved";
  },
  extraParams: Record<string, string>
): string {
  const params = new URLSearchParams();
  if (base.view === "saved") {
    params.set("view", "saved");
  }
  if (base.roleParam) {
    params.set("role", base.roleParam);
  }
  if (base.stream !== "all") {
    params.set("stream", base.stream);
  }
  for (const [key, value] of Object.entries(extraParams)) {
    params.set(key, value);
  }
  const queryString = params.toString();
  return queryString ? `/dashboard?${queryString}` : "/dashboard";
}

export function FeedStatsBar({
  stats,
  activeRoleParam,
  activeStream,
  view = "feed",
}: FeedStatsBarProps) {
  if (stats.total === 0) {
    return null;
  }

  const base = {
    roleParam: activeRoleParam,
    stream: activeStream,
    view,
  };

  const metrics = [
    {
      label: "Open Source",
      value: stats.openSource,
      href: buildMetricHref(base, { pricing: "open_source" }),
      accentDot: "bg-violet-400",
      hoverBorder: "hover:border-violet-500/40",
    },
    {
      label: "Free & Open Tiers",
      value: stats.freeOrFreeApi,
      href: buildMetricHref(base, { sort: "free_first" }),
      accentDot: "bg-emerald-400",
      hoverBorder: "hover:border-emerald-500/40",
    },
    {
      label: "Runs Locally",
      value: stats.supportsLocal,
      href: buildMetricHref(base, { local: "1" }),
      accentDot: "bg-cyan-400",
      hoverBorder: "hover:border-cyan-500/40",
    },
    {
      label: "Verified Benchmarks",
      value: stats.verifiedBenchmarks,
      href: buildMetricHref(base, { benchmark: "1" }),
      accentDot: "bg-indigo-400",
      hoverBorder: "hover:border-indigo-500/40",
    },
  ];

  return (
    <section aria-label="Feed signal summary">
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {metrics.map((metric) => (
          <Link
            key={metric.label}
            href={metric.href}
            className={`group flex flex-col justify-between rounded-xl border border-zinc-800/80 bg-zinc-900/45 px-3.5 py-3 transition-colors hover:bg-zinc-900/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950 ${metric.hoverBorder}`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-zinc-400 group-hover:text-zinc-200">
                <span
                  aria-hidden="true"
                  className={`h-1.5 w-1.5 shrink-0 rounded-full ${metric.accentDot}`}
                />
                {metric.label}
              </span>
            </div>
            <div className="mt-2 flex items-baseline justify-between gap-2">
              <span className="text-xl font-semibold tracking-tight text-white tabular-nums">
                {metric.value}
              </span>
              <span className="text-[11px] text-zinc-500 tabular-nums">
                of {stats.total}
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

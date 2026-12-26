import Link from "next/link";
import {
  TOOL_STREAMS,
  TOOL_STREAM_LABELS,
  type FeedSortOption,
  type ToolStream,
} from "@/lib/tool-meta";

export type StreamTabsProps = {
  activeStream: ToolStream | "all";
  activeRoleParam: string | null;
  view?: "feed" | "saved";
  counts?: Record<ToolStream | "all", number>;
  activeSort?: FeedSortOption;
};

function buildStreamHref(
  stream: ToolStream | "all",
  roleParam: string | null,
  view: "feed" | "saved",
  activeSort?: FeedSortOption
): string {
  const params = new URLSearchParams();
  if (view === "saved") {
    params.set("view", "saved");
  }
  if (roleParam) {
    params.set("role", roleParam);
  }
  if (stream !== "all") {
    params.set("stream", stream);
  }
  if (activeSort && activeSort !== "newest") {
    params.set("sort", activeSort);
  }
  const queryString = params.toString();
  return queryString ? `/dashboard?${queryString}` : "/dashboard";
}

export function StreamTabs({
  activeStream,
  activeRoleParam,
  view = "feed",
  counts,
  activeSort,
}: StreamTabsProps) {
  return (
    <nav aria-label="Filter tools by stream" className="w-full">
      <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-zinc-800/80 bg-zinc-900/50 p-1.5">
        <Link
          href={buildStreamHref("all", activeRoleParam, view, activeSort)}
          aria-current={activeStream === "all" ? "page" : undefined}
          className={`inline-flex min-h-9 items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950 ${
            activeStream === "all"
              ? "bg-zinc-800 text-white shadow-sm"
              : "text-zinc-400 hover:bg-zinc-800/50 hover:text-zinc-200"
          }`}
        >
          <span>All Streams</span>
          {counts && (
            <span
              className={`inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] font-semibold leading-none tabular-nums ${
                activeStream === "all"
                  ? "bg-white/15 text-white"
                  : "bg-zinc-800/90 text-zinc-400"
              }`}
            >
              {counts.all}
            </span>
          )}
        </Link>

        {TOOL_STREAMS.map((stream) => {
          const isActive = activeStream === stream;
          return (
            <Link
              key={stream}
              href={buildStreamHref(stream, activeRoleParam, view, activeSort)}
              aria-current={isActive ? "page" : undefined}
              className={`inline-flex min-h-9 items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950 ${
                isActive
                  ? "bg-indigo-600/90 text-white shadow-sm"
                  : "text-zinc-400 hover:bg-zinc-800/50 hover:text-zinc-200"
              }`}
            >
              <span>{TOOL_STREAM_LABELS[stream]}</span>
              {counts && (
                <span
                  className={`inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] font-semibold leading-none tabular-nums ${
                    isActive
                      ? "bg-white/20 text-white"
                      : "bg-zinc-800/90 text-zinc-400"
                  }`}
                >
                  {counts[stream]}
                </span>
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

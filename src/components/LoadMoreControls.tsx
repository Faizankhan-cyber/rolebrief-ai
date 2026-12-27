"use client";

import { useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { FEED_LIMIT_STEP, MAX_FEED_LIMIT } from "@/lib/briefings-utils";

export type LoadMoreControlsProps = {
  loadedCount: number;
  totalCount: number;
  currentLimit: number;
  hasMore: boolean;
};

export function LoadMoreControls({
  loadedCount,
  totalCount,
  currentLimit,
  hasMore,
}: LoadMoreControlsProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  if (totalCount <= loadedCount && !hasMore) {
    return null;
  }

  const nextLimit = Math.min(MAX_FEED_LIMIT, currentLimit + FEED_LIMIT_STEP);
  const progressPercent =
    totalCount > 0 ? Math.min(100, Math.round((loadedCount / totalCount) * 100)) : 100;

  function handleLoadMore() {
    const params = new URLSearchParams(searchParams.toString());
    params.set("limit", String(nextLimit));
    const qs = params.toString();
    startTransition(() => {
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    });
  }

  return (
    <div className="mt-6 flex flex-col items-center gap-3 rounded-2xl border border-zinc-800/80 bg-zinc-900/35 px-5 py-4 text-center">
      <div className="w-full max-w-xs space-y-1.5">
        <p className="text-xs text-zinc-400 tabular-nums">
          Loaded <span className="font-medium text-zinc-200">{loadedCount}</span>{" "}
          of <span className="font-medium text-zinc-200">{totalCount}</span>{" "}
          launches
        </p>
        <div
          aria-hidden="true"
          className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-800"
        >
          <div
            className="h-full rounded-full bg-indigo-500 transition-all"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {hasMore && (
        <button
          type="button"
          onClick={handleLoadMore}
          disabled={isPending}
          className="inline-flex min-h-10 items-center justify-center rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-2 text-xs font-medium text-zinc-100 transition-colors hover:border-indigo-500/50 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isPending
            ? "Loading more launches..."
            : `Load more (${Math.min(FEED_LIMIT_STEP, Math.max(1, totalCount - loadedCount))} more)`}
        </button>
      )}
    </div>
  );
}

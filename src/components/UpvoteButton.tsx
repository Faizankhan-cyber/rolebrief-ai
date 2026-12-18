"use client";

import { useState, useTransition } from "react";
import { toggleUpvote } from "@/app/dashboard/actions";

export type UpvoteButtonProps = {
  updateId: string;
  initialUpvoted: boolean;
  initialCount: number;
};

export function UpvoteButton({
  updateId,
  initialUpvoted,
  initialCount,
}: UpvoteButtonProps) {
  const [isUpvoted, setIsUpvoted] = useState(initialUpvoted);
  const [count, setCount] = useState(initialCount);
  const [prevProps, setPrevProps] = useState({
    initialUpvoted,
    initialCount,
  });
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  if (
    initialUpvoted !== prevProps.initialUpvoted ||
    initialCount !== prevProps.initialCount
  ) {
    setPrevProps({ initialUpvoted, initialCount });
    setIsUpvoted(initialUpvoted);
    setCount(initialCount);
  }

  function handleToggle() {
    const previousUpvoted = isUpvoted;
    const previousCount = count;
    const nextUpvoted = !isUpvoted;
    const nextCount = Math.max(0, previousCount + (nextUpvoted ? 1 : -1));

    setIsUpvoted(nextUpvoted);
    setCount(nextCount);
    setErrorMessage(null);

    startTransition(async () => {
      try {
        const result = await toggleUpvote(updateId, nextUpvoted);
        if (result.error) {
          setIsUpvoted(previousUpvoted);
          setCount(previousCount);
          setErrorMessage(result.error);
          return;
        }

        if (typeof result.upvoted === "boolean") {
          setIsUpvoted(result.upvoted);
        }
      } catch {
        setIsUpvoted(previousUpvoted);
        setCount(previousCount);
        setErrorMessage("Couldn't update upvote. Please try again.");
      }
    });
  }

  return (
    <div className="inline-flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={handleToggle}
        disabled={isPending}
        aria-pressed={isUpvoted}
        aria-label={
          isUpvoted
            ? `Remove upvote (${count} total)`
            : `Upvote tool (${count} total)`
        }
        className={`inline-flex min-h-10 items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950 disabled:cursor-not-allowed disabled:opacity-60 ${
          isUpvoted
            ? "border-emerald-500/45 bg-emerald-500/15 text-emerald-200 hover:border-emerald-400/60 hover:bg-emerald-500/20"
            : "border-zinc-800 bg-zinc-950/70 text-zinc-300 hover:border-zinc-700 hover:text-white"
        }`}
      >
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
            d="m5 12.5 5-5 5 5"
          />
        </svg>
        <span className="tabular-nums">{count}</span>
      </button>

      {errorMessage && (
        <p role="status" className="text-[11px] text-red-300">
          {errorMessage}
        </p>
      )}
    </div>
  );
}

"use client";

import { useState, useTransition } from "react";
import { toggleBookmark } from "@/app/dashboard/actions";

export type BookmarkButtonProps = {
  updateId: string;
  initialBookmarked: boolean;
};

export function BookmarkButton({
  updateId,
  initialBookmarked,
}: BookmarkButtonProps) {
  const [isBookmarked, setIsBookmarked] = useState(initialBookmarked);
  const [prevInitialBookmarked, setPrevInitialBookmarked] =
    useState(initialBookmarked);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  if (initialBookmarked !== prevInitialBookmarked) {
    setPrevInitialBookmarked(initialBookmarked);
    setIsBookmarked(initialBookmarked);
  }

  function handleToggle() {
    const previousState = isBookmarked;
    const nextState = !isBookmarked;

    setIsBookmarked(nextState);
    setErrorMessage(null);

    startTransition(async () => {
      try {
        const result = await toggleBookmark(updateId, nextState);
        if (result.error) {
          setIsBookmarked(previousState);
          setErrorMessage(result.error);
          return;
        }

        if (typeof result.bookmarked === "boolean") {
          setIsBookmarked(result.bookmarked);
        }
      } catch {
        setIsBookmarked(previousState);
        setErrorMessage("Couldn't update bookmark. Please try again.");
      }
    });
  }

  return (
    <div className="inline-flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={handleToggle}
        disabled={isPending}
        aria-pressed={isBookmarked}
        aria-label={isBookmarked ? "Remove bookmark" : "Save briefing"}
        className={`inline-flex min-h-10 items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950 disabled:cursor-not-allowed disabled:opacity-60 ${
          isBookmarked
            ? "border-indigo-500/40 bg-indigo-500/15 text-indigo-300 hover:border-indigo-400/50 hover:bg-indigo-500/20"
            : "border-zinc-800 bg-zinc-950/70 text-zinc-300 hover:border-zinc-700 hover:text-white"
        }`}
      >
        {isBookmarked ? (
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            fill="currentColor"
            className="h-3.5 w-3.5 shrink-0"
          >
            <path d="M5 3.75A1.75 1.75 0 0 1 6.75 2h6.5A1.75 1.75 0 0 1 15 3.75v13.5a.75.75 0 0 1-1.186.61L10 15.134l-3.814 2.725A.75.75 0 0 1 5 17.25V3.75Z" />
          </svg>
        ) : (
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.6}
            className="h-3.5 w-3.5 shrink-0"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M5.75 3.75A1.25 1.25 0 0 1 7 2.5h6a1.25 1.25 0 0 1 1.25 1.25v13.25l-4.25-3-4.25 3V3.75Z"
            />
          </svg>
        )}
        <span>{isBookmarked ? "Saved" : "Save"}</span>
      </button>

      {errorMessage && (
        <p role="status" className="text-[11px] text-red-300">
          {errorMessage}
        </p>
      )}
    </div>
  );
}

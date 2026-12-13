"use client";

import {
  useState,
  useTransition,
  type ChangeEvent,
  type FormEvent,
} from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

export type FeedFilterControlsProps = {
  sources: string[];
  initialQuery: string;
  initialSource: string;
};

export function FeedFilterControls({
  sources,
  initialQuery,
  initialSource,
}: FeedFilterControlsProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [query, setQuery] = useState(initialQuery);
  const [prevInitialQuery, setPrevInitialQuery] = useState(initialQuery);
  const [isPending, startTransition] = useTransition();

  if (initialQuery !== prevInitialQuery) {
    setPrevInitialQuery(initialQuery);
    setQuery(initialQuery);
  }

  const hasActiveFilters = Boolean(initialQuery || initialSource);

  function updateUrlParams(nextQuery: string, nextSource: string) {
    const params = new URLSearchParams(searchParams.toString());
    const trimmedQuery = nextQuery.trim();
    const trimmedSource = nextSource.trim();

    if (trimmedQuery) {
      params.set("q", trimmedQuery);
    } else {
      params.delete("q");
    }

    if (trimmedSource && trimmedSource.toLowerCase() !== "all") {
      params.set("source", trimmedSource);
    } else {
      params.delete("source");
    }

    const queryString = params.toString();
    const nextUrl = queryString ? `${pathname}?${queryString}` : pathname;

    startTransition(() => {
      router.replace(nextUrl, { scroll: false });
    });
  }

  function handleQueryChange(event: ChangeEvent<HTMLInputElement>) {
    const nextValue = event.target.value;
    setQuery(nextValue);

    if (nextValue.trim() === "" && initialQuery) {
      updateUrlParams("", initialSource);
    }
  }

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    updateUrlParams(query, initialSource);
  }

  function handleSourceChange(event: ChangeEvent<HTMLSelectElement>) {
    updateUrlParams(query, event.target.value);
  }

  function handleReset() {
    setQuery("");
    updateUrlParams("", "");
  }

  return (
    <div className="flex flex-col gap-2.5 md:flex-row md:items-center">
      {/* Keyword Search */}
      <form
        onSubmit={handleSearchSubmit}
        role="search"
        className="flex w-full min-w-0 flex-1 items-center gap-2"
      >
        <div className="relative min-w-0 flex-1">
          <label htmlFor="briefings-search" className="sr-only">
            Search briefings
          </label>
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.6}
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-500"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="m16.5 16.5-3.5-3.5m1.5-4a5.5 5.5 0 1 1-11 0 5.5 5.5 0 0 1 11 0Z"
            />
          </svg>
          <input
            id="briefings-search"
            type="search"
            value={query}
            onChange={handleQueryChange}
            placeholder="Search titles, summaries, or sources..."
            className="min-h-10 w-full rounded-xl border border-zinc-800 bg-zinc-900/90 py-2 pr-3 pl-9 text-xs text-zinc-100 placeholder:text-zinc-500 transition-colors hover:border-zinc-700 focus-visible:border-indigo-500/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950"
          />
        </div>
        <button
          type="submit"
          disabled={isPending}
          className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900/90 px-3.5 py-2 text-xs font-medium text-zinc-200 transition-colors hover:border-zinc-700 hover:bg-zinc-800/80 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950 disabled:cursor-not-allowed disabled:opacity-60"
        >
          Search
        </button>
      </form>

      {/* Source Filter + Reset */}
      <div className="flex w-full min-w-0 flex-col gap-2 sm:flex-row sm:items-center md:w-auto">
        <div className="min-w-0 flex-1 sm:flex-none">
          <label htmlFor="briefings-source-filter" className="sr-only">
            Filter by source
          </label>
          <select
            id="briefings-source-filter"
            value={initialSource}
            onChange={handleSourceChange}
            disabled={isPending}
            className="min-h-10 w-full min-w-0 max-w-full rounded-xl border border-zinc-800 bg-zinc-900/90 px-3 py-2 text-xs font-medium text-zinc-100 transition-colors hover:border-zinc-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto sm:min-w-44"
          >
            <option value="" className="bg-zinc-950 text-zinc-100">
              All sources
            </option>
            {initialSource && !sources.includes(initialSource) && (
              <option
                value={initialSource}
                className="bg-zinc-950 text-zinc-100"
              >
                {initialSource}
              </option>
            )}
            {sources.map((source) => (
              <option
                key={source}
                value={source}
                className="bg-zinc-950 text-zinc-100"
              >
                {source}
              </option>
            ))}
          </select>
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={handleReset}
            disabled={isPending}
            className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-950/70 px-3.5 py-2 text-xs font-medium text-zinc-300 transition-colors hover:border-zinc-700 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Clear filters
          </button>
        )}
      </div>
    </div>
  );
}

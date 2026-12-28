"use client";

import {
  useEffect,
  useRef,
  useState,
  useTransition,
  type ChangeEvent,
  type FormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  FEED_SORT_LABELS,
  FEED_SORT_OPTIONS,
  LAUNCH_TYPE_LABELS,
  PRICING_TIER_LABELS,
  TOOL_CATEGORY_LABELS,
  TOOL_STREAMS,
  TOOL_STREAM_LABELS,
  type FeedSortOption,
  type LaunchType,
  type PricingTier,
  type ToolCategory,
  type ToolStream,
} from "@/lib/tool-meta";

export type FeedFilterControlsProps = {
  sources: string[];
  categories: ToolCategory[];
  pricingTiers: PricingTier[];
  launchTypes?: LaunchType[];
  initialQuery: string;
  initialSource: string;
  initialStream?: ToolStream | "all";
  initialPricing: PricingTier | "all";
  initialCategory: ToolCategory | "all";
  initialLaunchType?: LaunchType | "all";
  initialSort?: FeedSortOption;
  initialByok: boolean;
  initialLocal: boolean;
  initialHideWrappers: boolean;
  initialHasBenchmark?: boolean;
  initialActiveOnly?: boolean;
};

type FilterPatch = {
  query?: string;
  source?: string;
  stream?: ToolStream | "all";
  pricing?: PricingTier | "all";
  category?: ToolCategory | "all";
  launchType?: LaunchType | "all";
  sort?: FeedSortOption;
  byok?: boolean;
  local?: boolean;
  hideWrappers?: boolean;
  hasBenchmark?: boolean;
  activeOnly?: boolean;
};

export function FeedFilterControls({
  sources,
  categories,
  pricingTiers,
  launchTypes = [],
  initialQuery,
  initialSource,
  initialStream = "all",
  initialPricing,
  initialCategory,
  initialLaunchType = "all",
  initialSort = "newest",
  initialByok,
  initialLocal,
  initialHideWrappers,
  initialHasBenchmark = false,
  initialActiveOnly = false,
}: FeedFilterControlsProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [query, setQuery] = useState(initialQuery);
  const [prevInitialQuery, setPrevInitialQuery] = useState(initialQuery);
  const [isPending, startTransition] = useTransition();
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (
        event.key !== "/" ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey
      ) {
        return;
      }
      const target = event.target as HTMLElement | null;
      const tagName = target?.tagName;
      if (
        tagName === "INPUT" ||
        tagName === "TEXTAREA" ||
        tagName === "SELECT" ||
        target?.isContentEditable
      ) {
        return;
      }
      event.preventDefault();
      searchInputRef.current?.focus();
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  if (initialQuery !== prevInitialQuery) {
    setPrevInitialQuery(initialQuery);
    setQuery(initialQuery);
  }

  const activeFilterCount = [
    Boolean(initialQuery),
    Boolean(initialSource),
    initialStream !== "all",
    initialPricing !== "all",
    initialCategory !== "all",
    initialLaunchType !== "all",
    initialSort !== "newest",
    initialByok,
    initialLocal,
    initialHideWrappers,
    initialHasBenchmark,
    initialActiveOnly,
  ].filter(Boolean).length;

  function updateUrlParams(patch: FilterPatch) {
    const params = new URLSearchParams(searchParams.toString());

    const nextQuery = (patch.query ?? query).trim();
    const nextSource = (patch.source ?? initialSource).trim();
    const nextStream = patch.stream ?? initialStream;
    const nextPricing = patch.pricing ?? initialPricing;
    const nextCategory = patch.category ?? initialCategory;
    const nextLaunchType = patch.launchType ?? initialLaunchType;
    const nextSort = patch.sort ?? initialSort;
    const nextByok = patch.byok ?? initialByok;
    const nextLocal = patch.local ?? initialLocal;
    const nextHideWrappers = patch.hideWrappers ?? initialHideWrappers;
    const nextHasBenchmark = patch.hasBenchmark ?? initialHasBenchmark;
    const nextActiveOnly = patch.activeOnly ?? initialActiveOnly;

    if (nextQuery) {
      params.set("q", nextQuery);
    } else {
      params.delete("q");
    }

    if (nextSource && nextSource.toLowerCase() !== "all") {
      params.set("source", nextSource);
    } else {
      params.delete("source");
    }

    if (nextStream !== "all") {
      params.set("stream", nextStream);
    } else {
      params.delete("stream");
    }

    if (nextPricing !== "all") {
      params.set("pricing", nextPricing);
    } else {
      params.delete("pricing");
    }

    if (nextCategory !== "all") {
      params.set("category", nextCategory);
    } else {
      params.delete("category");
    }

    if (nextLaunchType !== "all") {
      params.set("launch", nextLaunchType);
    } else {
      params.delete("launch");
    }

    if (nextSort !== "newest") {
      params.set("sort", nextSort);
    } else {
      params.delete("sort");
    }

    if (nextByok) {
      params.set("byok", "1");
    } else {
      params.delete("byok");
    }

    if (nextLocal) {
      params.set("local", "1");
    } else {
      params.delete("local");
    }

    if (nextHideWrappers) {
      params.set("hideWrappers", "1");
    } else {
      params.delete("hideWrappers");
    }

    if (nextHasBenchmark) {
      params.set("benchmark", "1");
    } else {
      params.delete("benchmark");
    }

    if (nextActiveOnly) {
      params.set("activeOnly", "1");
    } else {
      params.delete("activeOnly");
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
      updateUrlParams({ query: "" });
    }
  }

  function handleSearchKeyDown(event: ReactKeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      if (query) {
        setQuery("");
        if (initialQuery) {
          updateUrlParams({ query: "" });
        }
      } else {
        searchInputRef.current?.blur();
      }
    }
  }

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    updateUrlParams({ query });
  }

  function handleReset() {
    setQuery("");
    updateUrlParams({
      query: "",
      source: "",
      stream: "all",
      pricing: "all",
      category: "all",
      launchType: "all",
      sort: "newest",
      byok: false,
      local: false,
      hideWrappers: false,
      hasBenchmark: false,
      activeOnly: false,
    });
  }

  const selectClasses =
    "min-h-10 w-full min-w-0 max-w-full rounded-xl border border-zinc-800 bg-zinc-900/90 px-3 py-2 text-xs font-medium text-zinc-100 transition-colors hover:border-zinc-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto sm:min-w-36";

  const toggleBaseClasses =
    "inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950 disabled:cursor-not-allowed disabled:opacity-60";

  return (
    <div className="space-y-2.5">
      <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
        {/* Keyword Search */}
        <form
          onSubmit={handleSearchSubmit}
          role="search"
          className="flex w-full min-w-0 flex-1 items-center gap-2"
        >
          <div className="relative min-w-0 flex-1">
            <label htmlFor="briefings-search" className="sr-only">
              Search AI tools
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
              ref={searchInputRef}
              id="briefings-search"
              type="search"
              value={query}
              onChange={handleQueryChange}
              onKeyDown={handleSearchKeyDown}
              placeholder="Search tools, taglines, models, or sources..."
              className="min-h-10 w-full rounded-xl border border-zinc-800 bg-zinc-900/90 py-2 pr-9 pl-9 text-xs text-zinc-100 placeholder:text-zinc-500 transition-colors hover:border-zinc-700 focus-visible:border-indigo-500/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950"
            />
            {!query && (
              <kbd
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 right-2.5 hidden -translate-y-1/2 rounded border border-zinc-700/80 bg-zinc-950 px-1.5 py-0.5 font-mono text-[10px] text-zinc-400 sm:inline-block"
              >
                /
              </kbd>
            )}
          </div>
          <button
            type="submit"
            disabled={isPending}
            className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900/90 px-3.5 py-2 text-xs font-medium text-zinc-200 transition-colors hover:border-zinc-700 hover:bg-zinc-800/80 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Search
          </button>
        </form>

        {/* Sort Selector */}
        <div className="min-w-0 shrink-0">
          <label htmlFor="briefings-sort-filter" className="sr-only">
            Sort tools
          </label>
          <select
            id="briefings-sort-filter"
            value={initialSort}
            onChange={(event) =>
              updateUrlParams({
                sort: event.target.value as FeedSortOption,
              })
            }
            disabled={isPending}
            className={selectClasses}
          >
            {FEED_SORT_OPTIONS.map((option) => (
              <option
                key={option}
                value={option}
                className="bg-zinc-950 text-zinc-100"
              >
                Sort: {FEED_SORT_LABELS[option]}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Dropdown Filters */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
        <div className="min-w-0">
          <label htmlFor="briefings-stream-filter" className="sr-only">
            Filter by stream
          </label>
          <select
            id="briefings-stream-filter"
            value={initialStream}
            onChange={(event) =>
              updateUrlParams({
                stream: event.target.value as ToolStream | "all",
              })
            }
            disabled={isPending}
            className={`${selectClasses} sm:w-full`}
          >
            <option value="all" className="bg-zinc-950 text-zinc-100">
              All Streams
            </option>
            {TOOL_STREAMS.map((stream) => (
              <option
                key={stream}
                value={stream}
                className="bg-zinc-950 text-zinc-100"
              >
                {TOOL_STREAM_LABELS[stream]}
              </option>
            ))}
          </select>
        </div>

        <div className="min-w-0">
          <label htmlFor="briefings-pricing-filter" className="sr-only">
            Filter by pricing
          </label>
          <select
            id="briefings-pricing-filter"
            value={initialPricing}
            onChange={(event) =>
              updateUrlParams({
                pricing: event.target.value as PricingTier | "all",
              })
            }
            disabled={isPending}
            className={`${selectClasses} sm:w-full`}
          >
            <option value="all" className="bg-zinc-950 text-zinc-100">
              All pricing
            </option>
            {initialPricing !== "all" &&
              !pricingTiers.includes(initialPricing) && (
                <option
                  value={initialPricing}
                  className="bg-zinc-950 text-zinc-100"
                >
                  {PRICING_TIER_LABELS[initialPricing]}
                </option>
              )}
            {pricingTiers.map((tier) => (
              <option
                key={tier}
                value={tier}
                className="bg-zinc-950 text-zinc-100"
              >
                {PRICING_TIER_LABELS[tier]}
              </option>
            ))}
          </select>
        </div>

        <div className="min-w-0">
          <label htmlFor="briefings-category-filter" className="sr-only">
            Filter by category
          </label>
          <select
            id="briefings-category-filter"
            value={initialCategory}
            onChange={(event) =>
              updateUrlParams({
                category: event.target.value as ToolCategory | "all",
              })
            }
            disabled={isPending}
            className={`${selectClasses} sm:w-full`}
          >
            <option value="all" className="bg-zinc-950 text-zinc-100">
              All categories
            </option>
            {initialCategory !== "all" &&
              !categories.includes(initialCategory) && (
                <option
                  value={initialCategory}
                  className="bg-zinc-950 text-zinc-100"
                >
                  {TOOL_CATEGORY_LABELS[initialCategory]}
                </option>
              )}
            {categories.map((category) => (
              <option
                key={category}
                value={category}
                className="bg-zinc-950 text-zinc-100"
              >
                {TOOL_CATEGORY_LABELS[category]}
              </option>
            ))}
          </select>
        </div>

        <div className="min-w-0">
          <label htmlFor="briefings-launch-filter" className="sr-only">
            Filter by launch type
          </label>
          <select
            id="briefings-launch-filter"
            value={initialLaunchType}
            onChange={(event) =>
              updateUrlParams({
                launchType: event.target.value as LaunchType | "all",
              })
            }
            disabled={isPending}
            className={`${selectClasses} sm:w-full`}
          >
            <option value="all" className="bg-zinc-950 text-zinc-100">
              All launch types
            </option>
            {initialLaunchType !== "all" &&
              !launchTypes.includes(initialLaunchType) && (
                <option
                  value={initialLaunchType}
                  className="bg-zinc-950 text-zinc-100"
                >
                  {LAUNCH_TYPE_LABELS[initialLaunchType]}
                </option>
              )}
            {launchTypes.map((launchType) => (
              <option
                key={launchType}
                value={launchType}
                className="bg-zinc-950 text-zinc-100"
              >
                {LAUNCH_TYPE_LABELS[launchType]}
              </option>
            ))}
          </select>
        </div>

        <div className="min-w-0">
          <label htmlFor="briefings-source-filter" className="sr-only">
            Filter by source
          </label>
          <select
            id="briefings-source-filter"
            value={initialSource}
            onChange={(event) =>
              updateUrlParams({ source: event.target.value })
            }
            disabled={isPending}
            className={`${selectClasses} sm:w-full`}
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
      </div>

      {/* Trust & Capability Quick Toggles */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          role="group"
          aria-label="Trust signal filters"
          className="flex flex-wrap items-center gap-2"
        >
          <button
            type="button"
            aria-pressed={initialHideWrappers}
            disabled={isPending}
            onClick={() =>
              updateUrlParams({ hideWrappers: !initialHideWrappers })
            }
            className={`${toggleBaseClasses} ${
              initialHideWrappers
                ? "border-amber-500/45 bg-amber-500/15 text-amber-200"
                : "border-zinc-800 bg-zinc-900/60 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
            }`}
          >
            Hide API Wrappers
          </button>

          <button
            type="button"
            aria-pressed={initialByok}
            disabled={isPending}
            onClick={() => updateUrlParams({ byok: !initialByok })}
            className={`${toggleBaseClasses} ${
              initialByok
                ? "border-cyan-500/45 bg-cyan-500/15 text-cyan-200"
                : "border-zinc-800 bg-zinc-900/60 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
            }`}
          >
            BYOK Supported
          </button>

          <button
            type="button"
            aria-pressed={initialLocal}
            disabled={isPending}
            onClick={() => updateUrlParams({ local: !initialLocal })}
            className={`${toggleBaseClasses} ${
              initialLocal
                ? "border-emerald-500/45 bg-emerald-500/15 text-emerald-200"
                : "border-zinc-800 bg-zinc-900/60 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
            }`}
          >
            Runs Locally
          </button>

          <button
            type="button"
            aria-pressed={initialHasBenchmark}
            disabled={isPending}
            onClick={() =>
              updateUrlParams({ hasBenchmark: !initialHasBenchmark })
            }
            className={`${toggleBaseClasses} ${
              initialHasBenchmark
                ? "border-indigo-500/45 bg-indigo-500/15 text-indigo-200"
                : "border-zinc-800 bg-zinc-900/60 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
            }`}
          >
            Has Benchmark
          </button>

          <button
            type="button"
            aria-pressed={initialActiveOnly}
            disabled={isPending}
            onClick={() =>
              updateUrlParams({ activeOnly: !initialActiveOnly })
            }
            className={`${toggleBaseClasses} ${
              initialActiveOnly
                ? "border-teal-500/45 bg-teal-500/15 text-teal-200"
                : "border-zinc-800 bg-zinc-900/60 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
            }`}
          >
            Active Only
          </button>
        </div>

        {activeFilterCount > 0 && (
          <button
            type="button"
            onClick={handleReset}
            disabled={isPending}
            className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-950/80 px-3 py-1.5 text-xs font-medium text-zinc-300 transition-colors hover:border-zinc-700 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <span>Reset filters</span>
            <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-zinc-800 px-1 text-[10px] font-semibold text-zinc-200 tabular-nums">
              {activeFilterCount}
            </span>
          </button>
        )}
      </div>
    </div>
  );
}

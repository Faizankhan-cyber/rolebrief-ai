"use client";

import { useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  ARCHITECTURE_TYPE_LABELS,
  FEED_SORT_LABELS,
  LAUNCH_TYPE_LABELS,
  PRICING_TIER_LABELS,
  TOOL_CATEGORY_LABELS,
  TOOL_STREAM_LABELS,
  parseArchitectureFilter,
  parseBooleanFilter,
  parseCategoryFilter,
  parseLaunchTypeFilter,
  parsePricingFilter,
  parseSortFilter,
  parseStreamFilter,
} from "@/lib/tool-meta";

type ActiveChip = {
  paramKey: string;
  label: string;
};

export function ActiveFilterChips() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const chips: ActiveChip[] = [];

  const q = searchParams.get("q")?.trim();
  if (q) {
    chips.push({ paramKey: "q", label: `Search: "${q}"` });
  }

  const stream = parseStreamFilter(searchParams.get("stream"));
  if (stream !== "all") {
    chips.push({
      paramKey: "stream",
      label: `Stream: ${TOOL_STREAM_LABELS[stream]}`,
    });
  }

  const pricing = parsePricingFilter(searchParams.get("pricing"));
  if (pricing !== "all") {
    chips.push({
      paramKey: "pricing",
      label: `Pricing: ${PRICING_TIER_LABELS[pricing]}`,
    });
  }

  const category = parseCategoryFilter(searchParams.get("category"));
  if (category !== "all") {
    chips.push({
      paramKey: "category",
      label: `Category: ${TOOL_CATEGORY_LABELS[category]}`,
    });
  }

  const launch = parseLaunchTypeFilter(searchParams.get("launch"));
  if (launch !== "all") {
    chips.push({
      paramKey: "launch",
      label: `Launch: ${LAUNCH_TYPE_LABELS[launch]}`,
    });
  }

  const architecture = parseArchitectureFilter(
    searchParams.get("architecture")
  );
  if (architecture !== "all") {
    chips.push({
      paramKey: "architecture",
      label: `Arch: ${ARCHITECTURE_TYPE_LABELS[architecture]}`,
    });
  }

  const source = searchParams.get("source")?.trim();
  if (source && source.toLowerCase() !== "all") {
    chips.push({ paramKey: "source", label: `Source: ${source}` });
  }

  const sort = parseSortFilter(searchParams.get("sort"));
  if (sort !== "newest") {
    chips.push({ paramKey: "sort", label: `Sort: ${FEED_SORT_LABELS[sort]}` });
  }

  if (parseBooleanFilter(searchParams.get("hideWrappers"))) {
    chips.push({ paramKey: "hideWrappers", label: "Hide API Wrappers" });
  }
  if (parseBooleanFilter(searchParams.get("byok"))) {
    chips.push({ paramKey: "byok", label: "BYOK" });
  }
  if (parseBooleanFilter(searchParams.get("local"))) {
    chips.push({ paramKey: "local", label: "Runs Locally" });
  }
  if (parseBooleanFilter(searchParams.get("benchmark"))) {
    chips.push({ paramKey: "benchmark", label: "Has Benchmark" });
  }
  if (parseBooleanFilter(searchParams.get("activeOnly"))) {
    chips.push({ paramKey: "activeOnly", label: "Active Only" });
  }

  if (chips.length === 0) {
    return null;
  }

  function removeFilter(paramKey: string) {
    const params = new URLSearchParams(searchParams.toString());
    params.delete(paramKey);
    const qs = params.toString();
    startTransition(() => {
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    });
  }

  return (
    <div
      aria-label="Active filters"
      className="flex flex-wrap items-center gap-1.5"
    >
      <span className="text-[11px] font-medium text-zinc-500">Active:</span>
      {chips.map((chip) => (
        <button
          key={chip.paramKey}
          type="button"
          disabled={isPending}
          onClick={() => removeFilter(chip.paramKey)}
          aria-label={`Remove ${chip.label} filter`}
          className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/35 bg-indigo-500/10 px-2.5 py-0.5 text-[11px] font-medium text-indigo-200 transition-colors hover:border-indigo-400/60 hover:bg-indigo-500/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-60"
        >
          <span>{chip.label}</span>
          <span aria-hidden="true" className="text-indigo-300">
            ×
          </span>
        </button>
      ))}
    </div>
  );
}

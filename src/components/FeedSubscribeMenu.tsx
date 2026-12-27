"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";

const FORWARDED_PARAMS = [
  "role",
  "view",
  "stream",
  "pricing",
  "category",
  "launch",
  "sort",
  "source",
  "q",
  "byok",
  "local",
  "hideWrappers",
  "benchmark",
  "activeOnly",
];

export type FeedSubscribeMenuProps = {
  activeRole?: string | null;
};

export function FeedSubscribeMenu({ activeRole }: FeedSubscribeMenuProps) {
  const searchParams = useSearchParams();
  const [isOpen, setIsOpen] = useState(false);
  const [copiedFormat, setCopiedFormat] = useState<"json" | "rss" | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    function handleClickOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  function buildFeedPath(format: "json" | "rss"): string {
    const params = new URLSearchParams();
    for (const key of FORWARDED_PARAMS) {
      const value = searchParams.get(key);
      if (value && value.trim()) {
        params.set(key, value.trim());
      }
    }
    if (!params.has("role") && activeRole && activeRole !== "all") {
      params.set("role", activeRole);
    }
    params.set("format", format);
    return `/api/feed?${params.toString()}`;
  }

  const jsonHref = buildFeedPath("json");
  const rssHref = buildFeedPath("rss");

  async function handleCopy(format: "json" | "rss") {
    const path = format === "rss" ? rssHref : jsonHref;
    const fullUrl = `${window.location.origin}${path}`;
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopiedFormat(format);
      window.setTimeout(() => setCopiedFormat(null), 1800);
    } catch {
      setCopiedFormat(null);
    }
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        className="inline-flex items-center gap-1.5 rounded-full border border-zinc-800 bg-zinc-900/80 px-2.5 py-1 text-[11px] font-medium text-zinc-300 transition-colors hover:border-zinc-700 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.7}
          className="h-3.5 w-3.5 text-amber-300"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M4.5 14.5a1 1 0 1 1 0 2 1 1 0 0 1 0-2Zm0-4.5a5.5 5.5 0 0 1 5.5 5.5M4.5 5A10.5 10.5 0 0 1 15 15.5"
          />
        </svg>
        <span>RSS / JSON</span>
      </button>

      {isOpen && (
        <div
          role="menu"
          className="absolute right-0 z-30 mt-2 w-64 rounded-xl border border-zinc-800 bg-zinc-950/95 p-3 shadow-2xl backdrop-blur-md"
        >
          <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            Filtered Feed Export
          </p>
          <p className="mt-1 text-[11px] leading-relaxed text-zinc-500">
            Includes your active role, stream, and trust filters (authenticated
            session).
          </p>

          <div className="mt-3 space-y-2">
            <div className="flex items-center justify-between gap-2 rounded-lg border border-zinc-800/80 bg-zinc-900/70 px-2.5 py-2">
              <a
                href={rssHref}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-medium text-zinc-200 hover:text-indigo-300"
              >
                RSS 2.0 Feed ↗
              </a>
              <button
                type="button"
                onClick={() => handleCopy("rss")}
                className="rounded border border-zinc-700/80 bg-zinc-950 px-2 py-0.5 text-[10px] font-medium text-zinc-300 hover:border-zinc-600 hover:text-white"
              >
                {copiedFormat === "rss" ? "Copied" : "Copy"}
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 rounded-lg border border-zinc-800/80 bg-zinc-900/70 px-2.5 py-2">
              <a
                href={jsonHref}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-medium text-zinc-200 hover:text-indigo-300"
              >
                JSON API Feed ↗
              </a>
              <button
                type="button"
                onClick={() => handleCopy("json")}
                className="rounded border border-zinc-700/80 bg-zinc-950 px-2 py-0.5 text-[10px] font-medium text-zinc-300 hover:border-zinc-600 hover:text-white"
              >
                {copiedFormat === "json" ? "Copied" : "Copy"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

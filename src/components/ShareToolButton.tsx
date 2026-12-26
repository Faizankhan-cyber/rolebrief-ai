"use client";

import { useState } from "react";

export type ShareToolButtonProps = {
  toolId: string;
  toolTitle: string;
  compact?: boolean;
};

export function ShareToolButton({
  toolId,
  toolTitle,
  compact = false,
}: ShareToolButtonProps) {
  const [copied, setCopied] = useState(false);

  async function handleShare() {
    const shareUrl = `${window.location.origin}/tools/${encodeURIComponent(toolId)}`;

    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleShare}
      aria-label={copied ? `Copied link for ${toolTitle}` : `Copy link to ${toolTitle}`}
      title={copied ? "Link copied" : "Copy RoleBrief tool link"}
      className={`inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950 ${
        compact ? "px-2.5 py-2" : "px-3 py-2"
      } ${
        copied
          ? "border-emerald-500/45 bg-emerald-500/15 text-emerald-200"
          : "border-zinc-800 bg-zinc-950/70 text-zinc-300 hover:border-zinc-700 hover:text-white"
      }`}
    >
      {copied ? (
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
            d="m4.5 10.5 3.5 3.5 7.5-7.5"
          />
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
            d="M8.5 11.5 11.5 8.5m-1-3.5 1.75-1.75a2.83 2.83 0 0 1 4 4L14.5 9m-5 6-1.75 1.75a2.83 2.83 0 0 1-4-4L5.5 11"
          />
        </svg>
      )}
      {!compact && <span>{copied ? "Copied" : "Share"}</span>}
      {compact && <span className="sr-only">{copied ? "Copied" : "Share"}</span>}
    </button>
  );
}

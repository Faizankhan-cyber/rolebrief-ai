"use client";

import { useState } from "react";

export type BenchmarkPreviewProps = {
  prompt: string;
  output: string;
};

export function BenchmarkPreview({ prompt, output }: BenchmarkPreviewProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  async function handleCopyPrompt() {
    try {
      await navigator.clipboard.writeText(prompt);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/60">
      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        aria-expanded={isOpen}
        className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left text-xs font-medium text-zinc-200 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-inset rounded-xl"
      >
        <span className="inline-flex items-center gap-2">
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.6}
            className="h-3.5 w-3.5 shrink-0 text-indigo-300"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M4.5 5.5 8.5 10l-4 4.5m5.5 0h5.5"
            />
          </svg>
          <span>Verified Benchmark Preview</span>
        </span>
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.6}
          className={`h-3.5 w-3.5 shrink-0 text-zinc-400 transition-transform ${
            isOpen ? "rotate-180" : ""
          }`}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="m5 7.5 5 5 5-5"
          />
        </svg>
      </button>

      {isOpen && (
        <div className="space-y-3 border-t border-zinc-800/80 px-3.5 py-3">
          <div>
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                Test Prompt
              </p>
              <button
                type="button"
                onClick={handleCopyPrompt}
                className="rounded px-1.5 py-0.5 text-[11px] font-medium text-zinc-400 transition-colors hover:text-zinc-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              >
                {copied ? "Copied" : "Copy prompt"}
              </button>
            </div>
            <p className="mt-1.5 rounded-lg border border-zinc-800/70 bg-zinc-900/70 p-2.5 font-mono text-[11px] leading-relaxed text-zinc-200">
              {prompt}
            </p>
          </div>

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
              Verified Output
            </p>
            <p className="mt-1.5 rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-2.5 font-mono text-[11px] leading-relaxed text-zinc-200">
              {output}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

"use client";

import { useState } from "react";

export type CopyTextButtonProps = {
  text: string;
  label?: string;
  copiedLabel?: string;
};

export function CopyTextButton({
  text,
  label = "Copy",
  copiedLabel = "Copied",
}: CopyTextButtonProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={`rounded px-1.5 py-0.5 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
        copied
          ? "text-emerald-200"
          : "text-emerald-300/75 hover:text-emerald-200"
      }`}
    >
      {copied ? copiedLabel : label}
    </button>
  );
}

"use client";

import { useState } from "react";
import {
  ARCHITECTURE_TYPE_LABELS,
  PRICING_TIER_LABELS,
  TOOL_STREAM_LABELS,
  getPrimaryToolUrl,
} from "@/lib/tool-meta";
import type { BriefingUpdate } from "@/lib/updates";

export type ExportStackButtonProps = {
  updates: BriefingUpdate[];
  title?: string;
};

function buildMarkdownExport(updates: BriefingUpdate[], title: string): string {
  const lines: string[] = [
    `# ${title}`,
    "",
    `_Exported from RoleBrief (${updates.length} ${updates.length === 1 ? "tool" : "tools"})_`,
    "",
  ];

  for (const tool of updates) {
    const url = getPrimaryToolUrl(tool);
    const flags: string[] = [
      TOOL_STREAM_LABELS[tool.stream],
      PRICING_TIER_LABELS[tool.pricing_tier],
      ARCHITECTURE_TYPE_LABELS[tool.architecture_type],
    ];
    if (tool.supports_byok) flags.push("BYOK");
    if (tool.supports_local) flags.push("Local");

    lines.push(`## [${tool.title}](${url})`);
    if (tool.tagline) {
      lines.push(`> ${tool.tagline}`);
      lines.push("");
    }
    lines.push(`- **Signals:** ${flags.join(" · ")}`);
    if (tool.underlying_model) {
      lines.push(`- **Model:** ${tool.underlying_model}`);
    }
    lines.push(`- **Summary:** ${tool.summary}`);
    lines.push(`- **Why it matters:** ${tool.why_it_matters}`);
    if (tool.action_item) {
      lines.push(`- **Try in 2 min:** ${tool.action_item}`);
    }
    if (tool.repo_url && tool.repo_url !== url) {
      lines.push(`- **Repo:** ${tool.repo_url}`);
    }
    lines.push("");
  }

  return lines.join("\n").trim() + "\n";
}

function triggerDownload(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = objectUrl;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(objectUrl);
}

export function ExportStackButton({
  updates,
  title = "RoleBrief Saved AI Tool Stack",
}: ExportStackButtonProps) {
  const [copied, setCopied] = useState(false);

  if (updates.length === 0) {
    return null;
  }

  async function handleCopyMarkdown() {
    try {
      await navigator.clipboard.writeText(buildMarkdownExport(updates, title));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  function handleDownloadMarkdown() {
    triggerDownload(
      buildMarkdownExport(updates, title),
      "rolebrief-saved-stack.md",
      "text/markdown;charset=utf-8"
    );
  }

  function handleDownloadJson() {
    const payload = updates.map((tool) => ({
      id: tool.id,
      title: tool.title,
      tagline: tool.tagline,
      url: getPrimaryToolUrl(tool),
      source_url: tool.source_url,
      repo_url: tool.repo_url,
      stream: tool.stream,
      pricing_tier: tool.pricing_tier,
      tool_category: tool.tool_category,
      launch_type: tool.launch_type,
      architecture_type: tool.architecture_type,
      underlying_model: tool.underlying_model,
      supports_byok: tool.supports_byok,
      supports_local: tool.supports_local,
      roles: tool.roles,
      summary: tool.summary,
      why_it_matters: tool.why_it_matters,
      action_item: tool.action_item,
    }));

    triggerDownload(
      JSON.stringify(payload, null, 2) + "\n",
      "rolebrief-saved-stack.json",
      "application/json;charset=utf-8"
    );
  }

  const buttonClasses =
    "inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900/80 px-3 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:border-zinc-700 hover:bg-zinc-800 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950";

  return (
    <div
      role="group"
      aria-label="Export saved tools"
      className="flex flex-wrap items-center gap-2"
    >
      <button
        type="button"
        onClick={handleCopyMarkdown}
        className={`${buttonClasses} ${
          copied ? "border-emerald-500/45 bg-emerald-500/15 text-emerald-200" : ""
        }`}
      >
        {copied ? "Copied Markdown" : "Copy Markdown"}
      </button>
      <button
        type="button"
        onClick={handleDownloadMarkdown}
        className={buttonClasses}
      >
        Export .md
      </button>
      <button
        type="button"
        onClick={handleDownloadJson}
        className={buttonClasses}
      >
        Export .json
      </button>
    </div>
  );
}

"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import Link from "next/link";
import {
  ARCHITECTURE_TYPE_LABELS,
  HEALTH_STATUS_LABELS,
  PRICING_TIER_LABELS,
  TOOL_CATEGORY_LABELS,
  TOOL_STREAM_LABELS,
  getPrimaryToolUrl,
} from "@/lib/tool-meta";
import type { BriefingUpdate } from "@/lib/updates";

const MAX_COMPARE_ITEMS = 3;

export type ComparableTool = {
  update: BriefingUpdate;
  upvoteCount: number;
};

type ToolCompareContextValue = {
  items: ComparableTool[];
  isSelected: (id: string) => boolean;
  isFull: boolean;
  toggleTool: (tool: ComparableTool) => void;
  removeTool: (id: string) => void;
  clearAll: () => void;
  isModalOpen: boolean;
  openModal: () => void;
  closeModal: () => void;
};

const ToolCompareContext = createContext<ToolCompareContextValue | null>(null);

export function ToolCompareProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ComparableTool[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    if (!isModalOpen) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsModalOpen(false);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isModalOpen]);

  function isSelected(id: string): boolean {
    return items.some((entry) => entry.update.id === id);
  }

  function toggleTool(tool: ComparableTool) {
    setItems((prev) => {
      const exists = prev.some((entry) => entry.update.id === tool.update.id);
      if (exists) {
        const next = prev.filter((entry) => entry.update.id !== tool.update.id);
        if (next.length < 2) {
          setIsModalOpen(false);
        }
        return next;
      }
      if (prev.length >= MAX_COMPARE_ITEMS) {
        return prev;
      }
      return [...prev, tool];
    });
  }

  function removeTool(id: string) {
    setItems((prev) => {
      const next = prev.filter((entry) => entry.update.id !== id);
      if (next.length < 2) {
        setIsModalOpen(false);
      }
      return next;
    });
  }

  function clearAll() {
    setItems([]);
    setIsModalOpen(false);
  }

  return (
    <ToolCompareContext.Provider
      value={{
        items,
        isSelected,
        isFull: items.length >= MAX_COMPARE_ITEMS,
        toggleTool,
        removeTool,
        clearAll,
        isModalOpen,
        openModal: () => setIsModalOpen(true),
        closeModal: () => setIsModalOpen(false),
      }}
    >
      {children}
      <ToolCompareDrawer />
    </ToolCompareContext.Provider>
  );
}

export function CompareToggleButton({
  update,
  upvoteCount,
}: {
  update: BriefingUpdate;
  upvoteCount: number;
}) {
  const ctx = useContext(ToolCompareContext);
  if (!ctx) return null;

  const selected = ctx.isSelected(update.id);
  const disabled = !selected && ctx.isFull;

  return (
    <button
      type="button"
      onClick={() => ctx.toggleTool({ update, upvoteCount })}
      disabled={disabled}
      aria-pressed={selected}
      title={
        disabled
          ? `Compare up to ${MAX_COMPARE_ITEMS} tools at once`
          : selected
            ? "Remove from comparison"
            : "Add to side-by-side comparison"
      }
      className={`inline-flex min-h-10 items-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950 disabled:cursor-not-allowed disabled:opacity-45 ${
        selected
          ? "border-violet-500/50 bg-violet-500/15 text-violet-200 hover:bg-violet-500/20"
          : "border-zinc-800 bg-zinc-950/70 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
      }`}
    >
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
          d="M4 6h12M4 10h7m-7 4h12"
        />
      </svg>
      <span>{selected ? "Added" : "Compare"}</span>
    </button>
  );
}

function ToolCompareDrawer() {
  const ctx = useContext(ToolCompareContext);
  if (!ctx || ctx.items.length === 0) return null;

  const { items, removeTool, clearAll, isModalOpen, openModal, closeModal } =
    ctx;
  const canCompare = items.length >= 2;

  const comparisonRows: {
    label: string;
    render: (entry: ComparableTool) => string;
  }[] = [
    {
      label: "Stream",
      render: ({ update }) => TOOL_STREAM_LABELS[update.stream],
    },
    {
      label: "Category",
      render: ({ update }) => TOOL_CATEGORY_LABELS[update.tool_category],
    },
    {
      label: "Pricing",
      render: ({ update }) => PRICING_TIER_LABELS[update.pricing_tier],
    },
    {
      label: "Architecture",
      render: ({ update }) =>
        ARCHITECTURE_TYPE_LABELS[update.architecture_type],
    },
    {
      label: "Underlying Model",
      render: ({ update }) => update.underlying_model ?? "Not disclosed",
    },
    {
      label: "BYOK Support",
      render: ({ update }) => (update.supports_byok ? "Yes" : "No"),
    },
    {
      label: "Runs Locally",
      render: ({ update }) => (update.supports_local ? "Yes" : "No"),
    },
    {
      label: "Health Status",
      render: ({ update }) => HEALTH_STATUS_LABELS[update.health_status],
    },
    {
      label: "Verified Benchmark",
      render: ({ update }) =>
        update.benchmark_prompt && update.benchmark_output
          ? "Included"
          : "None",
    },
    {
      label: "Community Upvotes",
      render: ({ upvoteCount }) => String(upvoteCount),
    },
    {
      label: "Source",
      render: ({ update }) => update.source_name || "Unknown",
    },
  ];

  return (
    <>
      {/* Sticky bottom selection tray */}
      <div
        role="region"
        aria-label="Selected tools for comparison"
        className="fixed inset-x-0 bottom-4 z-40 mx-auto max-w-4xl px-4"
      >
        <div className="flex flex-col gap-3 rounded-2xl border border-indigo-500/35 bg-zinc-950/95 p-3.5 shadow-2xl shadow-black/60 backdrop-blur-md sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-indigo-300 tabular-nums">
              Compare ({items.length}/{MAX_COMPARE_ITEMS})
            </span>
            {items.map(({ update }) => (
              <span
                key={update.id}
                className="inline-flex max-w-48 items-center gap-1.5 rounded-full border border-zinc-700/80 bg-zinc-900 px-2.5 py-1 text-xs text-zinc-200"
              >
                <span className="truncate">{update.title}</span>
                <button
                  type="button"
                  onClick={() => removeTool(update.id)}
                  aria-label={`Remove ${update.title} from comparison`}
                  className="rounded-full text-zinc-400 hover:text-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-indigo-500"
                >
                  ×
                </button>
              </span>
            ))}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={clearAll}
              className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-300 transition-colors hover:border-zinc-700 hover:text-white"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={openModal}
              disabled={!canCompare}
              className="rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {canCompare ? "Compare Side-by-Side" : "Select 1 more"}
            </button>
          </div>
        </div>
      </div>

      {/* Comparison Modal */}
      {isModalOpen && canCompare && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="compare-modal-heading"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              closeModal();
            }
          }}
        >
          <div className="flex max-h-[88vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950 shadow-2xl">
            <div className="flex items-center justify-between gap-4 border-b border-zinc-800 px-5 py-4">
              <div>
                <h2
                  id="compare-modal-heading"
                  className="text-base font-semibold text-white"
                >
                  Side-by-Side Tool Comparison
                </h2>
                <p className="mt-0.5 text-xs text-zinc-400">
                  Compare pricing, architecture, BYOK/local support, and trust
                  signals across {items.length} tools.
                </p>
              </div>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close comparison dialog"
                className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-300 transition-colors hover:border-zinc-700 hover:text-white"
              >
                Close
              </button>
            </div>

            <div className="overflow-auto p-5">
              <table className="w-full min-w-[560px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-zinc-800">
                    <th className="w-36 py-3 pr-4 font-semibold uppercase tracking-wider text-zinc-400">
                      Attribute
                    </th>
                    {items.map(({ update }) => (
                      <th
                        key={update.id}
                        className="px-3 py-3 align-top font-semibold text-white"
                      >
                        <div className="space-y-1">
                          <Link
                            href={`/tools/${update.id}`}
                            onClick={closeModal}
                            className="text-sm font-semibold text-white hover:text-indigo-300"
                          >
                            {update.title}
                          </Link>
                          {update.tagline && (
                            <p className="text-[11px] font-normal text-zinc-400">
                              {update.tagline}
                            </p>
                          )}
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/70">
                  {comparisonRows.map((row) => (
                    <tr key={row.label}>
                      <th className="py-2.5 pr-4 font-medium text-zinc-400">
                        {row.label}
                      </th>
                      {items.map((entry) => (
                        <td
                          key={entry.update.id}
                          className="px-3 py-2.5 text-zinc-200"
                        >
                          {row.render(entry)}
                        </td>
                      ))}
                    </tr>
                  ))}
                  <tr>
                    <th className="py-3 pr-4 font-medium text-zinc-400">
                      Links
                    </th>
                    {items.map(({ update }) => (
                      <td key={update.id} className="px-3 py-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <a
                            href={getPrimaryToolUrl(update)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center rounded-lg bg-indigo-600 px-2.5 py-1.5 text-[11px] font-medium text-white hover:bg-indigo-500"
                          >
                            Try Tool ↗
                          </a>
                          <Link
                            href={`/tools/${update.id}`}
                            onClick={closeModal}
                            className="inline-flex items-center rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-[11px] font-medium text-zinc-200 hover:border-zinc-700"
                          >
                            Details
                          </Link>
                        </div>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

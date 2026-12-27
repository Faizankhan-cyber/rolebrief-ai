"use client";

import { useEffect, useState, useTransition, type FormEvent } from "react";
import { submitToolLaunch } from "@/app/dashboard/actions";
import {
  PRICING_TIERS,
  PRICING_TIER_LABELS,
  TOOL_STREAMS,
  TOOL_STREAM_LABELS,
  type PricingTier,
  type ToolStream,
} from "@/lib/tool-meta";
import type { ToolSubmission, ToolSubmissionStatus } from "@/types/database";

export type SubmitToolModalProps = {
  recentSubmissions?: ToolSubmission[];
};

const SUBMITTABLE_PRICING = PRICING_TIERS.filter((tier) => tier !== "unknown");

const STATUS_BADGE_STYLES: Record<ToolSubmissionStatus, string> = {
  pending: "border-amber-500/35 bg-amber-500/10 text-amber-200",
  approved: "border-emerald-500/35 bg-emerald-500/10 text-emerald-200",
  rejected: "border-rose-500/35 bg-rose-500/10 text-rose-200",
};

function isTypingTarget(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  if (!el) return false;
  return (
    el.tagName === "INPUT" ||
    el.tagName === "TEXTAREA" ||
    el.tagName === "SELECT" ||
    el.isContentEditable
  );
}

export function SubmitToolModal({
  recentSubmissions = [],
}: SubmitToolModalProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const [toolName, setToolName] = useState("");
  const [toolUrl, setToolUrl] = useState("");
  const [repoUrl, setRepoUrl] = useState("");
  const [tagline, setTagline] = useState("");
  const [stream, setStream] = useState<ToolStream>("dev_tools");
  const [pricingTier, setPricingTier] = useState<PricingTier>("open_source");
  const [supportsByok, setSupportsByok] = useState(false);
  const [supportsLocal, setSupportsLocal] = useState(false);
  const [notes, setNotes] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key === "Escape" && isOpen) {
        event.preventDefault();
        setIsOpen(false);
        return;
      }
      if (!isOpen && !isTypingTarget(event.target) && event.key === "n") {
        event.preventDefault();
        setIsOpen(true);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  function resetForm() {
    setToolName("");
    setToolUrl("");
    setRepoUrl("");
    setTagline("");
    setStream("dev_tools");
    setPricingTier("open_source");
    setSupportsByok(false);
    setSupportsLocal(false);
    setNotes("");
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    startTransition(async () => {
      try {
        const result = await submitToolLaunch({
          toolName,
          toolUrl,
          repoUrl,
          tagline,
          stream,
          pricingTier,
          supportsByok,
          supportsLocal,
          notes,
        });

        if (result.error) {
          setErrorMessage(result.error);
          return;
        }

        setSuccessMessage(
          `Submitted "${toolName.trim()}" to the review queue.`
        );
        resetForm();
      } catch {
        setErrorMessage("Couldn't submit tool right now. Please try again.");
      }
    });
  }

  const inputClasses =
    "mt-1 w-full rounded-xl border border-zinc-800 bg-zinc-900/90 px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 transition-colors hover:border-zinc-700 focus-visible:border-indigo-500/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500";

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setErrorMessage(null);
          setSuccessMessage(null);
          setIsOpen(true);
        }}
        title="Submit an AI tool launch (shortcut: n)"
        className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          className="h-3.5 w-3.5 shrink-0"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M10 4.5v11M4.5 10h11"
          />
        </svg>
        <span>Submit Tool</span>
      </button>

      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="submit-tool-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setIsOpen(false);
            }
          }}
        >
          <div className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950 shadow-2xl">
            <div className="flex items-center justify-between gap-4 border-b border-zinc-800 px-5 py-4">
              <div>
                <h2
                  id="submit-tool-modal-title"
                  className="text-sm font-semibold text-white"
                >
                  Submit an AI Tool Launch
                </h2>
                <p className="mt-0.5 text-xs text-zinc-400">
                  Suggest a newly shipped AI tool, CLI, or open-source drop for
                  RoleBrief.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-xs font-medium text-zinc-300 hover:border-zinc-700 hover:text-white"
              >
                Close
              </button>
            </div>

            <div className="overflow-y-auto p-5 space-y-5">
              {errorMessage && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-500/35 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300"
                >
                  {errorMessage}
                </div>
              )}

              {successMessage && (
                <div
                  role="status"
                  className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-200"
                >
                  {successMessage}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-3.5">
                <div>
                  <label
                    htmlFor="submit-tool-name"
                    className="block text-xs font-medium text-zinc-300"
                  >
                    Tool Name *
                  </label>
                  <input
                    id="submit-tool-name"
                    type="text"
                    required
                    minLength={2}
                    maxLength={120}
                    value={toolName}
                    onChange={(event) => setToolName(event.target.value)}
                    placeholder="e.g., PatchPilot CLI"
                    className={inputClasses}
                  />
                </div>

                <div>
                  <label
                    htmlFor="submit-tool-url"
                    className="block text-xs font-medium text-zinc-300"
                  >
                    Direct Tool URL *
                  </label>
                  <input
                    id="submit-tool-url"
                    type="url"
                    required
                    value={toolUrl}
                    onChange={(event) => setToolUrl(event.target.value)}
                    placeholder="https://example.dev"
                    className={inputClasses}
                  />
                </div>

                <div>
                  <label
                    htmlFor="submit-repo-url"
                    className="block text-xs font-medium text-zinc-300"
                  >
                    GitHub / Source Repo URL (optional)
                  </label>
                  <input
                    id="submit-repo-url"
                    type="url"
                    value={repoUrl}
                    onChange={(event) => setRepoUrl(event.target.value)}
                    placeholder="https://github.com/org/repo"
                    className={inputClasses}
                  />
                </div>

                <div>
                  <label
                    htmlFor="submit-tagline"
                    className="block text-xs font-medium text-zinc-300"
                  >
                    One-line Tagline *
                  </label>
                  <input
                    id="submit-tagline"
                    type="text"
                    required
                    minLength={6}
                    maxLength={200}
                    value={tagline}
                    onChange={(event) => setTagline(event.target.value)}
                    placeholder="Factual 1-line description of what it does"
                    className={inputClasses}
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="submit-stream"
                      className="block text-xs font-medium text-zinc-300"
                    >
                      Stream
                    </label>
                    <select
                      id="submit-stream"
                      value={stream}
                      onChange={(event) =>
                        setStream(event.target.value as ToolStream)
                      }
                      className={inputClasses}
                    >
                      {TOOL_STREAMS.map((item) => (
                        <option
                          key={item}
                          value={item}
                          className="bg-zinc-950 text-zinc-100"
                        >
                          {TOOL_STREAM_LABELS[item]}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="submit-pricing"
                      className="block text-xs font-medium text-zinc-300"
                    >
                      Pricing Tier
                    </label>
                    <select
                      id="submit-pricing"
                      value={pricingTier}
                      onChange={(event) =>
                        setPricingTier(event.target.value as PricingTier)
                      }
                      className={inputClasses}
                    >
                      {SUBMITTABLE_PRICING.map((tier) => (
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
                </div>

                <div className="flex flex-wrap items-center gap-4 pt-1">
                  <label className="inline-flex items-center gap-2 text-xs text-zinc-300">
                    <input
                      type="checkbox"
                      checked={supportsByok}
                      onChange={(event) =>
                        setSupportsByok(event.target.checked)
                      }
                      className="h-4 w-4 rounded border-zinc-700 bg-zinc-900 accent-indigo-500"
                    />
                    <span>Supports BYOK</span>
                  </label>

                  <label className="inline-flex items-center gap-2 text-xs text-zinc-300">
                    <input
                      type="checkbox"
                      checked={supportsLocal}
                      onChange={(event) =>
                        setSupportsLocal(event.target.checked)
                      }
                      className="h-4 w-4 rounded border-zinc-700 bg-zinc-900 accent-emerald-500"
                    />
                    <span>Runs Locally</span>
                  </label>
                </div>

                <div>
                  <label
                    htmlFor="submit-notes"
                    className="block text-xs font-medium text-zinc-300"
                  >
                    Why it stands out / benchmark note (optional)
                  </label>
                  <textarea
                    id="submit-notes"
                    rows={2}
                    maxLength={500}
                    value={notes}
                    onChange={(event) => setNotes(event.target.value)}
                    placeholder="Optional test prompt, model details, or why engineers should try it..."
                    className={inputClasses}
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    className="rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2 text-xs font-medium text-zinc-300 hover:border-zinc-700 hover:text-white"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isPending}
                    className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isPending ? "Submitting..." : "Submit for Review"}
                  </button>
                </div>
              </form>

              {recentSubmissions.length > 0 && (
                <div className="border-t border-zinc-800/80 pt-4">
                  <h3 className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                    Your Recent Submissions
                  </h3>
                  <ul className="mt-2.5 space-y-2">
                    {recentSubmissions.slice(0, 4).map((sub) => (
                      <li
                        key={sub.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-zinc-800/80 bg-zinc-900/50 px-3 py-2 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium text-zinc-200">
                            {sub.tool_name}
                          </p>
                          <p className="truncate text-[11px] text-zinc-500">
                            {sub.tool_url}
                          </p>
                        </div>
                        <span
                          className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-medium capitalize ${STATUS_BADGE_STYLES[sub.status]}`}
                        >
                          {sub.status}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

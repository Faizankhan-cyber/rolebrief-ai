"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

const SHORTCUTS = [
  { key: "/", description: "Focus tool search input" },
  { key: "Esc", description: "Clear search or close active dialog" },
  { key: "1", description: "Switch to All Streams" },
  { key: "2", description: "Switch to Developer Tools & APIs" },
  { key: "3", description: "Switch to AI Agents" },
  { key: "4", description: "Switch to Study & Productivity" },
  { key: "s", description: "Toggle Saved Stack view" },
  { key: "n", description: "Open Submit Tool modal" },
  { key: "?", description: "Show or hide this shortcuts panel" },
];

function isTypingTarget(target: EventTarget | null): boolean {
  const element = target as HTMLElement | null;
  if (!element) return false;
  const tagName = element.tagName;
  return (
    tagName === "INPUT" ||
    tagName === "TEXTAREA" ||
    tagName === "SELECT" ||
    element.isContentEditable
  );
}

export function KeyboardShortcutsModal() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    function navigateWithPatch(patch: {
      stream?: string | null;
      toggleSaved?: boolean;
    }) {
      const params = new URLSearchParams(searchParams.toString());

      if (patch.stream !== undefined) {
        if (patch.stream) {
          params.set("stream", patch.stream);
        } else {
          params.delete("stream");
        }
      }

      if (patch.toggleSaved) {
        if (params.get("view") === "saved") {
          params.delete("view");
        } else {
          params.set("view", "saved");
        }
      }

      const qs = params.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }

      if (event.key === "Escape" && isOpen) {
        event.preventDefault();
        setIsOpen(false);
        return;
      }

      if (isTypingTarget(event.target)) {
        return;
      }

      if (event.key === "?") {
        event.preventDefault();
        setIsOpen((prev) => !prev);
        return;
      }

      if (isOpen) return;

      switch (event.key) {
        case "1":
          event.preventDefault();
          navigateWithPatch({ stream: null });
          break;
        case "2":
          event.preventDefault();
          navigateWithPatch({ stream: "dev_tools" });
          break;
        case "3":
          event.preventDefault();
          navigateWithPatch({ stream: "ai_agents" });
          break;
        case "4":
          event.preventDefault();
          navigateWithPatch({ stream: "study_productivity" });
          break;
        case "s":
        case "S":
          event.preventDefault();
          navigateWithPatch({ toggleSaved: true });
          break;
        default:
          break;
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, pathname, router, searchParams]);

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label="Open keyboard shortcuts"
        title="Keyboard shortcuts (?)"
        className="inline-flex items-center gap-1.5 rounded-full border border-zinc-800 bg-zinc-900/80 px-2.5 py-1 text-[11px] font-medium text-zinc-400 transition-colors hover:border-zinc-700 hover:text-zinc-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
      >
        <span>Shortcuts</span>
        <kbd className="rounded border border-zinc-700/80 bg-zinc-950 px-1 py-0.5 font-mono text-[10px] leading-none text-zinc-300">
          ?
        </kbd>
      </button>

      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="shortcuts-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setIsOpen(false);
            }
          }}
        >
          <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-950 p-5 shadow-2xl">
            <div className="flex items-center justify-between gap-4 border-b border-zinc-800 pb-3.5">
              <div>
                <h2
                  id="shortcuts-modal-title"
                  className="text-sm font-semibold text-white"
                >
                  Keyboard Shortcuts
                </h2>
                <p className="mt-0.5 text-xs text-zinc-400">
                  Navigate streams and search without leaving the keyboard.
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

            <ul className="mt-4 divide-y divide-zinc-800/70">
              {SHORTCUTS.map((shortcut) => (
                <li
                  key={shortcut.key}
                  className="flex items-center justify-between gap-4 py-2.5 text-xs"
                >
                  <span className="text-zinc-300">{shortcut.description}</span>
                  <kbd className="shrink-0 rounded-md border border-zinc-700 bg-zinc-900 px-2 py-0.5 font-mono text-[11px] font-semibold text-zinc-200">
                    {shortcut.key}
                  </kbd>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </>
  );
}

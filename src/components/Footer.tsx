import Link from "next/link";
import { Logo } from "@/components/Logo";

export function Footer() {
  return (
    <footer className="border-t border-zinc-800/80 bg-zinc-950">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-4 py-5 text-xs text-zinc-400 sm:px-6">
        <div className="flex items-center gap-3">
          <Logo size="sm" className="opacity-90" />
          <span className="hidden text-zinc-500 sm:inline">
            Daily AI tool launches by role
          </span>
        </div>

        <nav aria-label="Footer" className="flex items-center gap-4">
          <Link
            href="/dashboard"
            className="rounded text-zinc-400 transition-colors hover:text-zinc-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950"
          >
            Tool Radar
          </Link>
          <a
            href="https://github.com/Faizankhan-cyber/rolebrief-ai"
            target="_blank"
            rel="noopener noreferrer"
            className="rounded text-zinc-400 transition-colors hover:text-zinc-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950"
          >
            GitHub
          </a>
        </nav>
      </div>
    </footer>
  );
}

import Link from "next/link";

export default function ToolNotFound() {
  return (
    <main className="relative flex flex-1 flex-col items-center justify-center bg-zinc-950 px-4 py-16 text-zinc-50 sm:px-6">
      <div className="mx-auto max-w-md rounded-2xl border border-zinc-800/80 bg-zinc-900/45 p-8 text-center">
        <span className="inline-flex items-center rounded-full border border-zinc-800 bg-zinc-950 px-3 py-1 text-xs font-medium text-zinc-400">
          404 · Tool Not Found
        </span>
        <h1 className="mt-4 text-xl font-semibold text-white">
          We couldn&apos;t find that AI tool launch
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-zinc-400">
          The link may be outdated or the launch record may have been removed.
        </p>
        <div className="mt-6">
          <Link
            href="/dashboard"
            className="inline-flex min-h-10 items-center justify-center rounded-xl bg-indigo-600 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-indigo-500"
          >
            Back to Tool Radar
          </Link>
        </div>
      </div>
    </main>
  );
}

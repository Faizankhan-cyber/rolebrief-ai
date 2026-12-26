export default function ToolDetailLoading() {
  return (
    <main className="relative flex flex-1 flex-col overflow-hidden bg-zinc-950 px-4 py-10 text-zinc-50 sm:px-6 sm:py-16">
      <div
        role="status"
        aria-label="Loading tool details"
        className="relative z-10 mx-auto w-full max-w-4xl animate-pulse space-y-6"
      >
        <div className="h-4 w-48 rounded bg-zinc-800/70" />
        <div className="space-y-5 rounded-2xl border border-zinc-800/80 bg-zinc-900/45 p-6 sm:p-8">
          <div className="flex gap-2">
            <div className="h-5 w-24 rounded-full bg-zinc-800/80" />
            <div className="h-5 w-32 rounded-full bg-zinc-800/60" />
          </div>
          <div className="h-8 w-2/3 rounded-lg bg-zinc-800/80" />
          <div className="h-4 w-5/6 rounded bg-zinc-800/60" />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div
                key={i}
                className="h-16 rounded-xl border border-zinc-800/70 bg-zinc-950/60"
              />
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}

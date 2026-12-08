import Link from "next/link";
import { SUPPORTED_ROLES, getRoleAccent } from "@/lib/roles";

const HOW_IT_WORKS = [
  {
    title: "1. Pick Your Role",
    description:
      "Choose the role that matches your work so every update is filtered for relevance.",
  },
  {
    title: "2. Daily Automated Curation",
    description:
      "An automated pipeline gathers AI releases and tooling shifts, tagging each item by role.",
  },
  {
    title: "3. Actionable Briefings",
    description:
      "Read concise, practical summaries without sifting through noisy feeds.",
  },
];

export default function Home() {
  return (
    <main className="relative flex flex-1 flex-col items-center justify-center overflow-hidden bg-zinc-950 px-6 py-20 text-zinc-50 sm:py-24">
      {/* Subtle ambient background glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/3 left-1/2 -z-0 h-[420px] w-[640px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-indigo-500/10 blur-3xl"
      />

      <div className="relative z-10 flex w-full max-w-5xl flex-col items-center text-center">
        {/* Hero */}
        <div className="flex max-w-2xl flex-col items-center">
          <span className="mb-6 inline-flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-900/80 px-3.5 py-1.5 text-xs font-medium tracking-wide text-zinc-300 shadow-sm backdrop-blur-sm">
            <span className="h-2 w-2 rounded-full bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.6)]" />
            In Development
          </span>

          <h1 className="text-4xl font-semibold tracking-tight text-white sm:text-6xl">
            RoleBrief
          </h1>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-zinc-400 sm:text-lg">
            Signal without the noise. Concise AI releases, tooling shifts, and
            practical takeaways tailored to your role.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/login"
              className="inline-flex items-center justify-center rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950"
            >
              Get Started
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900/80 px-5 py-2.5 text-sm font-medium text-zinc-200 transition-colors hover:border-zinc-700 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950"
            >
              Try Interactive Preview
            </Link>
          </div>
        </div>

        {/* Supported Roles */}
        <section aria-labelledby="supported-roles-heading" className="mt-16 w-full">
          <h2
            id="supported-roles-heading"
            className="text-xs font-medium uppercase tracking-widest text-zinc-400"
          >
            Supported Roles
          </h2>
          <div className="mt-5 grid grid-cols-1 gap-4 text-left sm:grid-cols-2 lg:grid-cols-3">
            {SUPPORTED_ROLES.map((role) => {
              const accent = getRoleAccent(role.id);

              return (
                <Link
                  key={role.id}
                  href={`/dashboard?role=${role.id}`}
                  className={`flex flex-col justify-between rounded-2xl border border-zinc-800/80 bg-zinc-900/40 p-5 backdrop-blur-sm transition-colors hover:bg-zinc-900/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950 ${accent.cardHover}`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        aria-hidden="true"
                        className={`h-2 w-2 rounded-full ${accent.dot}`}
                      />
                      <h3 className="text-sm font-semibold text-white">
                        {role.label}
                      </h3>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
                      {role.description}
                    </p>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {role.focusAreas.map((area) => (
                      <span
                        key={area}
                        className="rounded-full border border-zinc-800 bg-zinc-950/70 px-2.5 py-0.5 text-[11px] font-medium text-zinc-300"
                      >
                        {area}
                      </span>
                    ))}
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* How It Works */}
        <section aria-labelledby="how-it-works-heading" className="mt-16 w-full">
          <h2
            id="how-it-works-heading"
            className="text-xs font-medium uppercase tracking-widest text-zinc-400"
          >
            How It Works
          </h2>
          <div className="mt-5 grid grid-cols-1 gap-4 text-left sm:grid-cols-3">
            {HOW_IT_WORKS.map((step) => (
              <div
                key={step.title}
                className="rounded-2xl border border-zinc-800/80 bg-zinc-900/40 p-6 backdrop-blur-sm"
              >
                <h3 className="text-sm font-semibold text-white">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}

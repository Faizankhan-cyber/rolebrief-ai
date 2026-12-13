import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { SUPPORTED_ROLES, getRoleAccent } from "@/lib/roles";
import { createClient } from "@/lib/supabase/server";

const LIVE_FEATURES = [
  {
    title: "Daily AI Briefings",
    description:
      "An automated daily pipeline pulls engineering, cloud, and security feeds and summarizes what changed, why it matters, and concrete action items with Gemini.",
  },
  {
    title: "Tailored to Your Role",
    description:
      "Pick your default role—Cloud Engineer, Security Analyst, Software Developer, Data / AI Engineer, Product Manager, or Student—and switch views anytime with URL-synced filters.",
  },
  {
    title: "Save, Search & Filter",
    description:
      "Bookmark key updates to your Saved Briefings tab, and filter your feed or saved items instantly by keyword or source.",
  },
  {
    title: "Built for Signal & Security",
    description:
      "One-click GitHub OAuth paired with Supabase Row Level Security keeps your role preferences and bookmarks strictly scoped to your account.",
  },
];

const HOW_IT_WORKS = [
  {
    title: "1. Sign In & Pick Your Role",
    description:
      "Authenticate with GitHub in one click and set your default role so your dashboard opens straight to relevant briefings.",
  },
  {
    title: "2. Daily Automated Curation",
    description:
      "Our scheduled GitHub Actions pipeline ingests trusted tech, cloud, and security RSS feeds and distills each update with Gemini.",
  },
  {
    title: "3. Filter, Search & Bookmark",
    description:
      "Narrow updates by role, keyword, or source, and save high-signal briefings to revisit anytime in your Saved tab.",
  },
];

function HeroActionsContent({ isAuthenticated }: { isAuthenticated: boolean }) {
  if (isAuthenticated) {
    return (
      <div className="mt-8 flex w-full flex-col items-stretch justify-center gap-3 sm:w-auto sm:flex-row sm:items-center">
        <Link
          href="/dashboard"
          className="inline-flex min-h-11 items-center justify-center rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950"
        >
          Open Dashboard
        </Link>
        <Link
          href="/dashboard?view=saved"
          className="inline-flex min-h-11 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900/80 px-5 py-2.5 text-sm font-medium text-zinc-200 transition-colors hover:border-zinc-700 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950"
        >
          Saved Briefings
        </Link>
      </div>
    );
  }

  return (
    <div className="mt-8 flex w-full flex-col items-stretch justify-center gap-3 sm:w-auto sm:flex-row sm:items-center">
      <Link
        href="/login"
        className="inline-flex min-h-11 items-center justify-center rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950"
      >
        Sign in with GitHub
      </Link>
      <Link
        href="/dashboard"
        className="inline-flex min-h-11 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900/80 px-5 py-2.5 text-sm font-medium text-zinc-200 transition-colors hover:border-zinc-700 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950"
      >
        Try Interactive Preview
      </Link>
    </div>
  );
}

async function HeroActions() {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return <HeroActionsContent isAuthenticated={Boolean(user)} />;
}

export default function Home() {
  return (
    <main className="relative flex flex-1 flex-col items-center justify-center overflow-hidden bg-zinc-950 px-4 py-16 text-zinc-50 sm:px-6 sm:py-24">
      {/* Subtle ambient background glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/3 left-1/2 -z-0 h-[420px] w-[640px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-indigo-500/10 blur-3xl"
      />

      <div className="relative z-10 flex w-full max-w-5xl min-w-0 flex-col items-center text-center">
        {/* Hero */}
        <div className="flex w-full max-w-2xl flex-col items-center">
          <span className="mb-6 inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1.5 text-xs font-medium tracking-wide text-emerald-300 shadow-sm backdrop-blur-sm">
            <span
              aria-hidden="true"
              className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.6)]"
            />
            Daily AI-Curated Briefings
          </span>

          <h1 className="text-4xl font-semibold tracking-tight text-white sm:text-6xl">
            RoleBrief
          </h1>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-zinc-400 sm:text-lg">
            Signal without the noise. Daily Gemini-curated tech, cloud, and
            cybersecurity briefings tailored to your engineering role.
          </p>

          <Suspense fallback={<HeroActionsContent isAuthenticated={false} />}>
            <HeroActions />
          </Suspense>
        </div>

        {/* Live v1 Features */}
        <section
          aria-labelledby="features-heading"
          className="mt-16 w-full min-w-0"
        >
          <h2
            id="features-heading"
            className="text-xs font-medium uppercase tracking-widest text-zinc-400"
          >
            Built for Focused Reading
          </h2>
          <div className="mt-5 grid grid-cols-1 gap-4 text-left sm:grid-cols-2">
            {LIVE_FEATURES.map((feature) => (
              <div
                key={feature.title}
                className="min-w-0 rounded-2xl border border-zinc-800/80 bg-zinc-900/40 p-6 backdrop-blur-sm"
              >
                <h3 className="text-sm font-semibold text-white">
                  {feature.title}
                </h3>
                <p className="mt-2 break-words text-sm leading-relaxed text-zinc-400">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Supported Roles */}
        <section
          aria-labelledby="supported-roles-heading"
          className="mt-16 w-full min-w-0"
        >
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
                  className={`flex min-w-0 flex-col justify-between rounded-2xl border border-zinc-800/80 bg-zinc-900/40 p-5 backdrop-blur-sm transition-colors hover:bg-zinc-900/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950 ${accent.cardHover}`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        aria-hidden="true"
                        className={`h-2 w-2 shrink-0 rounded-full ${accent.dot}`}
                      />
                      <h3 className="text-sm font-semibold text-white">
                        {role.label}
                      </h3>
                    </div>
                    <p className="mt-1.5 break-words text-xs leading-relaxed text-zinc-400">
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
        <section
          aria-labelledby="how-it-works-heading"
          className="mt-16 w-full min-w-0"
        >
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
                className="min-w-0 rounded-2xl border border-zinc-800/80 bg-zinc-900/40 p-6 backdrop-blur-sm"
              >
                <h3 className="text-sm font-semibold text-white">
                  {step.title}
                </h3>
                <p className="mt-2 break-words text-sm leading-relaxed text-zinc-400">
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

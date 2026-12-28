import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { SUPPORTED_ROLES, getRoleAccent } from "@/lib/roles";
import { createClient } from "@/lib/supabase/server";
import { TOOL_STREAMS, TOOL_STREAM_LABELS, type ToolStream } from "@/lib/tool-meta";

const STREAM_DESCRIPTIONS: Record<ToolStream, string> = {
  dev_tools:
    "CLIs, SDKs, eval runners, and cloud-native utilities with verified pricing and open-source signals.",
  ai_agents:
    "Repo-scoped coding agents, workflow orchestrators, and MCP tooling vetted for real-world utility.",
  study_productivity:
    "Local-first tutors, research synthesizers, and design-to-spec companions built for daily output.",
};

const TRUST_PILLARS = [
  {
    title: "Anti-Wrapper & Architecture Transparency",
    description:
      "Every launch is tagged as Native Model, Open Source, or API Wrapper—with one-click toggles to hide thin wrappers or filter for BYOK and Local / Offline support.",
  },
  {
    title: "Honest Pricing & Dead Tool Monitor",
    description:
      "Separate genuinely Free, Free API Tier, Open Source, Freemium, and Paid tools at a glance, backed by automated URL reachability and 90-day staleness checks.",
  },
  {
    title: "Side-by-Side Output Previews",
    description:
      "Inspect standardized benchmark prompts and verified outputs directly inside tool cards—and compare up to three launches side by side before adopting them.",
  },
  {
    title: "Community Upvotes & Saved Stack",
    description:
      "Upvote standout daily launches with optimistic counters, bookmark tools to your personal stack, export to Markdown or JSON, and keep data scoped via Supabase RLS.",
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
          Saved Stack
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
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/4 left-1/2 -z-0 h-[420px] w-[640px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-indigo-500/10 blur-3xl"
      />

      <div className="relative z-10 flex w-full max-w-5xl min-w-0 flex-col items-center text-center">
        {/* Hero */}
        <div className="flex w-full max-w-2xl flex-col items-center">
          <h1 className="text-balance text-4xl font-semibold tracking-tight text-white sm:text-6xl">
            Daily AI Tool Launches, Filtered by Role
          </h1>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-zinc-300 sm:text-lg">
            Skip generic AI hype. Discover newly shipped tools, open-source
            drops, and major releases vetted with Wrapper vs. Native tags,
            Free API / BYOK / Local filters, side-by-side output previews, and
            live link monitoring.
          </p>

          <Suspense fallback={<HeroActionsContent isAuthenticated={false} />}>
            <HeroActions />
          </Suspense>
        </div>

        {/* 3 Niche Streams */}
        <section
          aria-labelledby="streams-heading"
          className="mt-20 w-full min-w-0 text-left"
        >
          <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
            <h2
              id="streams-heading"
              className="text-lg font-semibold tracking-tight text-white"
            >
              Three Focused Launch Streams
            </h2>
            <p className="text-xs text-zinc-400">
              Jump straight into a stream in your dashboard.
            </p>
          </div>
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
            {TOOL_STREAMS.map((stream) => (
              <Link
                key={stream}
                href={`/dashboard?stream=${stream}`}
                className="group flex min-w-0 flex-col justify-between rounded-2xl border border-zinc-800/80 bg-zinc-900/45 p-6 transition-colors hover:border-indigo-500/45 hover:bg-zinc-900/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950"
              >
                <div>
                  <h3 className="text-sm font-semibold text-white group-hover:text-indigo-200">
                    {TOOL_STREAM_LABELS[stream]}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                    {STREAM_DESCRIPTIONS[stream]}
                  </p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-indigo-300">
                  <span>Explore stream</span>
                  <span aria-hidden="true">→</span>
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* Trust & Discovery Pillars */}
        <section
          aria-labelledby="trust-pillars-heading"
          className="mt-20 w-full min-w-0 text-left"
        >
          <h2
            id="trust-pillars-heading"
            className="text-lg font-semibold tracking-tight text-white"
          >
            Built for Technical Trust, Not Launch Hype
          </h2>
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {TRUST_PILLARS.map((pillar) => (
              <div
                key={pillar.title}
                className="min-w-0 rounded-2xl border border-zinc-800/80 bg-zinc-900/40 p-6"
              >
                <h3 className="text-sm font-semibold text-white">
                  {pillar.title}
                </h3>
                <p className="mt-2 break-words text-sm leading-relaxed text-zinc-400">
                  {pillar.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Supported Roles */}
        <section
          aria-labelledby="supported-roles-heading"
          className="mt-20 w-full min-w-0 text-left"
        >
          <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
            <h2
              id="supported-roles-heading"
              className="text-lg font-semibold tracking-tight text-white"
            >
              Tailored to Six Engineering &amp; Product Roles
            </h2>
            <p className="text-xs text-zinc-400">
              Select a role to open its filtered launch feed.
            </p>
          </div>
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {SUPPORTED_ROLES.map((role) => {
              const accent = getRoleAccent(role.id);

              return (
                <Link
                  key={role.id}
                  href={`/dashboard?role=${role.id}`}
                  className={`flex min-w-0 flex-col justify-between rounded-2xl border border-zinc-800/80 bg-zinc-900/40 p-5 transition-colors hover:bg-zinc-900/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950 ${accent.cardHover}`}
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
      </div>
    </main>
  );
}

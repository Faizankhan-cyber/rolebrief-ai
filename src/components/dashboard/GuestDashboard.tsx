"use client";

import { useState } from "react";
import Link from "next/link";
import { SUPPORTED_ROLES } from "@/lib/roles";

type SampleBriefing = {
  title: string;
  whatChanged: string;
  whyItMatters: string;
};

const SAMPLE_BRIEFINGS: Record<string, SampleBriefing[]> = {
  "cloud-engineer": [
    {
      title: "Managed GPU Autoscaling Adds Scale-to-Zero Cold Start Caching",
      whatChanged:
        "Major cloud inference endpoints now snapshot model weights in regional NVMe tiers for sub-3s cold starts.",
      whyItMatters:
        "Cuts idle GPU spend on bursty internal AI services without keeping warm replicas running 24/7.",
    },
    {
      title: "Kubernetes Gateway API Introduces Token-Aware LLM Routing",
      whatChanged:
        "New inference extension plugins route requests based on prompt cache locality and queue depth.",
      whyItMatters:
        "Reduces tail latency and duplicate KV-cache computation across multi-replica model deployments.",
    },
    {
      title: "AIOps Alert Correlation Moves to Structured Trace Summaries",
      whatChanged:
        "Cloud observability platforms now group cascading pod failures into single root-cause incident briefs.",
      whyItMatters:
        "Shortens on-call triage by filtering out noisy downstream alerts during regional outages.",
    },
  ],
  "security-analyst": [
    {
      title: "OWASP Updates Top 10 for Agentic Tool-Calling Risks",
      whatChanged:
        "Added explicit guidance on indirect prompt injection through retrieved web pages, emails, and MCP tools.",
      whyItMatters:
        "Gives security teams a concrete checklist for sandboxing tool permissions before agents reach production.",
    },
    {
      title: "Browser-Side Prompt & Secret Scanners Gain Zero-Latency Rules",
      whatChanged:
        "Enterprise DLP extensions now detect API keys and internal schemas before prompts leave corporate endpoints.",
      whyItMatters:
        "Prevents accidental data leakage into third-party AI chat tools without blocking developer workflows.",
    },
    {
      title: "Automated SOC Triage Models Support Verifiable Query Citations",
      whatChanged:
        "Security copilots now attach exact SIEM query links and log line IDs to every incident summary.",
      whyItMatters:
        "Lets analysts audit AI-generated findings in seconds instead of trusting opaque summaries.",
    },
  ],
  "software-developer": [
    {
      title: "Next.js & Edge Runtimes Standardize Streaming Tool-Call UI Hooks",
      whatChanged:
        "Updated AI SDK primitives simplify rendering typed partial tool outputs directly in React Server Components.",
      whyItMatters:
        "Eliminates brittle custom SSE parsing when building responsive agentic interfaces.",
    },
    {
      title: "Coding Agents Adopt Repo-Scoped Sandbox Verification",
      whatChanged:
        "CLI and IDE agents now run targeted lint and unit tests automatically before proposing final diffs.",
      whyItMatters:
        "Fewer broken imports and type errors reach code review.",
    },
    {
      title: "Structured JSON Outputs Reach Near-Zero Schema Drift",
      whatChanged:
        "Latest flagship and mini models enforce strict JSON Schema constraints natively at decoding time.",
      whyItMatters:
        "Removes defensive regex parsing and retry loops from backend LLM integrations.",
    },
  ],
  "data-ai-engineer": [
    {
      title: "Hybrid BM25 + Dense Vector Retrieval Becomes Default in pgvector Stacks",
      whatChanged:
        "New indexing utilities combine lexical keyword scoring with quantized embeddings in a single SQL query.",
      whyItMatters:
        "Improves recall on exact IDs, acronyms, and domain terms where pure semantic search falls short.",
    },
    {
      title: "Small Reasoning Models Match Larger Baselines on Domain Evals",
      whatChanged:
        "Distilled 8B–14B models with test-time compute now rival 70B+ models on structured extraction benchmarks.",
      whyItMatters:
        "Drops inference cost and latency by up to 5x for high-volume batch pipelines.",
    },
    {
      title: "CI-Native Prompt & RAG Regression Suites Gain Trace Diffing",
      whatChanged:
        "Eval runners now flag retrieval vs. generation regressions separately on every pull request.",
      whyItMatters:
        "Makes it clear whether a quality drop came from chunking changes or a model swap.",
    },
  ],
  "product-manager": [
    {
      title: "Per-Action Outcome Pricing Gains Traction Over Seat Licenses",
      whatChanged:
        "Several B2B AI workflow vendors shifted from flat per-seat tiers to usage + resolved-task pricing.",
      whyItMatters:
        "Signals how buyers expect AI features to tie directly to measurable time or cost savings.",
    },
    {
      title: "Inline Approval UX Replaces Full-Auto Agent Flows",
      whatChanged:
        "Leading SaaS products are defaulting to human-in-the-loop diff previews for external actions.",
      whyItMatters:
        "Builds user trust faster and reduces costly undo/error-recovery support tickets.",
    },
    {
      title: "Mini-Tier Models Unlock Always-On Free Feature Tiers",
      whatChanged:
        "Another 40% drop in fast-tier token pricing makes real-time summarization viable for free users.",
      whyItMatters:
        "Lets teams ship AI onboarding hooks without blowing unit economics.",
    },
  ],
  student: [
    {
      title: "Open-Weight Coding & Reasoning Models Run Comfortably on 8GB Laptops",
      whatChanged:
        "New 4-bit quantized checkpoints deliver fast local autocomplete and Q&A with zero API spend.",
      whyItMatters:
        "Great for experimenting offline and building portfolio projects without rate limits.",
    },
    {
      title: "Free-Tier Cloud Sandboxes Add One-Click Postgres + Vector Extensions",
      whatChanged:
        "Starter database plans now pre-enable pgvector and auth templates out of the box.",
      whyItMatters:
        "Lets students ship full-stack RAG and auth apps in a weekend.",
    },
    {
      title: "Interactive Eval Playgrounds Open Source Benchmark Datasets",
      whatChanged:
        "Community hubs released curated starter datasets for testing prompt engineering and RAG accuracy.",
      whyItMatters:
        "Makes it easy to learn how real-world AI systems are measured beyond 'vibe checks'.",
    },
  ],
};

export function GuestDashboard() {
  const [selectedRoleId, setSelectedRoleId] = useState<string>(
    SUPPORTED_ROLES[2]?.id ?? SUPPORTED_ROLES[0].id
  );

  const activeRole =
    SUPPORTED_ROLES.find((role) => role.id === selectedRoleId) ??
    SUPPORTED_ROLES[0];
  const sampleCards = SAMPLE_BRIEFINGS[activeRole.id] ?? [];

  return (
    <div className="relative z-10 mx-auto w-full max-w-5xl space-y-10">
      {/* Guest Welcome Header */}
      <div className="flex flex-col gap-5 rounded-2xl border border-zinc-800/80 bg-zinc-900/40 p-6 backdrop-blur-sm sm:flex-row sm:items-center sm:justify-between sm:p-8">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-300">
            Preview Mode
          </span>
          <h1 className="mt-3 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            Explore RoleBrief
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-zinc-400">
            You&apos;re viewing an interactive preview of RoleBrief. Pick a role
            below to see how daily AI releases and tooling shifts are filtered
            for your workflow.
          </p>
        </div>

        <Link
          href="/login"
          className="inline-flex shrink-0 items-center justify-center rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 focus:ring-offset-zinc-950"
        >
          Sign In / Create Account
        </Link>
      </div>

      {/* Interactive Role Filter Preview */}
      <section aria-labelledby="guest-role-filter-heading" className="space-y-5">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2
              id="guest-role-filter-heading"
              className="text-sm font-semibold text-white"
            >
              Preview by Role
            </h2>
            <p className="mt-1 text-xs text-zinc-400">
              Click any role to preview sample daily briefings.
            </p>
          </div>
          <span className="text-xs text-zinc-500">
            Showing sample updates for{" "}
            <span className="font-medium text-zinc-300">{activeRole.label}</span>
          </span>
        </div>

        <div
          role="tablist"
          aria-label="Preview role filter"
          className="flex flex-wrap gap-2"
        >
          {SUPPORTED_ROLES.map((role) => {
            const isSelected = role.id === activeRole.id;

            return (
              <button
                key={role.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setSelectedRoleId(role.id)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  isSelected
                    ? "border-indigo-500 bg-indigo-500/15 text-indigo-200"
                    : "border-zinc-800 bg-zinc-900/60 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
                }`}
              >
                {role.label}
              </button>
            );
          })}
        </div>

        {/* 3 Sample AI Briefing Cards */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {sampleCards.map((card) => (
            <article
              key={card.title}
              className="flex flex-col justify-between rounded-2xl border border-zinc-800/80 bg-zinc-900/40 p-5 backdrop-blur-sm"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-0.5 text-[11px] font-medium text-indigo-300">
                    {activeRole.label}
                  </span>
                  <span className="rounded-full border border-zinc-800 bg-zinc-950/80 px-2 py-0.5 text-[10px] font-medium text-zinc-400">
                    Sample Preview
                  </span>
                </div>

                <h3 className="mt-4 text-sm font-semibold leading-snug text-white">
                  {card.title}
                </h3>

                <div className="mt-4 space-y-3 text-xs leading-relaxed">
                  <div>
                    <p className="font-medium uppercase tracking-wider text-zinc-500">
                      What changed
                    </p>
                    <p className="mt-1 text-zinc-300">{card.whatChanged}</p>
                  </div>
                  <div>
                    <p className="font-medium uppercase tracking-wider text-zinc-500">
                      Why it matters
                    </p>
                    <p className="mt-1 text-zinc-400">{card.whyItMatters}</p>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Bottom CTA Card */}
      <section aria-labelledby="guest-cta-heading">
        <div className="flex flex-col gap-4 rounded-2xl border border-indigo-500/25 bg-indigo-500/5 p-6 backdrop-blur-sm sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div>
            <h2
              id="guest-cta-heading"
              className="text-base font-semibold text-white"
            >
              Save your role and unlock daily automated briefings
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-zinc-400">
              Sign in with GitHub or email to store your role preference and get
              personalized AI updates in your workspace.
            </p>
          </div>

          <Link
            href="/login"
            className="inline-flex shrink-0 items-center justify-center rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-indigo-500"
          >
            Get Started
          </Link>
        </div>
      </section>
    </div>
  );
}

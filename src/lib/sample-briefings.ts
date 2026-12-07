export type SampleBriefing = {
  title: string;
  whatChanged: string;
  whyItMatters: string;
};

export const SAMPLE_BRIEFINGS: Record<string, SampleBriefing[]> = {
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

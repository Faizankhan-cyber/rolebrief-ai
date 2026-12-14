-- RoleBrief v2 Optional Local/Dev Seed Data
-- OPTIONAL: Run this in a local or dev Supabase SQL Editor to test v2 AI tool
-- launch cards, badges, and pricing/category filters. Not required in production.

insert into public.updates (
  title,
  tagline,
  summary,
  why_it_matters,
  action_item,
  source_name,
  source_url,
  tool_url,
  roles,
  pricing_tier,
  tool_category,
  launch_type,
  published_at
)
values
  (
    'PatchPilot CLI',
    'Open-source terminal agent that turns failing CI logs into minimal PR diffs',
    'PatchPilot CLI inspects GitHub Actions failure traces, reproduces failing tests in an isolated container, and proposes targeted multi-file patches with zero cloud telemetry.',
    'Cuts triage time on flaky or broken pull requests while keeping proprietary code and credentials strictly local.',
    'Run `npx patchpilot init` on a non-production repo and benchmark it on your last three CI failures.',
    'GitHub Trending',
    'https://github.com/example-ai-tools/patchpilot-cli',
    'https://patchpilot.dev',
    array['software-developer', 'student'],
    'open_source',
    'coding',
    'open_source_drop',
    now() - interval '2 hours'
  ),
  (
    'FlowFrame Studio',
    'Generate interactive Figma-ready component states from plain product specs',
    'FlowFrame Studio converts PRDs and user stories into responsive UI wireframes complete with loading, empty, and error states that export cleanly to Figma and Tailwind.',
    'Helps product managers and engineers align on edge-case UX before sprint engineering starts.',
    'Import one upcoming feature spec and compare the generated state matrix against your current design review checklist.',
    'Product Hunt',
    'https://www.producthunt.com/posts/flowframe-studio',
    'https://flowframe.design',
    array['product-manager', 'software-developer'],
    'freemium',
    'design',
    'new_tool',
    now() - interval '4 hours'
  ),
  (
    'KubeWhisper',
    'Natural-language Kubernetes cost and crashloop diagnostics for clusters',
    'KubeWhisper connects read-only to your kubeconfig to explain OOMKills, idle GPU nodes, and autoscaler thrashing with copy-pasteable helm and kubectl fixes.',
    'Speeds up incident response and surfaces wasted GPU compute without installing heavy in-cluster agents.',
    'Connect KubeWhisper in read-only mode against a staging cluster to audit underutilized node pools.',
    'Show HN',
    'https://news.ycombinator.com/item?id=42091001',
    'https://kubewhisper.io',
    array['cloud-engineer'],
    'free',
    'cloud_devops',
    'new_tool',
    now() - interval '6 hours'
  ),
  (
    'PromptShield 3.0',
    'Real-time prompt injection firewall and PII redaction proxy for LLM APIs',
    'PromptShield 3.0 adds sub-15ms streaming guardrails, tool-call policy enforcement, and SOC 2 audit logs across OpenAI, Anthropic, and Gemini endpoints.',
    'Gives security teams a single enforcement point to block indirect prompt injection and accidental secret leakage before production rollout.',
    'Route a staging AI endpoint through PromptShield 3.0 and run your red-team prompt injection suite against it.',
    'Product Hunt',
    'https://www.producthunt.com/posts/promptshield-3',
    'https://promptshield.security',
    array['security-analyst', 'cloud-engineer'],
    'paid',
    'security',
    'major_release',
    now() - interval '9 hours'
  ),
  (
    'EvalBench Lite',
    'Local-first LLM evaluation runner with diffable prompt regression reports',
    'EvalBench Lite runs deterministic golden datasets and LLM-as-judge rubrics from a single YAML file, outputting side-by-side latency, cost, and accuracy diffs in CI.',
    'Removes guesswork when swapping models or editing system prompts for RAG and structured-extraction pipelines.',
    'Add 20 representative production queries to an EvalBench YAML suite and gate your next prompt change on it.',
    'GitHub Trending',
    'https://github.com/example-ai-tools/evalbench-lite',
    'https://evalbench.org',
    array['data-ai-engineer', 'student'],
    'open_source',
    'data_ai',
    'open_source_drop',
    now() - interval '12 hours'
  ),
  (
    'RelayFlow 2.0',
    'Visual AI workflow builder for Slack, Linear, and webhook automations',
    'RelayFlow 2.0 introduces human-in-the-loop approval steps, structured JSON extraction, and scheduled digest triggers for cross-functional ops workflows.',
    'Enables teams to automate repetitive triage, release notes, and stakeholder summaries without maintaining custom glue scripts.',
    'Clone the daily release-notes template and test it in a private Slack channel with your team.',
    'Show HN',
    'https://news.ycombinator.com/item?id=42091002',
    'https://relayflow.app',
    array['product-manager', 'data-ai-engineer'],
    'freemium',
    'automation',
    'major_release',
    now() - interval '16 hours'
  )
on conflict (source_url) do nothing;

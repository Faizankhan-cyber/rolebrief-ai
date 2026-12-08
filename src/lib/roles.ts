export type RoleOption = {
  id: string;
  label: string;
  description: string;
  focusAreas: string[];
};

export type RoleAccent = {
  badge: string;
  dot: string;
  cardHover: string;
  cardActive: string;
  tabActive: string;
};

export const ROLE_ACCENTS: Record<string, RoleAccent> = {
  "cloud-engineer": {
    badge: "border-sky-500/30 bg-sky-500/10 text-sky-300",
    dot: "bg-sky-400",
    cardHover: "hover:border-sky-500/45",
    cardActive: "border-sky-500 bg-sky-500/10 ring-1 ring-sky-500/40",
    tabActive: "border-sky-500 bg-sky-500/15 text-sky-200",
  },
  "security-analyst": {
    badge: "border-rose-500/30 bg-rose-500/10 text-rose-300",
    dot: "bg-rose-400",
    cardHover: "hover:border-rose-500/45",
    cardActive: "border-rose-500 bg-rose-500/10 ring-1 ring-rose-500/40",
    tabActive: "border-rose-500 bg-rose-500/15 text-rose-200",
  },
  "software-developer": {
    badge: "border-indigo-500/30 bg-indigo-500/10 text-indigo-300",
    dot: "bg-indigo-400",
    cardHover: "hover:border-indigo-500/45",
    cardActive: "border-indigo-500 bg-indigo-500/10 ring-1 ring-indigo-500/40",
    tabActive: "border-indigo-500 bg-indigo-500/15 text-indigo-200",
  },
  "data-ai-engineer": {
    badge: "border-violet-500/30 bg-violet-500/10 text-violet-300",
    dot: "bg-violet-400",
    cardHover: "hover:border-violet-500/45",
    cardActive: "border-violet-500 bg-violet-500/10 ring-1 ring-violet-500/40",
    tabActive: "border-violet-500 bg-violet-500/15 text-violet-200",
  },
  "product-manager": {
    badge: "border-amber-500/30 bg-amber-500/10 text-amber-300",
    dot: "bg-amber-400",
    cardHover: "hover:border-amber-500/45",
    cardActive: "border-amber-500 bg-amber-500/10 ring-1 ring-amber-500/40",
    tabActive: "border-amber-500 bg-amber-500/15 text-amber-200",
  },
  student: {
    badge: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
    dot: "bg-emerald-400",
    cardHover: "hover:border-emerald-500/45",
    cardActive: "border-emerald-500 bg-emerald-500/10 ring-1 ring-emerald-500/40",
    tabActive: "border-emerald-500 bg-emerald-500/15 text-emerald-200",
  },
};

export const DEFAULT_ROLE_ACCENT: RoleAccent = ROLE_ACCENTS["software-developer"];

export function getRoleAccent(roleId: string | null | undefined): RoleAccent {
  if (!roleId) return DEFAULT_ROLE_ACCENT;
  return ROLE_ACCENTS[roleId] ?? DEFAULT_ROLE_ACCENT;
}

export const SUPPORTED_ROLES: RoleOption[] = [
  {
    id: "cloud-engineer",
    label: "Cloud Engineer",
    description:
      "Track AI-assisted infrastructure, GPU workloads, and managed cloud model services.",
    focusAreas: [
      "Managed AI Infrastructure",
      "AIOps & Incident Automation",
      "GPU Cost & Scaling",
    ],
  },
  {
    id: "security-analyst",
    label: "Security Analyst",
    description:
      "Stay ahead of AI threat vectors, model governance, and automated security tooling.",
    focusAreas: [
      "LLM Security & Prompt Injection",
      "AI-Assisted Threat Detection",
      "Compliance & Data Governance",
    ],
  },
  {
    id: "software-developer",
    label: "Software Developer",
    description:
      "Follow coding assistants, agent SDKs, and practical patterns for AI-powered apps.",
    focusAreas: [
      "AI Coding Assistants",
      "Agent Frameworks & SDKs",
      "LLM APIs & Tool Calling",
    ],
  },
  {
    id: "data-ai-engineer",
    label: "Data / AI Engineer",
    description:
      "Monitor foundation model releases, evaluation benchmarks, and RAG pipeline tooling.",
    focusAreas: [
      "Model Releases & Benchmarks",
      "RAG & Vector Databases",
      "Fine-Tuning & Evals",
    ],
  },
  {
    id: "product-manager",
    label: "Product Manager",
    description:
      "Spot emerging AI UX patterns, pricing shifts, and high-impact product capabilities.",
    focusAreas: [
      "AI UX & Workflow Design",
      "Model Economics & Pricing",
      "Competitive Product Launches",
    ],
  },
  {
    id: "student",
    label: "Student",
    description:
      "Discover accessible learning resources, open-source models, and portfolio-ready AI tools.",
    focusAreas: [
      "Open-Weight Models & Sandboxes",
      "Foundational AI Concepts",
      "Free APIs & Starter Kits",
    ],
  },
];

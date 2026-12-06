export type RoleOption = {
  id: string;
  label: string;
  description: string;
  focusAreas: string[];
};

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

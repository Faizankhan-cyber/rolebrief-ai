# RoleBrief

RoleBrief is a role-based AI updates web application that curates AI model releases, tooling shifts, and workflow insights tailored to specific professional roles. It filters out noise so engineers, designers, product managers, and operators only see updates relevant to their work.

**Live:** [https://rolebrief-ai-project.vercel.app](https://rolebrief-ai-project.vercel.app)

## Tech Stack

- **Frontend & App:** Next.js (App Router), TypeScript, Tailwind CSS
- **Database & Auth:** Supabase
- **Ingestion & Processing:** Python + GitHub Actions

## Architecture Flow

```text
GitHub Actions (scheduled) -> Python ingestion & role-tagging pipeline -> Supabase (PostgreSQL) -> Next.js App Router UI
```

## Local Development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

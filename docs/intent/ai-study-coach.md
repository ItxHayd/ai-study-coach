# Statement of Intent: AI Study Coach

- **Outcome:** A full-stack AI study web app built with Vite + React + TypeScript + Tailwind + shadcn/ui, Vercel serverless `/api/*` endpoints (using `GEMINI_API_KEY` from Vercel environment variables), and a Supabase backend project (`ai-study-coach`, Auth + Postgres with RLS).
- **User:** Solo learners and readers studying self-directed material.
- **Why now:** Building V1 from scratch in `d:\CODE\Ai STUDY COUCH` with a real Supabase project and Vercel-ready architecture.
- **Success:** A reader signs in, creates a study set from pasted notes/uploaded docs/PDFs (primary source-grounded mode) or a topic, studies structured lessons, drills repetitive adaptive quizzes focused on weak concepts, completes AI-graded assignments with rubric feedback and source citations, and tracks mastery — powered by specialized, modular anti-hallucination Gemini skills.
- **Constraint:** React + Tailwind + shadcn/ui frontend; Supabase Auth + Postgres (RLS enforced on all tables); `GEMINI_API_KEY` strictly server-side in Vercel env vars; strict grounding/citation + Zod schema validation on all Gemini skills.
- **Out of scope:** Teacher/classroom management, multi-user sharing/cohorts, Stripe billing, per-user BYOK API keys, and native mobile apps.

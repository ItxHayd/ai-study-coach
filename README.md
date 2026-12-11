# AI Study Coach

A source-grounded AI study workspace for solo learners built with **React + TypeScript + Tailwind CSS v4 + shadcn/ui**, **Supabase** (Auth + Postgres with RLS), and **Vercel Serverless Functions** powered by **Google Gemini** (`@google/genai`).

## Core Study Loop
1. **Source-Grounded or Topic-Guided Study Sets**: Upload a `.pdf`, `.md`, or `.txt` file (or paste notes / enter a topic).
2. **Progressive Micro-Lessons**: Structured lessons with worked examples, key takeaways, verbatim source citations, and an automated Grounding Auditor report.
3. **Repetitive Adaptive Quizzes (SM-2)**: Mixed-format drills (`mcq`, `true_false`, `fill_blank`, `short_answer`) weighted toward weak concepts and missed questions.
4. **Rubric-Graded Assignments**: Applied tasks (`Feynman Teach-Back`, `Case Application`, `Critical Analysis`, `Problem Set`) graded criterion-by-criterion against a 100-point rubric.

## Specialized Anti-Hallucination Gemini Skills (`api/_lib/skills/`)
See [docs/gemini-skills/README.md](docs/gemini-skills/README.md) for full details on the 6 specialized skills (`concept-extractor`, `lesson-architect`, `grounding-auditor`, `quiz-master`, `answer-evaluator`, `assignment-coach`) and programmatic quote verification.

## Environment Variables
Copy `.env.example` to `.env.local` for local development and set the same variables in **Vercel Project Settings -> Environment Variables**:

- `VITE_SUPABASE_URL` — Supabase project API URL
- `VITE_SUPABASE_PUBLISHABLE_KEY` — Supabase publishable key
- `SUPABASE_URL` — Same Supabase URL for Vercel serverless functions
- `SUPABASE_PUBLISHABLE_KEY` — Same Supabase publishable key for Vercel serverless functions
- `GEMINI_API_KEY` — Server-only Gemini API key (never prefixed with `VITE_`)
- `GEMINI_MODEL` — Optional override (defaults to `gemini-2.5-flash`)

## Development & Verification
```bash
npm install
npx vercel dev       # Runs Vite frontend + /api/* Vercel serverless routes together
npm run build        # Typechecks frontend and builds production bundle
npm test             # Runs Vitest unit tests (when configured) or npx vitest run
```

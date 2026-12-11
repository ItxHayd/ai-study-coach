# Specialized Anti-Hallucination Gemini Skills

Every AI operation in **AI Study Coach** routes through a dedicated skill module in `api/_lib/skills/` with:

1. **Dual-Mode Epistemic Grounding Contract (`groundingProtocol.ts`)**:
   - `source_grounded`: Closed-world constraint. Gemini may only use `<SOURCE_MATERIAL>` and must copy verbatim `source_quote` substrings.
   - `topic_guided`: Open-world consensus instruction where quotes are strictly `null` and claims are labeled `general_knowledge`.
2. **Programmatic Substring Verification (`verifyQuoteInSource`)**:
   - Every returned `source_quote` is verified server-side against the normalized user document before saving to Supabase. Unmatched quotes are automatically downgraded from `verified` to `inferred`.
3. **Structured JSON Schemas + Zod Validation (`shared/schemas.ts` + `geminiRunner.ts`)**:
   - Enforces `responseMimeType: "application/json"`, `responseJsonSchema`, low temperatures (`0.1–0.25`), and automatic retry on schema failure.

## Skill Catalog

| Skill ID | File | Temp | Responsibility |
|---|---|---|---|
| `concept-extractor` | `conceptExtractorSkill.ts` | 0.15 | Atomizes material into testable concepts with verbatim quotes and misconception traps |
| `lesson-architect` | `lessonArchitectSkill.ts` | 0.25 | Generates progressive micro-lessons with worked examples and section citations |
| `grounding-auditor` | `groundingAuditorSkill.ts` | 0.10 | Independent adversarial audit pass verifying claims and scoring confidence |
| `quiz-master` | `quizMasterSkill.ts` | 0.25 | Generates mixed-format repetitive quizzes weighted toward weak/overdue concepts |
| `answer-evaluator` | `answerEvaluatorSkill.ts` | 0.10 | Semantically grades short-answer and fill-in-the-blank responses |
| `assignment-coach` | `assignmentCoachSkill.ts` | 0.20 | Creates applied assignments (Feynman, Case, Analysis, Problem Set) and grades against rubrics |

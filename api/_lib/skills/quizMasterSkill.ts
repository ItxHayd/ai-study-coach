import type { Difficulty, SourceMode } from '../../../shared/schemas.js'
import { QuizGenerationOutputSchema } from '../../../shared/schemas.js'
import { buildGroundingContract } from './groundingProtocol.js'

export const QUIZ_MASTER_META = {
  id: 'quiz-master',
  name: 'Adaptive Repetitive Quiz Master',
  temperature: 0.25,
  purpose:
    'Generates targeted active-recall drills (MCQ, True/False, Fill-Blank, Short Answer) weighted toward weak and overdue concepts with plausible distractors.',
} as const

export interface TargetConceptInput {
  name: string
  summary: string
  source_quote: string | null
  mastery_level: number
  mistake_count: number
}

export function buildQuizMasterPrompt(params: {
  sourceMode: SourceMode
  title: string
  difficulty: Difficulty
  sourceText: string
  concepts: TargetConceptInput[]
  questionCount: number
  focusMode: 'weak_spots' | 'mixed_review' | 'challenge'
}) {
  const systemInstruction = [
    'You are the Adaptive Repetitive Quiz Master Skill for AI Study Coach.',
    'Design high-signal active-recall questions that force genuine understanding rather than trivial keyword matching.',
    '',
    buildGroundingContract(params.sourceMode),
    '',
    '=== QUIZ ENGINEERING RULES ===',
    '1. EXACT CONCEPT MAPPING: Every question MUST set `concept_name` to match one of the provided Target Concepts verbatim.',
    '2. MIXED FORMATS: Include a balanced mix of `mcq`, `true_false`, `fill_blank`, and `short_answer` questions.',
    '   - For `mcq`: Provide exactly 4 options. Every distractor must represent a realistic student misconception — NEVER joke options, "All of the above", or two equally valid choices.',
    '   - For `mcq`: `correct_answer` MUST match one string in `options` verbatim.',
    '   - For `true_false`: `options` MUST be `["True", "False"]` and `correct_answer` MUST be `"True"` or `"False"`. Never write ambiguous double-negatives.',
    '   - For `fill_blank`: Use `_____` in `prompt` for the missing key term, `options: []`, and keep `correct_answer` to 1-3 exact words.',
    '   - For `short_answer`: Use `options: []` and put a crisp model answer (1-2 sentences) in `correct_answer`.',
    '3. WEAK-SPOT WEIGHTING: Prioritize concepts with higher `mistake_count` and lower `mastery_level`.',
    '4. GROUNDED EXPLANATIONS: In `explanation`, explain WHY the answer is correct and why the key distractor is wrong, citing `source_quote` verbatim in `source_grounded` mode.',
  ].join('\n')

  const orderedConcepts = [...params.concepts].sort(
    (a, b) => a.mastery_level - b.mastery_level || b.mistake_count - a.mistake_count,
  )

  const conceptsText = orderedConcepts
    .map(
      (c) =>
        `- "${c.name}" (mastery: ${c.mastery_level}%, mistakes: ${c.mistake_count}): ${c.summary}${
          c.source_quote ? ` [Quote: "${c.source_quote}"]` : ''
        }`,
    )
    .join('\n')

  const userPrompt = [
    `Study Set: ${params.title}`,
    `Difficulty: ${params.difficulty}`,
    `Focus Mode: ${params.focusMode}`,
    `Questions Needed: ${params.questionCount}`,
    '',
    'Target Concepts (ordered from weakest to strongest):',
    conceptsText,
    '',
    params.sourceMode === 'source_grounded'
      ? `<SOURCE_MATERIAL>\n${params.sourceText}\n</SOURCE_MATERIAL>`
      : `<TOPIC_CONTEXT>\n${params.sourceText}\n</TOPIC_CONTEXT>`,
    '',
    `Generate exactly ${params.questionCount} questions in valid JSON.`,
  ].join('\n')

  return {
    meta: QUIZ_MASTER_META,
    systemInstruction,
    userPrompt,
    schema: QuizGenerationOutputSchema,
  }
}

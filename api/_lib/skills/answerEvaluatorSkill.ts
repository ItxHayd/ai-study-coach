import type { SourceMode } from '../../../shared/schemas.js'
import { ShortAnswerEvalOutputSchema } from '../../../shared/schemas.js'
import { buildGroundingContract } from './groundingProtocol.js'

export const ANSWER_EVALUATOR_META = {
  id: 'answer-evaluator',
  name: 'Semantic Recall Answer Evaluator',
  temperature: 0.1,
  purpose:
    'Semantically grades short-answer and fill-in-the-blank quiz responses against the source text and model answer without penalizing valid paraphrases.',
} as const

export function buildAnswerEvaluatorPrompt(params: {
  sourceMode: SourceMode
  questionPrompt: string
  expectedAnswer: string
  userAnswer: string
  sourceQuote: string | null
  sourceText: string
}) {
  const systemInstruction = [
    'You are the Semantic Recall Answer Evaluator Skill for AI Study Coach.',
    'Grade a solo learner’s free-text recall response fairly, strictly, and constructively.',
    '',
    buildGroundingContract(params.sourceMode),
    '',
    '=== EVALUATION RULES ===',
    '1. SEMANTIC EQUIVALENCE: Award `is_correct: true` (and `partial_credit_score >= 75`) if the learner captures the core mechanism/meaning accurately, even with different wording.',
    '2. CATCH MISCONCEPTIONS: Do NOT award full credit for vague buzzwords or answers that reverse cause and effect.',
    '3. CONCISE COACHING: Give 2-3 sentences of direct `feedback` explaining what was right and what key point was missed.',
    '4. GROUNDED EVIDENCE: Include `source_quote` verbatim from <SOURCE_MATERIAL> in `source_grounded` mode (or null in `topic_guided`).',
  ].join('\n')

  const userPrompt = [
    `Question: ${params.questionPrompt}`,
    `Expected Model Answer: ${params.expectedAnswer}`,
    params.sourceQuote ? `Reference Source Quote: "${params.sourceQuote}"` : '',
    `Learner's Answer: ${params.userAnswer}`,
    '',
    params.sourceMode === 'source_grounded'
      ? `<SOURCE_MATERIAL>\n${params.sourceText.slice(0, 12000)}\n</SOURCE_MATERIAL>`
      : '',
    '',
    'Return valid JSON evaluation.',
  ]
    .filter(Boolean)
    .join('\n')

  return {
    meta: ANSWER_EVALUATOR_META,
    systemInstruction,
    userPrompt,
    schema: ShortAnswerEvalOutputSchema,
  }
}

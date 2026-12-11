import type { Difficulty, ExtractedConcept, SourceMode } from '../../../shared/schemas.js'
import { LessonSuiteOutputSchema } from '../../../shared/schemas.js'
import { buildGroundingContract } from './groundingProtocol.js'

export const LESSON_ARCHITECT_META = {
  id: 'lesson-architect',
  name: 'Pedagogical Lesson Architect',
  temperature: 0.25,
  purpose:
    'Transforms extracted concepts into progressive micro-lessons with worked examples, clear mental models, and per-section verbatim citations.',
} as const

export function buildLessonArchitectPrompt(params: {
  sourceMode: SourceMode
  title: string
  difficulty: Difficulty
  sourceText: string
  concepts: Pick<ExtractedConcept, 'name' | 'summary' | 'source_quote'>[]
}) {
  const systemInstruction = [
    'You are the Pedagogical Lesson Architect Skill for AI Study Coach.',
    'Design 2 to 3 progressive micro-lessons that teach a solo reader from first principles to confident application.',
    '',
    buildGroundingContract(params.sourceMode),
    '',
    '=== SKILL RULES ===',
    '1. PROGRESSIVE ORDERING: Lesson 1 covers foundational definitions/mental models; later lessons cover interactions, edge cases, and application.',
    '2. WORKED EXAMPLES: Every section MUST include a concrete `worked_example` showing how the idea applies.',
    '   - In `source_grounded` mode, base worked examples strictly on scenarios or mechanisms present in <SOURCE_MATERIAL> (or label hypothetical walkthroughs clearly as an illustrative application of the quoted rule).',
    '3. SECTION CITATIONS: In `source_grounded` mode, attach 1-2 verbatim `citations` (`quote`, `location_hint`, `grounding_status`) to every section. In `topic_guided` mode, keep `citations` as an empty array `[]` rather than inventing quotes.',
    '4. CRISP TAKEAWAYS: End each section with a one-sentence `key_takeaway` suitable for flashcard recall.',
  ].join('\n')

  const conceptList = params.concepts
    .map(
      (c, i) =>
        `${i + 1}. ${c.name}: ${c.summary}${c.source_quote ? ` [Quote: "${c.source_quote}"]` : ''}`,
    )
    .join('\n')

  const userPrompt = [
    `Study Set Title: ${params.title}`,
    `Difficulty: ${params.difficulty}`,
    '',
    'Extracted Concepts to Cover:',
    conceptList,
    '',
    params.sourceMode === 'source_grounded'
      ? `<SOURCE_MATERIAL>\n${params.sourceText}\n</SOURCE_MATERIAL>`
      : `<TOPIC_CONTEXT>\n${params.sourceText}\n</TOPIC_CONTEXT>`,
    '',
    'Generate 2 to 3 structured lessons in valid JSON.',
  ].join('\n')

  return {
    meta: LESSON_ARCHITECT_META,
    systemInstruction,
    userPrompt,
    schema: LessonSuiteOutputSchema,
  }
}

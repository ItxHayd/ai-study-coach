import type { Difficulty, SourceMode } from '../../../shared/schemas.js'
import { ConceptExtractionOutputSchema } from '../../../shared/schemas.js'
import { buildGroundingContract } from './groundingProtocol.js'

export const CONCEPT_EXTRACTOR_META = {
  id: 'concept-extractor',
  name: 'Concept Atomizer & Grounding Extractor',
  temperature: 0.15,
  purpose:
    'Decomposes source material or a study topic into atomic, testable knowledge units with verbatim source quotes and misconception traps.',
} as const

export function buildConceptExtractorPrompt(params: {
  sourceMode: SourceMode
  titleHint?: string
  sourceText: string
  difficulty: Difficulty
}) {
  const systemInstruction = [
    'You are the Concept Atomizer Skill for AI Study Coach.',
    'Your job is to extract 5 to 10 atomic, non-overlapping, testable concepts that a solo learner must master.',
    '',
    buildGroundingContract(params.sourceMode),
    '',
    '=== SKILL RULES ===',
    '1. ATOMICITY: Each concept must represent one clear mechanism, definition, principle, or rule — never bundle 3 unrelated subtopics into one vague concept.',
    '2. TESTABLE SUMMARIES: Write each summary as concrete, checkable prose (2-3 sentences max) calibrated to the target difficulty.',
    '3. MISCONCEPTION TRAP: Include `common_misconception` describing the most likely mental error a student makes on this concept.',
    '4. NO FILLER: Never invent concepts to hit a quota. If the source only supports 3-4 distinct concepts, return 3-4.',
    '5. VERBATIM QUOTES: In `source_grounded` mode, every concept must include a verbatim `source_quote` from <SOURCE_MATERIAL>.',
  ].join('\n')

  const userPrompt = [
    `Target learner level: ${params.difficulty}`,
    params.titleHint ? `Suggested title/topic: ${params.titleHint}` : '',
    '',
    params.sourceMode === 'source_grounded'
      ? `<SOURCE_MATERIAL>\n${params.sourceText}\n</SOURCE_MATERIAL>`
      : `<TOPIC_REQUEST>\n${params.sourceText}\n</TOPIC_REQUEST>`,
    '',
    'Return valid JSON matching the required schema.',
  ]
    .filter(Boolean)
    .join('\n')

  return {
    meta: CONCEPT_EXTRACTOR_META,
    systemInstruction,
    userPrompt,
    schema: ConceptExtractionOutputSchema,
  }
}

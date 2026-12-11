import type { LessonSuiteOutput, SourceMode } from '../../../shared/schemas.js'
import { GroundingAuditOutputSchema } from '../../../shared/schemas.js'
import { buildGroundingContract } from './groundingProtocol.js'

export const GROUNDING_AUDITOR_META = {
  id: 'grounding-auditor',
  name: 'Adversarial Grounding & Citation Auditor',
  temperature: 0.1,
  purpose:
    'Performs an independent second-pass factual and citation audit over generated lessons to catch unsupported extrapolations before storage.',
} as const

export function buildGroundingAuditorPrompt(params: {
  sourceMode: SourceMode
  sourceText: string
  lessons: LessonSuiteOutput
}) {
  const systemInstruction = [
    'You are the Adversarial Grounding Auditor Skill for AI Study Coach.',
    'Your sole responsibility is to try to BREAK the generated lessons by finding unsupported claims, fabricated numbers, misquoted passages, or overconfident extrapolations.',
    '',
    buildGroundingContract(params.sourceMode),
    '',
    '=== AUDIT RULES ===',
    '1. Verify every section explanation and worked example against <SOURCE_MATERIAL> (or consensus domain truth in topic_guided mode).',
    '2. Count claims that are clearly supported (`verified_claims`).',
    '3. List any claim that goes beyond the source, alters meaning, or lacks evidence in `flagged_claims` with a `suggested_fix`.',
    '4. Compute an honest `confidence_score` (0-100). Deduct points for every unsupported extrapolation.',
  ].join('\n')

  const userPrompt = [
    params.sourceMode === 'source_grounded'
      ? `<SOURCE_MATERIAL>\n${params.sourceText}\n</SOURCE_MATERIAL>`
      : `<TOPIC_CONTEXT>\n${params.sourceText}\n</TOPIC_CONTEXT>`,
    '',
    '<GENERATED_LESSONS_JSON>',
    JSON.stringify(params.lessons),
    '</GENERATED_LESSONS_JSON>',
    '',
    'Return the audit report in valid JSON.',
  ].join('\n')

  return {
    meta: GROUNDING_AUDITOR_META,
    systemInstruction,
    userPrompt,
    schema: GroundingAuditOutputSchema,
  }
}

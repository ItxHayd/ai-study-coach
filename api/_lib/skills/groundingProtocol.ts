import type { GroundingStatus, SourceMode } from '../../../shared/schemas.js'

/**
 * Shared epistemic grounding rules injected into every Gemini study skill.
 * Designed to eliminate fabricated quotes, silent extrapolation, and unsupported trivia.
 */
export function buildGroundingContract(sourceMode: SourceMode): string {
  if (sourceMode === 'source_grounded') {
    return [
      '=== EPISTEMIC GROUNDING CONTRACT (STRICT SOURCE-GROUNDED MODE) ===',
      '1. CLOSED-WORLD RULE: You must treat <SOURCE_MATERIAL> as your ONLY factual authority. Do NOT inject external facts, unstated definitions, dates, or formulas that do not appear in <SOURCE_MATERIAL>.',
      '2. VERBATIM CITATIONS ONLY: Whenever you provide `source_quote`, copy a continuous substring VERBATIM from <SOURCE_MATERIAL> (10-45 words). Never paraphrase inside `source_quote`, never splice non-adjacent sentences with "..." unless quoting directly, and never invent citations.',
      '3. HONEST GAP REPORTING: If <SOURCE_MATERIAL> lacks sufficient evidence for a claim or question, set `grounding_status` to "inferred" or explicitly note what is missing instead of guessing.',
      '4. ZERO FABRICATION: If you are uncertain about any detail, omit it or mark it as unverified rather than inventing plausible-sounding academic jargon.',
    ].join('\n')
  }

  return [
    '=== EPISTEMIC GROUNDING CONTRACT (TOPIC-GUIDED MODE) ===',
    '1. NO FAKE QUOTES: Because no primary document was uploaded, set `source_quote` to null and set `grounding_status` to "general_knowledge". Never fabricate a fake quote or pretend a claim came from a user document.',
    '2. HIGH-PRECISION PEDAGOGY: State only well-established, consensus facts in the requested domain. Avoid citing obscure statistics, exact paper years, or unverified trivia unless fundamental to the concept.',
    '3. SCOPE CLARITY: Distinguish core consensus principles from heuristics or edge cases.',
  ].join('\n')
}

function normalizeForMatch(value: string): string {
  return value
    .toLowerCase()
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Programmatically verifies whether a Gemini-returned `source_quote` actually appears
 * inside the user's source text. Prevents hallucinated citations from showing as verified.
 */
export function verifyQuoteInSource(
  quote: string | null | undefined,
  sourceText: string,
  sourceMode: SourceMode,
): { status: GroundingStatus; verified: boolean; normalizedQuote: string | null } {
  if (sourceMode === 'topic_guided') {
    return {
      status: 'general_knowledge',
      verified: false,
      normalizedQuote: null,
    }
  }

  const trimmed = quote?.trim() ?? ''
  if (trimmed.length < 8 || !sourceText.trim()) {
    return { status: 'inferred', verified: false, normalizedQuote: trimmed || null }
  }

  const normSource = normalizeForMatch(sourceText)
  const normQuote = normalizeForMatch(trimmed)

  if (!normQuote) {
    return { status: 'inferred', verified: false, normalizedQuote: null }
  }

  if (normSource.includes(normQuote)) {
    return { status: 'verified', verified: true, normalizedQuote: trimmed }
  }

  // Fallback: check if a substantial 6-word window matches verbatim
  const words = normQuote.split(' ')
  if (words.length >= 6) {
    const windowStr = words.slice(0, Math.min(8, words.length)).join(' ')
    if (normSource.includes(windowStr)) {
      return { status: 'verified', verified: true, normalizedQuote: trimmed }
    }
  }

  return { status: 'inferred', verified: false, normalizedQuote: trimmed }
}

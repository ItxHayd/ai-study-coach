import { describe, expect, it } from 'vitest'
import {
  buildGroundingContract,
  verifyQuoteInSource,
} from '../api/_lib/skills/groundingProtocol'

describe('groundingProtocol', () => {
  const sampleSource =
    'Photosynthesis converts light energy into chemical energy inside chloroplasts. The light-dependent reactions occur in the thylakoid membranes and produce ATP and NADPH.'

  it('verifies exact verbatim quotes in source_grounded mode', () => {
    const res = verifyQuoteInSource(
      'light-dependent reactions occur in the thylakoid membranes and produce ATP and NADPH',
      sampleSource,
      'source_grounded',
    )
    expect(res.verified).toBe(true)
    expect(res.status).toBe('verified')
  })

  it('flags fabricated quotes as inferred in source_grounded mode', () => {
    const res = verifyQuoteInSource(
      'Mitochondria perform photosynthesis inside the nucleus at night',
      sampleSource,
      'source_grounded',
    )
    expect(res.verified).toBe(false)
    expect(res.status).toBe('inferred')
  })

  it('marks topic_guided mode as general_knowledge with null quote', () => {
    const res = verifyQuoteInSource('anything here', sampleSource, 'topic_guided')
    expect(res.verified).toBe(false)
    expect(res.status).toBe('general_knowledge')
    expect(res.normalizedQuote).toBeNull()
  })

  it('produces strict closed-world contract for source_grounded', () => {
    const contract = buildGroundingContract('source_grounded')
    expect(contract).toContain('CLOSED-WORLD RULE')
    expect(contract).toContain('VERBATIM CITATIONS ONLY')
  })
})

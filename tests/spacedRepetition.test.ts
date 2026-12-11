import { describe, expect, it } from 'vitest'
import { computeNextReview } from '../shared/spacedRepetition'

describe('computeNextReview', () => {
  const baseState = {
    repetitions: 1,
    easeFactor: 2.5,
    intervalDays: 1,
    masteryLevel: 40,
    mistakeCount: 0,
  }

  it('resets repetitions and schedules 5-minute re-drill on incorrect answer', () => {
    const now = new Date('2026-12-11T10:00:00.000Z')
    const next = computeNextReview(baseState, false, 3, now)

    expect(next.repetitions).toBe(0)
    expect(next.intervalDays).toBe(0)
    expect(next.mistakeCount).toBe(1)
    expect(next.masteryLevel).toBe(25)
    expect(new Date(next.nextReviewAt).getTime() - now.getTime()).toBe(5 * 60 * 1000)
  })

  it('advances interval and mastery on correct answer', () => {
    const now = new Date('2026-12-11T10:00:00.000Z')
    const next = computeNextReview(baseState, true, 3, now)

    expect(next.repetitions).toBe(2)
    expect(next.intervalDays).toBe(3)
    expect(next.masteryLevel).toBe(60)
    expect(next.mistakeCount).toBe(0)
  })
})

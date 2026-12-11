export interface SpacedRepetitionState {
  repetitions: number
  easeFactor: number
  intervalDays: number
  masteryLevel: number
  mistakeCount: number
}

export interface SpacedRepetitionUpdate extends SpacedRepetitionState {
  nextReviewAt: string
}

/**
 * SM-2 adapted review scheduler for repetitive quizzes.
 * rating: 1 = Again (wrong / forgot), 2 = Hard, 3 = Good, 4 = Easy
 */
export function computeNextReview(
  current: SpacedRepetitionState,
  isCorrect: boolean,
  rating: 1 | 2 | 3 | 4,
  now: Date = new Date(),
): SpacedRepetitionUpdate {
  const effectiveRating: 1 | 2 | 3 | 4 = isCorrect ? rating : 1

  let repetitions = current.repetitions
  let intervalDays = current.intervalDays
  let easeFactor = current.easeFactor
  let masteryLevel = current.masteryLevel
  let mistakeCount = current.mistakeCount

  if (!isCorrect || effectiveRating === 1) {
    repetitions = 0
    intervalDays = 0
    easeFactor = Math.max(1.3, Number((easeFactor - 0.2).toFixed(2)))
    masteryLevel = Math.max(0, masteryLevel - 15)
    mistakeCount += 1
  } else {
    repetitions += 1
    if (repetitions === 1) {
      intervalDays = effectiveRating === 4 ? 2 : 1
    } else if (repetitions === 2) {
      intervalDays = effectiveRating === 4 ? 6 : 3
    } else {
      const multiplier = effectiveRating === 2 ? 0.8 : effectiveRating === 4 ? 1.3 : 1.0
      intervalDays = Math.max(1, Math.round(intervalDays * easeFactor * multiplier))
    }

    const qualityScore = effectiveRating === 2 ? 3 : effectiveRating === 3 ? 4 : 5
    const delta = 0.1 - (5 - qualityScore) * (0.08 + (5 - qualityScore) * 0.02)
    easeFactor = Math.max(1.3, Number((easeFactor + delta).toFixed(2)))

    const masteryGain = effectiveRating === 2 ? 12 : effectiveRating === 3 ? 20 : 28
    masteryLevel = Math.min(100, masteryLevel + masteryGain)
  }

  const nextDate = new Date(now)
  if (intervalDays === 0) {
    // Failed / Again items become due again in 5 minutes for repetitive drilling
    nextDate.setMinutes(nextDate.getMinutes() + 5)
  } else {
    nextDate.setDate(nextDate.getDate() + intervalDays)
  }

  return {
    repetitions,
    easeFactor,
    intervalDays,
    masteryLevel,
    mistakeCount,
    nextReviewAt: nextDate.toISOString(),
  }
}

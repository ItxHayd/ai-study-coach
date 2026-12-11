import type { VercelRequest, VercelResponse } from '@vercel/node'
import { z } from 'zod'
import { computeNextReview } from '../../shared/spacedRepetition.js'
import { requireAuth } from '../_lib/auth.js'
import { runGeminiSkill } from '../_lib/geminiRunner.js'
// @ts-ignore - .js extension required for Vercel Node.js runtime; resolves to skills.ts at build time
import { buildAnswerEvaluatorPrompt } from '../_lib/skills.js'

const EvaluateAnswerSchema = z.object({
  questionId: z.string().uuid(),
  userAnswer: z.string().min(1).max(3000),
  confidenceRating: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]).default(3),
})

function normalizeAnswer(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9\s]/g, '').replace(/\s+/g, ' ').trim()
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const auth = await requireAuth(req, res)
  if (!auth) return

  const parsed = EvaluateAnswerSchema.safeParse(req.body)
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid evaluation payload.' })
  }

  const { questionId, userAnswer, confidenceRating } = parsed.data

  try {
    const { data: question, error: qErr } = await auth.supabase
      .from('quiz_questions')
      .select('*')
      .eq('id', questionId)
      .single()

    if (qErr || !question) {
      return res.status(404).json({ error: 'Question not found.' })
    }

    const { data: studySet } = await auth.supabase
      .from('study_sets')
      .select('source_mode, source_text')
      .eq('id', question.study_set_id)
      .single()

    let isCorrect = false
    let aiFeedback = question.explanation

    if (question.question_type === 'mcq' || question.question_type === 'true_false') {
      isCorrect = normalizeAnswer(userAnswer) === normalizeAnswer(question.correct_answer)
    } else if (normalizeAnswer(userAnswer) === normalizeAnswer(question.correct_answer)) {
      isCorrect = true
      aiFeedback = `Exact match! ${question.explanation}`
    } else {
      const evalPrompt = buildAnswerEvaluatorPrompt({
        sourceMode: studySet?.source_mode ?? 'topic_guided',
        questionPrompt: question.prompt,
        expectedAnswer: question.correct_answer,
        userAnswer,
        sourceQuote: question.source_quote,
        sourceText: studySet?.source_text ?? '',
      })

      const evalResult = await runGeminiSkill({
        skillId: evalPrompt.meta.id,
        systemInstruction: evalPrompt.systemInstruction,
        userPrompt: evalPrompt.userPrompt,
        schema: evalPrompt.schema,
        temperature: evalPrompt.meta.temperature,
      })

      isCorrect = evalResult.is_correct
      aiFeedback = evalResult.feedback
    }

    // Update question scheduling
    const qNextDue = new Date()
    if (isCorrect) {
      qNextDue.setDate(qNextDue.getDate() + (confidenceRating >= 3 ? 2 : 1))
    } else {
      // Failed questions resurface immediately in the next repetitive drill (2 minutes)
      qNextDue.setMinutes(qNextDue.getMinutes() + 2)
    }

    await auth.supabase
      .from('quiz_questions')
      .update({
        times_seen: question.times_seen + 1,
        times_correct: question.times_correct + (isCorrect ? 1 : 0),
        next_due_at: qNextDue.toISOString(),
      })
      .eq('id', question.id)

    await auth.supabase.from('quiz_attempts').insert({
      user_id: auth.user.id,
      study_set_id: question.study_set_id,
      question_id: question.id,
      concept_id: question.concept_id,
      user_answer: userAnswer,
      is_correct: isCorrect,
      confidence_rating: confidenceRating,
      ai_feedback: aiFeedback,
    })

    let updatedConcept = null
    if (question.concept_id) {
      const { data: concept } = await auth.supabase
        .from('study_concepts')
        .select('*')
        .eq('id', question.concept_id)
        .single()

      if (concept) {
        const nextState = computeNextReview(
          {
            repetitions: concept.repetitions,
            easeFactor: Number(concept.ease_factor),
            intervalDays: concept.interval_days,
            masteryLevel: concept.mastery_level,
            mistakeCount: concept.mistake_count,
          },
          isCorrect,
          confidenceRating,
        )

        const { data: savedConcept } = await auth.supabase
          .from('study_concepts')
          .update({
            repetitions: nextState.repetitions,
            ease_factor: nextState.easeFactor,
            interval_days: nextState.intervalDays,
            mastery_level: nextState.masteryLevel,
            mistake_count: nextState.mistakeCount,
            next_review_at: nextState.nextReviewAt,
            last_reviewed_at: new Date().toISOString(),
          })
          .eq('id', concept.id)
          .select()
          .single()

        updatedConcept = savedConcept
      }
    }

    // Recompute study set mastery average
    const { data: allConcepts } = await auth.supabase
      .from('study_concepts')
      .select('mastery_level')
      .eq('study_set_id', question.study_set_id)

    if (allConcepts && allConcepts.length > 0) {
      const avg =
        allConcepts.reduce((sum, c) => sum + Number(c.mastery_level), 0) / allConcepts.length
      await auth.supabase
        .from('study_sets')
        .update({ mastery_score: Number(avg.toFixed(2)) })
        .eq('id', question.study_set_id)
    }

    return res.status(200).json({
      isCorrect,
      correctAnswer: question.correct_answer,
      explanation: question.explanation,
      aiFeedback,
      sourceQuote: question.source_quote,
      groundingStatus: question.grounding_status,
      updatedConcept,
    })
  } catch (error) {
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to evaluate answer.',
    })
  }
}

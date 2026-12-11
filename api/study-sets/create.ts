import type { VercelRequest, VercelResponse } from '@vercel/node'
import { z } from 'zod'
import { DifficultySchema, SourceModeSchema } from '../../shared/schemas.js'
import type { ExtractedConcept, GeneratedLesson, LessonCitation, GeneratedQuestion, LessonSection } from '../../shared/schemas.js'
import { requireAuth } from '../_lib/auth.js'
import { runGeminiSkill } from '../_lib/geminiRunner.js'
import {
  buildConceptExtractorPrompt,
  buildLessonArchitectPrompt,
  buildQuizMasterPrompt,
  verifyQuoteInSource,
// @ts-ignore - .js extension required for Vercel Node.js runtime; resolves to skills.ts at build time
} from '../_lib/skills.js'

const CreateStudySetRequestSchema = z.object({
  titleHint: z.string().max(140).optional(),
  sourceMode: SourceModeSchema,
  sourceTitle: z.string().max(200).default(''),
  sourceText: z
    .string()
    .min(10, 'Please provide at least a short topic or source text.')
    .max(60000),
  difficulty: DifficultySchema.default('intermediate'),
})

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const auth = await requireAuth(req, res)
  if (!auth) return

  const parsedBody = CreateStudySetRequestSchema.safeParse(req.body)
  if (!parsedBody.success) {
    return res.status(400).json({
      error: 'Invalid request payload.',
      details: parsedBody.error.flatten(),
    })
  }

  const { titleHint, sourceMode, sourceTitle, sourceText, difficulty } = parsedBody.data

  try {
    // 1. Extract atomic concepts guided by concept-extractor skill
    const conceptPrompt = buildConceptExtractorPrompt({
      sourceMode,
      titleHint,
      sourceText,
      difficulty,
    })

    const extracted = await runGeminiSkill({
      skillId: conceptPrompt.meta.id,
      systemInstruction: conceptPrompt.systemInstruction,
      userPrompt: conceptPrompt.userPrompt,
      schema: conceptPrompt.schema,
      temperature: conceptPrompt.meta.temperature,
    })

    const verifiedConcepts = extracted.concepts.map((c: ExtractedConcept) => {
      const check = verifyQuoteInSource(c.source_quote, sourceText, sourceMode)
      return {
        ...c,
        source_quote: check.normalizedQuote,
        grounding_status:
          sourceMode === 'topic_guided'
            ? ('general_knowledge' as const)
            : check.status,
      }
    })

    // 2. Generate lessons + starter repetitive quiz in parallel
    const lessonPrompt = buildLessonArchitectPrompt({
      sourceMode,
      title: extracted.title,
      difficulty,
      sourceText,
      concepts: verifiedConcepts,
    })

    const quizPrompt = buildQuizMasterPrompt({
      sourceMode,
      title: extracted.title,
      difficulty,
      sourceText,
      concepts: verifiedConcepts.map((c: ExtractedConcept) => ({
        name: c.name,
        summary: c.summary,
        source_quote: c.source_quote,
        mastery_level: 0,
        mistake_count: 0,
      })),
      questionCount: 6,
      focusMode: 'mixed_review',
    })

    const [lessonSuite, quizSuite] = await Promise.all([
      runGeminiSkill({
        skillId: lessonPrompt.meta.id,
        systemInstruction: lessonPrompt.systemInstruction,
        userPrompt: lessonPrompt.userPrompt,
        schema: lessonPrompt.schema,
        temperature: lessonPrompt.meta.temperature,
      }),
      runGeminiSkill({
        skillId: quizPrompt.meta.id,
        systemInstruction: quizPrompt.systemInstruction,
        userPrompt: quizPrompt.userPrompt,
        schema: quizPrompt.schema,
        temperature: quizPrompt.meta.temperature,
      }),
    ])

    // 3. Programmatically verify lesson citations (deterministic, zero extra LLM latency)
    let verifiedQuotesCount = 0
    let unverifiedQuotesCount = 0
    const flaggedClaims: { claim: string; issue: string; suggested_fix: string }[] = []

    const verifiedLessons = lessonSuite.lessons.map((lesson: GeneratedLesson) => ({
      ...lesson,
      sections: lesson.sections.map((section: LessonSection) => ({
        ...section,
        citations:
          sourceMode === 'topic_guided'
            ? []
            : section.citations.map((cit: LessonCitation) => {
                const check = verifyQuoteInSource(cit.quote, sourceText, sourceMode)
                if (check.verified) {
                  verifiedQuotesCount++
                } else {
                  unverifiedQuotesCount++
                  flaggedClaims.push({
                    claim: section.heading,
                    issue: `Citation "${cit.quote.slice(0, 80)}..." did not match the source verbatim.`,
                    suggested_fix: 'Verify against the Concepts & Source tab.',
                  })
                }
                return {
                  ...cit,
                  grounding_status: check.status,
                }
              }),
      })),
    }))

    const totalChecked = verifiedQuotesCount + unverifiedQuotesCount
    const confidenceScore =
      sourceMode === 'topic_guided'
        ? 85
        : totalChecked === 0
          ? 70
          : Math.round((verifiedQuotesCount / totalChecked) * 100)

    const groundingReportPayload = {
      confidence_score: confidenceScore,
      verified_claims: verifiedQuotesCount,
      flagged_claims: flaggedClaims,
      summary:
        sourceMode === 'topic_guided'
          ? 'Topic-guided mode: concepts and lessons are drawn from general domain knowledge.'
          : `${verifiedQuotesCount} of ${totalChecked} lesson citation(s) matched your source text verbatim.`,
      programmatic_verified_quotes: verifiedQuotesCount,
      programmatic_unverified_quotes: unverifiedQuotesCount,
    }

    const wordCount = sourceText.trim().split(/\s+/).filter(Boolean).length

    // 4. Persist to Supabase (RLS enforces user_id = auth.uid())
    const { data: studySet, error: setError } = await auth.supabase
      .from('study_sets')
      .insert({
        user_id: auth.user.id,
        title: extracted.title,
        description: extracted.description,
        source_mode: sourceMode,
        source_title: sourceTitle || extracted.title,
        source_text: sourceText,
        source_word_count: wordCount,
        difficulty,
        mastery_score: 0,
      })
      .select()
      .single()

    if (setError || !studySet) {
      throw new Error(setError?.message || 'Failed to save study set.')
    }

    const { data: insertedConcepts, error: conceptsError } = await auth.supabase
      .from('study_concepts')
      .insert(
        verifiedConcepts.map((c: ExtractedConcept) => ({
          user_id: auth.user.id,
          study_set_id: studySet.id,
          name: c.name,
          summary: c.common_misconception
            ? `${c.summary} (Common pitfall: ${c.common_misconception})`
            : c.summary,
          source_quote: c.source_quote,
          grounding_status: c.grounding_status,
        })),
      )
      .select()

    if (conceptsError || !insertedConcepts) {
      throw new Error(conceptsError?.message || 'Failed to save concepts.')
    }

    const conceptMap = new Map<string, string>()
    for (const c of insertedConcepts) {
      conceptMap.set(c.name.toLowerCase(), c.id)
    }

    const { error: lessonsError } = await auth.supabase.from('lessons').insert(
      verifiedLessons.map((l: GeneratedLesson) => ({
        user_id: auth.user.id,
        study_set_id: studySet.id,
        order_index: l.order_index,
        title: l.title,
        learning_objectives: l.learning_objectives,
        sections: l.sections,
        grounding_report: groundingReportPayload,
      })),
    )

    if (lessonsError) {
      throw new Error(lessonsError.message)
    }

    const { error: quizError } = await auth.supabase.from('quiz_questions').insert(
      quizSuite.questions.map((q: GeneratedQuestion) => {
        const quoteCheck = verifyQuoteInSource(q.source_quote, sourceText, sourceMode)
        const matchedConceptId =
          conceptMap.get(q.concept_name.toLowerCase()) ?? insertedConcepts[0]?.id ?? null

        return {
          user_id: auth.user.id,
          study_set_id: studySet.id,
          concept_id: matchedConceptId,
          question_type: q.question_type,
          difficulty: q.difficulty,
          prompt: q.prompt,
          options: q.options,
          correct_answer: q.correct_answer,
          explanation: q.explanation,
          source_quote: quoteCheck.normalizedQuote,
          grounding_status:
            sourceMode === 'topic_guided'
              ? 'general_knowledge'
              : quoteCheck.status,
        }
      }),
    )

    if (quizError) {
      throw new Error(quizError.message)
    }

    return res.status(200).json({
      studySet,
      groundingAudit: groundingReportPayload,
    })
  } catch (error) {
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to generate study set.',
    })
  }
}

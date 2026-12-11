import type { VercelRequest, VercelResponse } from '@vercel/node'
import { z } from 'zod'
import type { GeneratedQuestion } from '../../shared/schemas.js'
import { requireAuth } from '../_lib/auth.js'
import { runGeminiSkill } from '../_lib/geminiRunner.js'
// @ts-ignore - .js extension required for Vercel Node.js runtime; resolves to skills.ts at build time
import { buildQuizMasterPrompt, verifyQuoteInSource } from '../_lib/skills.js'

const GenerateQuizSchema = z.object({
  studySetId: z.string().uuid(),
  questionCount: z.number().int().min(3).max(12).default(6),
  focusMode: z.enum(['weak_spots', 'mixed_review', 'challenge']).default('weak_spots'),
})

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const auth = await requireAuth(req, res)
  if (!auth) return

  const parsed = GenerateQuizSchema.safeParse(req.body)
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid request payload.' })
  }

  const { studySetId, questionCount, focusMode } = parsed.data

  try {
    const [{ data: studySet, error: setErr }, { data: concepts, error: concErr }] =
      await Promise.all([
        auth.supabase.from('study_sets').select('*').eq('id', studySetId).single(),
        auth.supabase
          .from('study_concepts')
          .select('*')
          .eq('study_set_id', studySetId)
          .order('mastery_level', { ascending: true }),
      ])

    if (setErr || !studySet) {
      return res.status(404).json({ error: 'Study set not found.' })
    }
    if (concErr || !concepts || concepts.length === 0) {
      return res.status(400).json({ error: 'No concepts found for this study set.' })
    }

    const prompt = buildQuizMasterPrompt({
      sourceMode: studySet.source_mode,
      title: studySet.title,
      difficulty: studySet.difficulty,
      sourceText: studySet.source_text,
      concepts,
      questionCount,
      focusMode,
    })

    const generated = await runGeminiSkill({
      skillId: prompt.meta.id,
      systemInstruction: prompt.systemInstruction,
      userPrompt: prompt.userPrompt,
      schema: prompt.schema,
      temperature: prompt.meta.temperature,
    })

    const conceptMap = new Map<string, string>()
    for (const c of concepts) {
      conceptMap.set(c.name.toLowerCase(), c.id)
    }

    const rows = generated.questions.map((q: GeneratedQuestion) => {
      const quoteCheck = verifyQuoteInSource(
        q.source_quote,
        studySet.source_text,
        studySet.source_mode,
      )
      return {
        user_id: auth.user.id,
        study_set_id: studySet.id,
        concept_id: conceptMap.get(q.concept_name.toLowerCase()) ?? concepts[0].id,
        question_type: q.question_type,
        difficulty: q.difficulty,
        prompt: q.prompt,
        options: q.options,
        correct_answer: q.correct_answer,
        explanation: q.explanation,
        source_quote: quoteCheck.normalizedQuote,
        grounding_status:
          studySet.source_mode === 'topic_guided'
            ? 'general_knowledge'
            : quoteCheck.status,
      }
    })

    const { data: inserted, error: insertErr } = await auth.supabase
      .from('quiz_questions')
      .insert(rows)
      .select()

    if (insertErr) {
      throw new Error(insertErr.message)
    }

    return res.status(200).json({ questions: inserted })
  } catch (error) {
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to generate quiz.',
    })
  }
}

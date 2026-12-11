import type { VercelRequest, VercelResponse } from '@vercel/node'
import { z } from 'zod'
import { requireAuth } from '../_lib/auth.js'
import { runGeminiSkill } from '../_lib/geminiRunner.js'
// @ts-ignore - .js extension required for Vercel Node.js runtime; resolves to skills.ts at build time
import { buildAssignmentGraderPrompt } from '../_lib/skills.js'

const GradeAssignmentSchema = z.object({
  assignmentId: z.string().uuid(),
  submissionText: z.string().min(20, 'Write at least a brief response before submitting.').max(15000),
})

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const auth = await requireAuth(req, res)
  if (!auth) return

  const parsed = GradeAssignmentSchema.safeParse(req.body)
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid submission.' })
  }

  const { assignmentId, submissionText } = parsed.data

  try {
    const { data: assignment, error: aErr } = await auth.supabase
      .from('assignments')
      .select('*')
      .eq('id', assignmentId)
      .single()

    if (aErr || !assignment) {
      return res.status(404).json({ error: 'Assignment not found.' })
    }

    const { data: studySet, error: setErr } = await auth.supabase
      .from('study_sets')
      .select('source_mode, source_text')
      .eq('id', assignment.study_set_id)
      .single()

    if (setErr || !studySet) {
      return res.status(404).json({ error: 'Parent study set not found.' })
    }

    const prompt = buildAssignmentGraderPrompt({
      sourceMode: studySet.source_mode,
      assignmentTitle: assignment.title,
      instructions: assignment.instructions,
      rubric: assignment.rubric,
      submissionText,
      sourceText: studySet.source_text,
    })

    const graded = await runGeminiSkill({
      skillId: prompt.meta.id,
      systemInstruction: prompt.systemInstruction,
      userPrompt: prompt.userPrompt,
      schema: prompt.schema,
      temperature: prompt.meta.temperature,
    })

    const computedSum = graded.criterion_scores.reduce(
      (sum: number, item: { earned_points: number; max_points: number }) => sum + Math.min(item.earned_points, item.max_points),
      0,
    )
    const finalScore = Math.max(0, Math.min(100, computedSum || graded.score))

    const nowIso = new Date().toISOString()
    const { data: updated, error: updateErr } = await auth.supabase
      .from('assignments')
      .update({
        submission_text: submissionText,
        status: 'graded',
        score: finalScore,
        grading_result: { ...graded, score: finalScore },
        submitted_at: nowIso,
        graded_at: nowIso,
      })
      .eq('id', assignment.id)
      .select()
      .single()

    if (updateErr || !updated) {
      throw new Error(updateErr?.message || 'Failed to save graded assignment.')
    }

    return res.status(200).json({ assignment: updated })
  } catch (error) {
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to grade assignment.',
    })
  }
}

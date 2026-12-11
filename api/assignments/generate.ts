import type { VercelRequest, VercelResponse } from '@vercel/node'
import { z } from 'zod'
import { AssignmentTypeSchema } from '../../shared/schemas.js'
import { requireAuth } from '../_lib/auth.js'
import { runGeminiSkill } from '../_lib/geminiRunner.js'
// @ts-ignore - .js extension required for Vercel Node.js runtime; resolves to skills.ts at build time
import { buildAssignmentGeneratorPrompt } from '../_lib/skills.js'

const GenerateAssignmentSchema = z.object({
  studySetId: z.string().uuid(),
  assignmentType: AssignmentTypeSchema.default('feynman_teachback'),
})

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const auth = await requireAuth(req, res)
  if (!auth) return

  const parsed = GenerateAssignmentSchema.safeParse(req.body)
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid request payload.' })
  }

  const { studySetId, assignmentType } = parsed.data

  try {
    const [{ data: studySet, error: setErr }, { data: concepts, error: concErr }] =
      await Promise.all([
        auth.supabase.from('study_sets').select('*').eq('id', studySetId).single(),
        auth.supabase
          .from('study_concepts')
          .select('id, name, summary, mastery_level')
          .eq('study_set_id', studySetId)
          .order('mastery_level', { ascending: true }),
      ])

    if (setErr || !studySet) {
      return res.status(404).json({ error: 'Study set not found.' })
    }
    if (concErr || !concepts || concepts.length === 0) {
      return res.status(400).json({ error: 'No concepts available to build assignment.' })
    }

    const prompt = buildAssignmentGeneratorPrompt({
      sourceMode: studySet.source_mode,
      title: studySet.title,
      difficulty: studySet.difficulty,
      assignmentType,
      sourceText: studySet.source_text,
      concepts,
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

    const targetIds = generated.target_concept_names
      .map((name: string) => conceptMap.get(name.toLowerCase()))
      .filter((id: string | undefined): id is string => Boolean(id))

    const { data: assignment, error: insertErr } = await auth.supabase
      .from('assignments')
      .insert({
        user_id: auth.user.id,
        study_set_id: studySet.id,
        title: generated.title,
        assignment_type: generated.assignment_type,
        instructions: generated.instructions,
        rubric: generated.rubric,
        target_concept_ids: targetIds,
        status: 'pending',
      })
      .select()
      .single()

    if (insertErr || !assignment) {
      throw new Error(insertErr?.message || 'Failed to save assignment.')
    }

    return res.status(200).json({ assignment })
  } catch (error) {
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to create assignment.',
    })
  }
}

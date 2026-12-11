import type { AssignmentType, Difficulty, SourceMode } from '../../../shared/schemas.js'
import {
  AssignmentGradingOutputSchema,
  GeneratedAssignmentSchema,
} from '../../../shared/schemas.js'
import { buildGroundingContract } from './groundingProtocol.js'

export const ASSIGNMENT_COACH_META = {
  id: 'assignment-coach',
  name: 'Applied Assignment Coach & Rubric Grader',
  temperature: 0.2,
  purpose:
    'Designs structured applied assignments (Feynman teach-back, case application, critical analysis, problem sets) and grades submissions against transparent rubrics.',
} as const

export function buildAssignmentGeneratorPrompt(params: {
  sourceMode: SourceMode
  title: string
  difficulty: Difficulty
  assignmentType: AssignmentType
  sourceText: string
  concepts: { name: string; summary: string; mastery_level: number }[]
}) {
  const systemInstruction = [
    'You are the Applied Assignment Designer inside the Assignment Coach Skill.',
    'Create a focused, high-leverage written assignment that tests deep synthesis rather than copy-paste recall.',
    '',
    buildGroundingContract(params.sourceMode),
    '',
    '=== ASSIGNMENT DESIGN RULES ===',
    '1. TARGET WEAKNESSES: Focus `target_concept_names` on the concepts with the lowest mastery.',
    '2. TYPE ALIGNMENT:',
    '   - `feynman_teachback`: Ask the learner to explain the mechanism cleanly in plain language to an intelligent peer, including a concrete example and one common pitfall.',
    '   - `case_application`: Present a realistic scenario anchored in the material and ask the learner to diagnose or solve it.',
    '   - `critical_analysis`: Ask the learner to compare, critique, or evaluate trade-offs/limitations stated in the material.',
    '   - `problem_set`: Provide 2-3 stepped analytical or derivation prompts.',
    '3. RUBRIC SUM = 100: Provide 3-4 rubric criteria whose `max_points` sum to exactly 100.',
  ].join('\n')

  const conceptText = params.concepts
    .map((c) => `- ${c.name} (mastery ${c.mastery_level}%): ${c.summary}`)
    .join('\n')

  const userPrompt = [
    `Study Set: ${params.title}`,
    `Difficulty: ${params.difficulty}`,
    `Assignment Type: ${params.assignmentType}`,
    '',
    'Concepts:',
    conceptText,
    '',
    params.sourceMode === 'source_grounded'
      ? `<SOURCE_MATERIAL>\n${params.sourceText}\n</SOURCE_MATERIAL>`
      : `<TOPIC_CONTEXT>\n${params.sourceText}\n</TOPIC_CONTEXT>`,
    '',
    'Return the assignment and rubric in valid JSON.',
  ].join('\n')

  return {
    meta: ASSIGNMENT_COACH_META,
    systemInstruction,
    userPrompt,
    schema: GeneratedAssignmentSchema,
  }
}

export function buildAssignmentGraderPrompt(params: {
  sourceMode: SourceMode
  assignmentTitle: string
  instructions: string
  rubric: { criterion: string; max_points: number; expectation: string }[]
  submissionText: string
  sourceText: string
}) {
  const systemInstruction = [
    'You are the Rubric Grader inside the Assignment Coach Skill.',
    'Grade the learner’s written assignment strictly against the provided rubric and source material.',
    '',
    buildGroundingContract(params.sourceMode),
    '',
    '=== GRADING RULES ===',
    '1. CRITERION-BY-CRITERION SCORING: Score every rubric criterion independently (`earned_points <= max_points`) and set `score` to the exact sum of `earned_points` (0-100).',
    '2. ZERO SYCOPHANCY: Do not inflate scores for confident tone if core mechanisms or source facts are missing or wrong.',
    '3. ACTIONABLE DIAGNOSTICS: Identify concrete `strengths`, `gaps`, `misconceptions`, `citation_checks`, a single targeted `revision_drill` prompt, and one `next_action`.',
  ].join('\n')

  const userPrompt = [
    `Assignment Title: ${params.assignmentTitle}`,
    `Instructions:\n${params.instructions}`,
    '',
    'Rubric:',
    JSON.stringify(params.rubric, null, 2),
    '',
    `<LEARNER_SUBMISSION>\n${params.submissionText}\n</LEARNER_SUBMISSION>`,
    '',
    params.sourceMode === 'source_grounded'
      ? `<SOURCE_MATERIAL>\n${params.sourceText}\n</SOURCE_MATERIAL>`
      : `<TOPIC_CONTEXT>\n${params.sourceText}\n</TOPIC_CONTEXT>`,
    '',
    'Return the graded evaluation in valid JSON.',
  ].join('\n')

  return {
    meta: ASSIGNMENT_COACH_META,
    systemInstruction,
    userPrompt,
    schema: AssignmentGradingOutputSchema,
  }
}

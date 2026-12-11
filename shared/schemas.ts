import { z } from 'zod'

export const SourceModeSchema = z.enum(['source_grounded', 'topic_guided'])
export type SourceMode = z.infer<typeof SourceModeSchema>

export const DifficultySchema = z.enum(['beginner', 'intermediate', 'advanced'])
export type Difficulty = z.infer<typeof DifficultySchema>

export const GroundingStatusSchema = z.enum([
  'verified',
  'inferred',
  'general_knowledge',
])
export type GroundingStatus = z.infer<typeof GroundingStatusSchema>

export const QuestionTypeSchema = z.enum([
  'mcq',
  'short_answer',
  'true_false',
  'fill_blank',
])
export type QuestionType = z.infer<typeof QuestionTypeSchema>

export const AssignmentTypeSchema = z.enum([
  'feynman_teachback',
  'case_application',
  'critical_analysis',
  'problem_set',
])
export type AssignmentType = z.infer<typeof AssignmentTypeSchema>

export const ExtractedConceptSchema = z.object({
  name: z.string().min(1),
  summary: z.string().min(1),
  source_quote: z.string().nullable(),
  grounding_status: GroundingStatusSchema,
  common_misconception: z.string().optional(),
})
export type ExtractedConcept = z.infer<typeof ExtractedConceptSchema>

export const ConceptExtractionOutputSchema = z.object({
  title: z.string().min(1),
  description: z.string().min(1),
  concepts: z.array(ExtractedConceptSchema).min(1),
  insufficient_evidence_notes: z.string().optional(),
})
export type ConceptExtractionOutput = z.infer<typeof ConceptExtractionOutputSchema>

export const LessonCitationSchema = z.object({
  quote: z.string().min(1),
  location_hint: z.string().default('Source passage'),
  grounding_status: GroundingStatusSchema,
})
export type LessonCitation = z.infer<typeof LessonCitationSchema>

export const LessonSectionSchema = z.object({
  heading: z.string().min(1),
  explanation: z.string().min(1),
  worked_example: z.string().min(1),
  key_takeaway: z.string().min(1),
  citations: z.array(LessonCitationSchema),
})
export type LessonSection = z.infer<typeof LessonSectionSchema>

export const GeneratedLessonSchema = z.object({
  order_index: z.number().int(),
  title: z.string().min(1),
  learning_objectives: z.array(z.string().min(1)).min(1),
  sections: z.array(LessonSectionSchema).min(1),
})
export type GeneratedLesson = z.infer<typeof GeneratedLessonSchema>

export const LessonSuiteOutputSchema = z.object({
  lessons: z.array(GeneratedLessonSchema).min(1),
})
export type LessonSuiteOutput = z.infer<typeof LessonSuiteOutputSchema>

export const GroundingAuditOutputSchema = z.object({
  confidence_score: z.number().int(),
  verified_claims: z.number().int(),
  flagged_claims: z.array(
    z.object({
      claim: z.string(),
      issue: z.string(),
      suggested_fix: z.string(),
    }),
  ),
  summary: z.string(),
})
export type GroundingAuditOutput = z.infer<typeof GroundingAuditOutputSchema>

export const GeneratedQuestionSchema = z.object({
  concept_name: z.string().min(1),
  question_type: QuestionTypeSchema,
  difficulty: z.enum(['easy', 'medium', 'hard']),
  prompt: z.string().min(1),
  options: z.array(z.string()),
  correct_answer: z.string().min(1),
  explanation: z.string().min(1),
  source_quote: z.string().nullable(),
  grounding_status: GroundingStatusSchema,
})
export type GeneratedQuestion = z.infer<typeof GeneratedQuestionSchema>

export const QuizGenerationOutputSchema = z.object({
  questions: z.array(GeneratedQuestionSchema).min(1),
})
export type QuizGenerationOutput = z.infer<typeof QuizGenerationOutputSchema>

export const ShortAnswerEvalOutputSchema = z.object({
  is_correct: z.boolean(),
  partial_credit_score: z.number().int(),
  feedback: z.string().min(1),
  missing_key_points: z.array(z.string()),
  source_quote: z.string().nullable(),
})
export type ShortAnswerEvalOutput = z.infer<typeof ShortAnswerEvalOutputSchema>

export const RubricCriterionSchema = z.object({
  criterion: z.string().min(1),
  max_points: z.number().int(),
  expectation: z.string().min(1),
})

export const GeneratedAssignmentSchema = z.object({
  title: z.string().min(1),
  assignment_type: AssignmentTypeSchema,
  instructions: z.string().min(1),
  rubric: z.array(RubricCriterionSchema).min(1),
  target_concept_names: z.array(z.string()).min(1),
})
export type GeneratedAssignment = z.infer<typeof GeneratedAssignmentSchema>

export const AssignmentGradingOutputSchema = z.object({
  score: z.number().int(),
  criterion_scores: z.array(
    z.object({
      criterion: z.string(),
      earned_points: z.number().int(),
      max_points: z.number().int(),
      comment: z.string(),
    }),
  ),
  strengths: z.array(z.string()),
  gaps: z.array(z.string()),
  misconceptions: z.array(z.string()),
  citation_checks: z.string(),
  revision_drill: z.string(),
  next_action: z.string(),
})
export type AssignmentGradingOutput = z.infer<typeof AssignmentGradingOutputSchema>

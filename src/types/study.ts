import type {
  AssignmentGradingOutput,
  AssignmentType,
  Difficulty,
  GroundingAuditOutput,
  GroundingStatus,
  QuestionType,
  SourceMode,
} from '../../shared/schemas'

export interface StudySet {
  id: string
  user_id: string
  title: string
  description: string
  source_mode: SourceMode
  source_title: string
  source_text: string
  source_word_count: number
  difficulty: Difficulty
  mastery_score: number
  created_at: string
  updated_at: string
}

export interface StudyConcept {
  id: string
  user_id: string
  study_set_id: string
  name: string
  summary: string
  source_quote: string | null
  grounding_status: GroundingStatus
  mastery_level: number
  repetitions: number
  ease_factor: number
  interval_days: number
  next_review_at: string
  last_reviewed_at: string | null
  mistake_count: number
  created_at: string
  updated_at: string
}

export interface LessonCitation {
  quote: string
  location_hint: string
  grounding_status: GroundingStatus
}

export interface LessonSection {
  heading: string
  explanation: string
  worked_example: string
  key_takeaway: string
  citations: LessonCitation[]
}

export interface GroundingReport extends GroundingAuditOutput {
  programmatic_verified_quotes?: number
  programmatic_unverified_quotes?: number
}

export interface Lesson {
  id: string
  user_id: string
  study_set_id: string
  order_index: number
  title: string
  learning_objectives: string[]
  sections: LessonSection[]
  grounding_report: GroundingReport
  completed: boolean
  completed_at: string | null
  created_at: string
  updated_at: string
}

export interface QuizQuestion {
  id: string
  user_id: string
  study_set_id: string
  concept_id: string | null
  question_type: QuestionType
  difficulty: 'easy' | 'medium' | 'hard'
  prompt: string
  options: string[]
  correct_answer: string
  explanation: string
  source_quote: string | null
  grounding_status: GroundingStatus
  times_seen: number
  times_correct: number
  next_due_at: string
  created_at: string
}

export interface RubricCriterion {
  criterion: string
  max_points: number
  expectation: string
}

export interface Assignment {
  id: string
  user_id: string
  study_set_id: string
  title: string
  assignment_type: AssignmentType
  instructions: string
  rubric: RubricCriterion[]
  target_concept_ids: string[]
  submission_text: string | null
  status: 'pending' | 'submitted' | 'graded'
  score: number | null
  grading_result: AssignmentGradingOutput | null
  submitted_at: string | null
  graded_at: string | null
  created_at: string
  updated_at: string
}

export interface GeminiSkillMeta {
  id: string
  name: string
  temperature: number
  purpose: string
}

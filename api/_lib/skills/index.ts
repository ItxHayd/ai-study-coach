import { ASSIGNMENT_COACH_META } from './assignmentCoachSkill'
import { ANSWER_EVALUATOR_META } from './answerEvaluatorSkill'
import { CONCEPT_EXTRACTOR_META } from './conceptExtractorSkill'
import { GROUNDING_AUDITOR_META } from './groundingAuditorSkill'
import { LESSON_ARCHITECT_META } from './lessonArchitectSkill'
import { QUIZ_MASTER_META } from './quizMasterSkill'

export const GEMINI_SKILL_CATALOG = [
  CONCEPT_EXTRACTOR_META,
  LESSON_ARCHITECT_META,
  GROUNDING_AUDITOR_META,
  QUIZ_MASTER_META,
  ANSWER_EVALUATOR_META,
  ASSIGNMENT_COACH_META,
] as const

export {
  buildConceptExtractorPrompt,
  CONCEPT_EXTRACTOR_META,
} from './conceptExtractorSkill'
export {
  buildLessonArchitectPrompt,
  LESSON_ARCHITECT_META,
} from './lessonArchitectSkill'
export {
  buildGroundingAuditorPrompt,
  GROUNDING_AUDITOR_META,
} from './groundingAuditorSkill'
export {
  buildQuizMasterPrompt,
  QUIZ_MASTER_META,
} from './quizMasterSkill'
export {
  buildAnswerEvaluatorPrompt,
  ANSWER_EVALUATOR_META,
} from './answerEvaluatorSkill'
export {
  buildAssignmentGeneratorPrompt,
  buildAssignmentGraderPrompt,
  ASSIGNMENT_COACH_META,
} from './assignmentCoachSkill'
export { buildGroundingContract, verifyQuoteInSource } from './groundingProtocol'

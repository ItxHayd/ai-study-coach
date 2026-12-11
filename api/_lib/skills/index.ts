import { ASSIGNMENT_COACH_META } from './assignmentCoachSkill.js'
import { ANSWER_EVALUATOR_META } from './answerEvaluatorSkill.js'
import { CONCEPT_EXTRACTOR_META } from './conceptExtractorSkill.js'
import { GROUNDING_AUDITOR_META } from './groundingAuditorSkill.js'
import { LESSON_ARCHITECT_META } from './lessonArchitectSkill.js'
import { QUIZ_MASTER_META } from './quizMasterSkill.js'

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
} from './conceptExtractorSkill.js'
export {
  buildLessonArchitectPrompt,
  LESSON_ARCHITECT_META,
} from './lessonArchitectSkill.js'
export {
  buildGroundingAuditorPrompt,
  GROUNDING_AUDITOR_META,
} from './groundingAuditorSkill.js'
export {
  buildQuizMasterPrompt,
  QUIZ_MASTER_META,
} from './quizMasterSkill.js'
export {
  buildAnswerEvaluatorPrompt,
  ANSWER_EVALUATOR_META,
} from './answerEvaluatorSkill.js'
export {
  buildAssignmentGeneratorPrompt,
  buildAssignmentGraderPrompt,
  ASSIGNMENT_COACH_META,
} from './assignmentCoachSkill.js'
export { buildGroundingContract, verifyQuoteInSource } from './groundingProtocol.js'

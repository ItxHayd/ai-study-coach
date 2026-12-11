import type { AssignmentType, Difficulty, SourceMode } from '../../shared/schemas'
import type {
  Assignment,
  GeminiSkillMeta,
  GroundingReport,
  QuizQuestion,
  StudyConcept,
  StudySet,
} from '../types/study'
import { supabase } from './supabase'

async function postApi<T>(path: string, body: unknown): Promise<T> {
  const {
    data: { session },
  } = await supabase.auth.getSession()

  if (!session?.access_token) {
    throw new Error('Your session expired. Please sign in again.')
  }

  const response = await fetch(path, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${session.access_token}`,
    },
    body: JSON.stringify(body),
  })

  const payload = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(payload.error || `Request failed (${response.status})`)
  }

  return payload as T
}

export async function createStudySetWithAI(input: {
  titleHint?: string
  sourceMode: SourceMode
  sourceTitle: string
  sourceText: string
  difficulty: Difficulty
}) {
  return postApi<{ studySet: StudySet; groundingAudit: GroundingReport }>(
    '/api/study-sets/create',
    input,
  )
}

export async function generateQuizDrills(input: {
  studySetId: string
  questionCount: number
  focusMode: 'weak_spots' | 'mixed_review' | 'challenge'
}) {
  return postApi<{ questions: QuizQuestion[] }>('/api/quiz/generate', input)
}

export async function evaluateQuizAnswer(input: {
  questionId: string
  userAnswer: string
  confidenceRating: 1 | 2 | 3 | 4
}) {
  return postApi<{
    isCorrect: boolean
    correctAnswer: string
    explanation: string
    aiFeedback: string
    sourceQuote: string | null
    groundingStatus: string
    updatedConcept: StudyConcept | null
  }>('/api/quiz/evaluate', input)
}

export async function generateAssignment(input: {
  studySetId: string
  assignmentType: AssignmentType
}) {
  return postApi<{ assignment: Assignment }>('/api/assignments/generate', input)
}

export async function gradeAssignment(input: {
  assignmentId: string
  submissionText: string
}) {
  return postApi<{ assignment: Assignment }>('/api/assignments/grade', input)
}

export async function fetchGeminiSkills(): Promise<GeminiSkillMeta[]> {
  const response = await fetch('/api/skills')
  if (!response.ok) return []
  const data = await response.json()
  return data.skills ?? []
}

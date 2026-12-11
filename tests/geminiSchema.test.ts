import { describe, expect, it } from 'vitest'
import { toGeminiJsonSchema } from '../api/_lib/geminiRunner'
import {
  AssignmentGradingOutputSchema,
  ConceptExtractionOutputSchema,
  GeneratedAssignmentSchema,
  LessonSuiteOutputSchema,
  QuizGenerationOutputSchema,
  ShortAnswerEvalOutputSchema,
} from '../shared/schemas'

const FORBIDDEN_KEYS = [
  '$schema',
  'minLength',
  'maxLength',
  'minItems',
  'maxItems',
  'minimum',
  'maximum',
  'exclusiveMinimum',
  'exclusiveMaximum',
  'pattern',
  'format',
]

function collectKeys(obj: unknown, found = new Set<string>()): Set<string> {
  if (Array.isArray(obj)) {
    for (const item of obj) collectKeys(item, found)
  } else if (obj && typeof obj === 'object') {
    for (const [k, v] of Object.entries(obj)) {
      found.add(k)
      collectKeys(v, found)
    }
  }
  return found
}

describe('toGeminiJsonSchema', () => {
  it('strips grammar-bloating constraints from all skill schemas', () => {
    const schemas = [
      ConceptExtractionOutputSchema,
      LessonSuiteOutputSchema,
      QuizGenerationOutputSchema,
      ShortAnswerEvalOutputSchema,
      GeneratedAssignmentSchema,
      AssignmentGradingOutputSchema,
    ]

    for (const schema of schemas) {
      const sanitized = toGeminiJsonSchema(schema)
      const keys = collectKeys(sanitized)
      for (const forbidden of FORBIDDEN_KEYS) {
        expect(keys.has(forbidden)).toBe(false)
      }
      expect(keys.has('type')).toBe(true)
      expect(keys.has('properties')).toBe(true)
    }
  })
})

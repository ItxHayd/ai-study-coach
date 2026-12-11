import { GoogleGenAI } from '@google/genai'
import { z } from 'zod'

const STRIPPED_SCHEMA_KEYS = new Set([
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
])

function stripComplexConstraints(node: unknown): unknown {
  if (Array.isArray(node)) {
    return node.map(stripComplexConstraints)
  }
  if (node && typeof node === 'object') {
    const out: Record<string, unknown> = {}
    for (const [key, value] of Object.entries(node as Record<string, unknown>)) {
      if (STRIPPED_SCHEMA_KEYS.has(key)) continue
      out[key] = stripComplexConstraints(value)
    }
    return out
  }
  return node
}

/**
 * Converts a Zod schema into a lean JSON Schema compatible with Gemini's
 * structured output grammar compiler (no min/max length, item, or numeric bounds).
 */
export function toGeminiJsonSchema(schema: z.ZodTypeAny): Record<string, unknown> {
  const jsonSchema = z.toJSONSchema(schema) as Record<string, unknown>
  return stripComplexConstraints(jsonSchema) as Record<string, unknown>
}

export interface RunSkillOptions<T extends z.ZodTypeAny> {
  skillId: string
  systemInstruction: string
  userPrompt: string
  schema: T
  temperature?: number
}

export async function runGeminiSkill<T extends z.ZodTypeAny>(
  options: RunSkillOptions<T>,
): Promise<z.infer<T>> {
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) {
    throw new Error(
      'Missing GEMINI_API_KEY server environment variable. Add it in Vercel Project Settings -> Environment Variables (or .env.local for local dev).',
    )
  }

  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash'
  const ai = new GoogleGenAI({ apiKey })
  const responseJsonSchema = toGeminiJsonSchema(options.schema)

  let lastError: unknown
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const prompt =
        attempt === 0
          ? options.userPrompt
          : `${options.userPrompt}\n\nIMPORTANT: Your previous output failed validation (${String(lastError)}). Return strictly valid JSON matching the requested structure.`

      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          systemInstruction: options.systemInstruction,
          temperature: options.temperature ?? 0.2,
          responseMimeType: 'application/json',
          responseJsonSchema,
        },
      })

      const rawText = response.text?.trim()
      if (!rawText) {
        throw new Error(`Gemini skill "${options.skillId}" returned an empty response.`)
      }

      const parsedJson = JSON.parse(rawText)
      return options.schema.parse(parsedJson)
    } catch (error) {
      lastError = error
    }
  }

  throw new Error(
    `Gemini skill "${options.skillId}" failed validation after retry: ${
      lastError instanceof Error ? lastError.message : String(lastError)
    }`,
  )
}

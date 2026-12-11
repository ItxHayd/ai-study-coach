import type { VercelRequest, VercelResponse } from '@vercel/node'
// @ts-ignore - .js extension required for Vercel Node.js runtime; resolves to skills.ts at build time
import { GEMINI_SKILL_CATALOG } from './_lib/skills.js'

export default function handler(_req: VercelRequest, res: VercelResponse) {
  return res.status(200).json({ skills: GEMINI_SKILL_CATALOG })
}

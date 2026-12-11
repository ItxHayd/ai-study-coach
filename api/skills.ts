import type { VercelRequest, VercelResponse } from '@vercel/node'
import { GEMINI_SKILL_CATALOG } from './_lib/skills/index.js'

export default function handler(_req: VercelRequest, res: VercelResponse) {
  return res.status(200).json({ skills: GEMINI_SKILL_CATALOG })
}

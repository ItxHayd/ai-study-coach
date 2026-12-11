import { useEffect, useState } from 'react'
import { Cpu, ShieldCheck } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { fetchGeminiSkills } from '@/lib/api'
import type { GeminiSkillMeta } from '@/types/study'

const FALLBACK_SKILLS: GeminiSkillMeta[] = [
  {
    id: 'concept-extractor',
    name: 'Concept Atomizer & Grounding Extractor',
    temperature: 0.15,
    purpose:
      'Decomposes source material into atomic, testable knowledge units with verbatim source quotes and misconception traps.',
  },
  {
    id: 'lesson-architect',
    name: 'Pedagogical Lesson Architect',
    temperature: 0.25,
    purpose:
      'Transforms extracted concepts into progressive micro-lessons with worked examples and per-section citations.',
  },
  {
    id: 'grounding-auditor',
    name: 'Adversarial Grounding & Citation Auditor',
    temperature: 0.1,
    purpose:
      'Runs an independent second-pass factual and citation audit over generated lessons before saving.',
  },
  {
    id: 'quiz-master',
    name: 'Adaptive Repetitive Quiz Master',
    temperature: 0.25,
    purpose:
      'Generates mixed-format active-recall drills weighted toward weak and overdue concepts.',
  },
  {
    id: 'answer-evaluator',
    name: 'Semantic Recall Answer Evaluator',
    temperature: 0.1,
    purpose:
      'Semantically grades short-answer and fill-in-the-blank responses against expected mechanisms.',
  },
  {
    id: 'assignment-coach',
    name: 'Applied Assignment Coach & Rubric Grader',
    temperature: 0.2,
    purpose:
      'Designs Feynman, Case, Analysis, and Problem-Set assignments and grades submissions criterion-by-criterion.',
  },
]

export function SkillsDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const [skills, setSkills] = useState<GeminiSkillMeta[]>(FALLBACK_SKILLS)

  useEffect(() => {
    if (!open) return
    fetchGeminiSkills()
      .then((loaded) => {
        if (loaded.length > 0) setSkills(loaded)
      })
      .catch(() => {})
  }, [open])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-emerald-600" />
            Specialized Gemini Anti-Hallucination Skills
          </DialogTitle>
          <DialogDescription>
            Every AI action runs through a dedicated low-temperature skill with strict JSON
            schemas, Zod validation, and server-side quote substring verification.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 pt-2">
          {skills.map((skill) => (
            <div
              key={skill.id}
              className="rounded-lg border bg-card p-3.5 space-y-1.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Cpu className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-medium">{skill.name}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Badge variant="outline" className="font-mono text-[11px]">
                    {skill.id}
                  </Badge>
                  <Badge variant="secondary" className="font-mono text-[11px]">
                    temp {skill.temperature}
                  </Badge>
                </div>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                {skill.purpose}
              </p>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  )
}

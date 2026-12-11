import { BookText, Quote } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { ScrollArea } from '@/components/ui/scroll-area'
import { GroundingBadge } from '@/components/GroundingBadge'
import type { StudyConcept, StudySet } from '@/types/study'

export function SourceViewerTab({
  studySet,
  concepts,
}: {
  studySet: StudySet
  concepts: StudyConcept[]
}) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <BookText className="h-4 w-4" />
            Extracted Concepts ({concepts.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {concepts.map((concept) => (
            <div key={concept.id} className="rounded-lg border p-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-medium">{concept.name}</span>
                <div className="flex items-center gap-2">
                  <GroundingBadge status={concept.grounding_status} />
                  <span className="text-xs font-mono text-muted-foreground">
                    {concept.mastery_level}%
                  </span>
                </div>
              </div>
              <Progress value={concept.mastery_level} className="h-1.5" />
              <p className="text-xs text-muted-foreground leading-relaxed">
                {concept.summary}
              </p>
              {concept.source_quote && (
                <blockquote className="flex items-start gap-2 rounded bg-muted/60 p-2 text-xs italic text-muted-foreground">
                  <Quote className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                  <span>"{concept.source_quote}"</span>
                </blockquote>
              )}
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">
            {studySet.source_mode === 'source_grounded'
              ? `Source Material (${studySet.source_word_count} words)`
              : 'Topic Prompt'}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-[560px] rounded-md border bg-muted/20 p-4">
            <pre className="whitespace-pre-wrap font-sans text-xs sm:text-sm leading-relaxed text-foreground/90">
              {studySet.source_text}
            </pre>
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  )
}

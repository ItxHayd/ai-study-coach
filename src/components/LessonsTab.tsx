import { CheckCircle2, Circle, Lightbulb, Quote, ShieldAlert, ShieldCheck } from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { GroundingBadge } from '@/components/GroundingBadge'
import type { Lesson } from '@/types/study'

interface LessonsTabProps {
  lessons: Lesson[]
  onToggleComplete: (lesson: Lesson) => Promise<void>
  onGoToQuiz: () => void
}

export function LessonsTab({ lessons, onToggleComplete, onGoToQuiz }: LessonsTabProps) {
  if (lessons.length === 0) {
    return (
      <Card>
        <CardContent className="py-12 text-center text-sm text-muted-foreground">
          No lessons generated for this study set yet.
        </CardContent>
      </Card>
    )
  }

  const auditReport = lessons[0]?.grounding_report
  const confidenceScore = auditReport?.confidence_score
  const flaggedCount = auditReport?.flagged_claims?.length ?? 0

  return (
    <div className="space-y-6">
      {typeof confidenceScore === 'number' && (
        <Alert
          className={
            flaggedCount === 0
              ? 'border-emerald-200 bg-emerald-50/50 dark:border-emerald-900 dark:bg-emerald-950/30'
              : 'border-amber-200 bg-amber-50/50 dark:border-amber-900 dark:bg-amber-950/30'
          }
        >
          {flaggedCount === 0 ? (
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
          ) : (
            <ShieldAlert className="h-4 w-4 text-amber-600" />
          )}
          <AlertTitle className="flex flex-wrap items-center gap-2 text-sm">
            <span>Grounding Auditor Confidence: {confidenceScore}%</span>
            {typeof auditReport.programmatic_verified_quotes === 'number' && (
              <Badge variant="outline" className="text-[11px] font-normal">
                {auditReport.programmatic_verified_quotes} verbatim quote
                {auditReport.programmatic_verified_quotes === 1 ? '' : 's'} verified
              </Badge>
            )}
          </AlertTitle>
          <AlertDescription className="text-xs mt-1 space-y-2">
            <p>{auditReport.summary}</p>
            {flaggedCount > 0 && (
              <ul className="list-disc pl-4 space-y-1 text-amber-900 dark:text-amber-200">
                {auditReport.flagged_claims.map((flag, idx) => (
                  <li key={idx}>
                    <strong>Flagged:</strong> {flag.claim} — <em>{flag.issue}</em> (Fix:{' '}
                    {flag.suggested_fix})
                  </li>
                ))}
              </ul>
            )}
          </AlertDescription>
        </Alert>
      )}

      <div className="space-y-5">
        {lessons.map((lesson) => (
          <Card key={lesson.id} className="overflow-hidden">
            <CardHeader className="bg-muted/30 pb-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="font-mono text-[11px]">
                      Lesson {lesson.order_index}
                    </Badge>
                    {lesson.completed && (
                      <Badge className="bg-emerald-600 text-white text-[11px]">
                        Completed
                      </Badge>
                    )}
                  </div>
                  <CardTitle className="text-lg sm:text-xl">{lesson.title}</CardTitle>
                </div>

                <Button
                  variant={lesson.completed ? 'secondary' : 'outline'}
                  size="sm"
                  className="gap-1.5"
                  onClick={() => onToggleComplete(lesson)}
                >
                  {lesson.completed ? (
                    <>
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      Completed
                    </>
                  ) : (
                    <>
                      <Circle className="h-4 w-4" />
                      Mark Complete
                    </>
                  )}
                </Button>
              </div>

              {lesson.learning_objectives.length > 0 && (
                <div className="pt-2">
                  <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-1.5">
                    Learning Objectives
                  </p>
                  <ul className="grid gap-1 sm:grid-cols-2">
                    {lesson.learning_objectives.map((obj, idx) => (
                      <li
                        key={idx}
                        className="text-xs text-muted-foreground flex items-start gap-1.5"
                      >
                        <span className="text-foreground font-medium">•</span>
                        <span>{obj}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </CardHeader>

            <CardContent className="pt-5 space-y-6">
              {lesson.sections.map((section, sIdx) => (
                <div key={sIdx} className="space-y-3">
                  {sIdx > 0 && <Separator className="mb-5" />}
                  <h3 className="text-base font-semibold tracking-tight">
                    {section.heading}
                  </h3>
                  <p className="text-sm leading-relaxed text-foreground/90 whitespace-pre-line">
                    {section.explanation}
                  </p>

                  <div className="rounded-lg border bg-muted/30 p-3.5 space-y-1">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Worked Example
                    </p>
                    <p className="text-sm leading-relaxed text-foreground/90">
                      {section.worked_example}
                    </p>
                  </div>

                  <div className="flex items-start gap-2 rounded-lg border border-amber-200/70 bg-amber-50/40 dark:border-amber-900/60 dark:bg-amber-950/20 p-3">
                    <Lightbulb className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                    <p className="text-xs sm:text-sm font-medium text-foreground">
                      <span className="text-muted-foreground font-normal">Takeaway: </span>
                      {section.key_takeaway}
                    </p>
                  </div>

                  {section.citations.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      {section.citations.map((cit, cIdx) => (
                        <div
                          key={cIdx}
                          className="flex flex-wrap items-start justify-between gap-2 rounded border bg-card px-3 py-2 text-xs"
                        >
                          <div className="flex items-start gap-2 flex-1 min-w-[200px]">
                            <Quote className="h-3.5 w-3.5 text-muted-foreground shrink-0 mt-0.5" />
                            <span className="italic text-muted-foreground">
                              "{cit.quote}"
                            </span>
                          </div>
                          <GroundingBadge status={cit.grounding_status} />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="flex justify-end">
        <Button onClick={onGoToQuiz}>Start Repetitive Quiz Drills →</Button>
      </div>
    </div>
  )
}

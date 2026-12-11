import { useState, type FormEvent } from 'react'
import { Award, CheckCircle2, ClipboardList, Loader2, Plus, Sparkles } from 'lucide-react'
import type { AssignmentType } from '../../shared/schemas'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { Textarea } from '@/components/ui/textarea'
import { generateAssignment, gradeAssignment } from '@/lib/api'
import type { Assignment } from '@/types/study'

interface AssignmentsTabProps {
  studySetId: string
  assignments: Assignment[]
  onRefresh: () => Promise<void>
}

const ASSIGNMENT_LABELS: Record<AssignmentType, string> = {
  feynman_teachback: 'Feynman Teach-Back',
  case_application: 'Case Application',
  critical_analysis: 'Critical Analysis',
  problem_set: 'Problem Set',
}

export function AssignmentsTab({
  studySetId,
  assignments,
  onRefresh,
}: AssignmentsTabProps) {
  const [assignmentType, setAssignmentType] =
    useState<AssignmentType>('feynman_teachback')
  const [generating, setGenerating] = useState(false)
  const [gradingId, setGradingId] = useState<string | null>(null)
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const [error, setError] = useState<string | null>(null)

  async function handleGenerate() {
    setError(null)
    setGenerating(true)
    try {
      await generateAssignment({ studySetId, assignmentType })
      await onRefresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create assignment.')
    } finally {
      setGenerating(false)
    }
  }

  async function handleSubmit(e: FormEvent, assignment: Assignment) {
    e.preventDefault()
    const text = (drafts[assignment.id] ?? assignment.submission_text ?? '').trim()
    if (text.length < 20) {
      setError('Please write at least 20 characters before submitting for rubric grading.')
      return
    }

    setError(null)
    setGradingId(assignment.id)
    try {
      await gradeAssignment({
        assignmentId: assignment.id,
        submissionText: text,
      })
      await onRefresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to grade assignment.')
    } finally {
      setGradingId(null)
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card p-3.5">
        <div className="space-y-0.5">
          <p className="text-sm font-medium">Applied Mastery Assignments</p>
          <p className="text-xs text-muted-foreground">
            Synthesize ideas in writing and get transparent 100-point rubric grading.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Select
            value={assignmentType}
            onValueChange={(v) => setAssignmentType(v as AssignmentType)}
          >
            <SelectTrigger className="h-9 w-[180px] text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="feynman_teachback">Feynman Teach-Back</SelectItem>
              <SelectItem value="case_application">Case Application</SelectItem>
              <SelectItem value="critical_analysis">Critical Analysis</SelectItem>
              <SelectItem value="problem_set">Problem Set</SelectItem>
            </SelectContent>
          </Select>

          <Button onClick={handleGenerate} disabled={generating} className="gap-1.5">
            {generating ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Plus className="h-4 w-4" />
            )}
            New Assignment
          </Button>
        </div>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {assignments.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center space-y-3">
            <ClipboardList className="h-10 w-10 text-muted-foreground mx-auto" />
            <div className="space-y-1">
              <p className="text-sm font-medium">No assignments created yet</p>
              <p className="text-xs text-muted-foreground">
                Choose an assignment format above to test deep understanding beyond
                multiple choice.
              </p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-5">
          {assignments.map((assignment) => {
            const currentDraft =
              drafts[assignment.id] ?? assignment.submission_text ?? ''
            const isGrading = gradingId === assignment.id
            const graded = assignment.grading_result

            return (
              <Card key={assignment.id}>
                <CardHeader>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="text-[11px]">
                          {ASSIGNMENT_LABELS[assignment.assignment_type]}
                        </Badge>
                        {assignment.status === 'graded' && assignment.score !== null && (
                          <Badge className="bg-emerald-600 text-white gap-1 text-[11px]">
                            <Award className="h-3 w-3" />
                            Score: {assignment.score}/100
                          </Badge>
                        )}
                      </div>
                      <CardTitle className="text-lg">{assignment.title}</CardTitle>
                    </div>
                  </div>
                  <CardDescription className="text-sm text-foreground/90 whitespace-pre-line pt-1">
                    {assignment.instructions}
                  </CardDescription>
                </CardHeader>

                <CardContent className="space-y-5">
                  <div className="rounded-lg border bg-muted/20 p-3.5 space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Grading Rubric (100 pts)
                    </p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {assignment.rubric.map((r, idx) => (
                        <div key={idx} className="rounded border bg-card p-2.5 text-xs space-y-1">
                          <div className="flex items-center justify-between font-medium">
                            <span>{r.criterion}</span>
                            <span className="font-mono text-muted-foreground">
                              {r.max_points} pts
                            </span>
                          </div>
                          <p className="text-muted-foreground">{r.expectation}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <form
                    onSubmit={(e) => handleSubmit(e, assignment)}
                    className="space-y-3"
                  >
                    <div className="space-y-1.5">
                      <Label htmlFor={`submission-${assignment.id}`}>
                        Your Response
                      </Label>
                      <Textarea
                        id={`submission-${assignment.id}`}
                        rows={6}
                        placeholder="Write your thorough response addressing every rubric criterion..."
                        value={currentDraft}
                        onChange={(e) =>
                          setDrafts((prev) => ({
                            ...prev,
                            [assignment.id]: e.target.value,
                          }))
                        }
                        disabled={isGrading}
                      />
                    </div>
                    <div className="flex justify-end">
                      <Button type="submit" disabled={isGrading} className="gap-1.5">
                        {isGrading ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            Grading with Rubric...
                          </>
                        ) : assignment.status === 'graded' ? (
                          <>
                            <Sparkles className="h-4 w-4" />
                            Resubmit for Re-Grading
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="h-4 w-4" />
                            Submit for Grading
                          </>
                        )}
                      </Button>
                    </div>
                  </form>

                  {graded && (
                    <>
                      <Separator />
                      <div className="space-y-4">
                        <div className="grid gap-2 sm:grid-cols-2">
                          {graded.criterion_scores.map((cs, idx) => (
                            <div
                              key={idx}
                              className="rounded-lg border p-3 text-xs space-y-1"
                            >
                              <div className="flex items-center justify-between font-medium">
                                <span>{cs.criterion}</span>
                                <span className="font-mono">
                                  {cs.earned_points}/{cs.max_points}
                                </span>
                              </div>
                              <p className="text-muted-foreground">{cs.comment}</p>
                            </div>
                          ))}
                        </div>

                        <div className="grid gap-3 md:grid-cols-2">
                          <div className="rounded-lg border border-emerald-200 bg-emerald-50/40 dark:border-emerald-900 dark:bg-emerald-950/20 p-3 space-y-1.5">
                            <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                              Strengths
                            </p>
                            <ul className="list-disc pl-4 space-y-1 text-xs">
                              {graded.strengths.map((s, i) => (
                                <li key={i}>{s}</li>
                              ))}
                            </ul>
                          </div>

                          <div className="rounded-lg border border-amber-200 bg-amber-50/40 dark:border-amber-900 dark:bg-amber-950/20 p-3 space-y-1.5">
                            <p className="text-xs font-semibold text-amber-800 dark:text-amber-300">
                              Gaps & Misconceptions
                            </p>
                            <ul className="list-disc pl-4 space-y-1 text-xs">
                              {[...graded.gaps, ...graded.misconceptions].map((g, i) => (
                                <li key={i}>{g}</li>
                              ))}
                            </ul>
                          </div>
                        </div>

                        <div className="rounded-lg border bg-muted/30 p-3 text-xs space-y-1.5">
                          <p>
                            <strong>Source Check:</strong> {graded.citation_checks}
                          </p>
                          <p>
                            <strong>Revision Drill:</strong> {graded.revision_drill}
                          </p>
                          <p>
                            <strong>Next Action:</strong> {graded.next_action}
                          </p>
                        </div>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}

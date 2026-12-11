import { useEffect, useMemo, useState, type FormEvent } from 'react'
import {
  CheckCircle2,
  Flame,
  Loader2,
  Plus,
  Quote,
  RefreshCw,
  XCircle,
} from 'lucide-react'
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
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { GroundingBadge } from '@/components/GroundingBadge'
import { evaluateQuizAnswer, generateQuizDrills } from '@/lib/api'
import type { QuizQuestion, StudyConcept } from '@/types/study'

interface RepetitiveQuizTabProps {
  studySetId: string
  questions: QuizQuestion[]
  concepts: StudyConcept[]
  onRefresh: () => Promise<void>
}

interface EvaluationFeedback {
  isCorrect: boolean
  correctAnswer: string
  explanation: string
  aiFeedback: string
  sourceQuote: string | null
  groundingStatus: string
}

export function RepetitiveQuizTab({
  studySetId,
  questions,
  concepts,
  onRefresh,
}: RepetitiveQuizTabProps) {
  const [drillFilter, setDrillFilter] = useState<'due' | 'all'>('due')
  const [focusMode, setFocusMode] = useState<'weak_spots' | 'mixed_review' | 'challenge'>(
    'weak_spots',
  )
  const [generating, setGenerating] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [userAnswer, setUserAnswer] = useState('')
  const [confidenceRating, setConfidenceRating] = useState<1 | 2 | 3 | 4>(3)
  const [feedback, setFeedback] = useState<EvaluationFeedback | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [sessionStats, setSessionStats] = useState({ answered: 0, correct: 0 })
  const [nowMs, setNowMs] = useState(() => Date.now())

  useEffect(() => {
    setNowMs(Date.now())
  }, [questions])

  const conceptLookup = useMemo(() => {
    const map = new Map<string, StudyConcept>()
    for (const c of concepts) map.set(c.id, c)
    return map
  }, [concepts])

  const activeQueue = useMemo(() => {
    const sorted = [...questions].sort((a, b) => {
      const aDue = new Date(a.next_due_at).getTime()
      const bDue = new Date(b.next_due_at).getTime()
      const aMastery = a.concept_id ? (conceptLookup.get(a.concept_id)?.mastery_level ?? 0) : 0
      const bMastery = b.concept_id ? (conceptLookup.get(b.concept_id)?.mastery_level ?? 0) : 0
      return aDue - bDue || aMastery - bMastery
    })

    if (drillFilter === 'due') {
      return sorted.filter((q) => new Date(q.next_due_at).getTime() <= nowMs)
    }
    return sorted
  }, [questions, drillFilter, conceptLookup, nowMs])

  const safeIndex = activeQueue.length > 0 ? currentIndex % activeQueue.length : 0
  const currentQuestion = activeQueue[safeIndex]
  const currentConcept = currentQuestion?.concept_id
    ? conceptLookup.get(currentQuestion.concept_id)
    : undefined

  async function handleGenerateMore() {
    setError(null)
    setGenerating(true)
    try {
      await generateQuizDrills({
        studySetId,
        questionCount: 6,
        focusMode,
      })
      setFeedback(null)
      setUserAnswer('')
      setCurrentIndex(0)
      await onRefresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate drills.')
    } finally {
      setGenerating(false)
    }
  }

  async function handleSubmitAnswer(e: FormEvent) {
    e.preventDefault()
    if (!currentQuestion || !userAnswer.trim()) return

    setError(null)
    setSubmitting(true)
    try {
      const res = await evaluateQuizAnswer({
        questionId: currentQuestion.id,
        userAnswer: userAnswer.trim(),
        confidenceRating,
      })
      setFeedback(res)
      setSessionStats((prev) => ({
        answered: prev.answered + 1,
        correct: prev.correct + (res.isCorrect ? 1 : 0),
      }))
      await onRefresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Evaluation failed.')
    } finally {
      setSubmitting(false)
    }
  }

  function handleNextQuestion() {
    setFeedback(null)
    setUserAnswer('')
    setConfidenceRating(3)
    setCurrentIndex((prev) => (activeQueue.length > 0 ? (prev + 1) % activeQueue.length : 0))
  }

  const dueCount = useMemo(
    () => questions.filter((q) => new Date(q.next_due_at).getTime() <= nowMs).length,
    [questions, nowMs],
  )

  return (
    <div className="grid gap-5 lg:grid-cols-[1.65fr_1fr]">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card p-3.5">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant={drillFilter === 'due' ? 'default' : 'outline'}
              onClick={() => {
                setDrillFilter('due')
                setCurrentIndex(0)
                setFeedback(null)
              }}
            >
              Due Now ({dueCount})
            </Button>
            <Button
              size="sm"
              variant={drillFilter === 'all' ? 'default' : 'outline'}
              onClick={() => {
                setDrillFilter('all')
                setCurrentIndex(0)
                setFeedback(null)
              }}
            >
              Full Bank ({questions.length})
            </Button>
            {sessionStats.answered > 0 && (
              <Badge variant="secondary" className="gap-1">
                <Flame className="h-3.5 w-3.5 text-amber-600" />
                Session: {sessionStats.correct}/{sessionStats.answered}
              </Badge>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Select
              value={focusMode}
              onValueChange={(v) =>
                setFocusMode(v as 'weak_spots' | 'mixed_review' | 'challenge')
              }
            >
              <SelectTrigger className="h-8 w-[150px] text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="weak_spots">Target Weak Spots</SelectItem>
                <SelectItem value="mixed_review">Mixed Review</SelectItem>
                <SelectItem value="challenge">Challenge Mode</SelectItem>
              </SelectContent>
            </Select>
            <Button
              size="sm"
              variant="outline"
              onClick={handleGenerateMore}
              disabled={generating}
              className="gap-1.5"
            >
              {generating ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Plus className="h-3.5 w-3.5" />
              )}
              +6 Drills
            </Button>
          </div>
        </div>

        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {!currentQuestion ? (
          <Card>
            <CardContent className="py-12 text-center space-y-4">
              <CheckCircle2 className="h-10 w-10 text-emerald-600 mx-auto" />
              <div className="space-y-1">
                <p className="text-base font-medium">
                  {drillFilter === 'due'
                    ? 'All due questions cleared!'
                    : 'No quiz questions yet.'}
                </p>
                <p className="text-xs text-muted-foreground">
                  Generate 6 fresh weak-spot drills with Gemini or switch to Full Bank to
                  keep practicing.
                </p>
              </div>
              <div className="flex justify-center gap-2">
                {questions.length > 0 && drillFilter === 'due' && (
                  <Button variant="outline" onClick={() => setDrillFilter('all')}>
                    Practice Full Bank
                  </Button>
                )}
                <Button onClick={handleGenerateMore} disabled={generating} className="gap-2">
                  {generating ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <RefreshCw className="h-4 w-4" />
                  )}
                  Generate 6 Weak-Spot Drills
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline" className="font-mono text-[11px]">
                    {safeIndex + 1} / {activeQueue.length}
                  </Badge>
                  <Badge variant="secondary" className="text-[11px] uppercase">
                    {currentQuestion.question_type.replace('_', ' ')}
                  </Badge>
                  <Badge variant="outline" className="text-[11px] capitalize">
                    {currentQuestion.difficulty}
                  </Badge>
                  {currentConcept && (
                    <Badge variant="outline" className="text-[11px]">
                      {currentConcept.name}
                    </Badge>
                  )}
                </div>
                <GroundingBadge status={currentQuestion.grounding_status} />
              </div>
              <CardTitle className="text-base sm:text-lg leading-snug pt-2">
                {currentQuestion.prompt}
              </CardTitle>
              <CardDescription className="text-xs">
                Seen {currentQuestion.times_seen}× • Accuracy{' '}
                {currentQuestion.times_seen > 0
                  ? Math.round(
                      (currentQuestion.times_correct / currentQuestion.times_seen) * 100,
                    )
                  : 0}
                %
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-4">
              {!feedback ? (
                <form onSubmit={handleSubmitAnswer} className="space-y-4">
                  {(currentQuestion.question_type === 'mcq' ||
                    currentQuestion.question_type === 'true_false') && (
                    <RadioGroup
                      value={userAnswer}
                      onValueChange={setUserAnswer}
                      className="space-y-2"
                    >
                      {currentQuestion.options.map((opt, idx) => {
                        const id = `opt-${currentQuestion.id}-${idx}`
                        return (
                          <Label
                            key={id}
                            htmlFor={id}
                            className={`flex items-center gap-3 rounded-lg border p-3 cursor-pointer transition-colors ${
                              userAnswer === opt
                                ? 'border-foreground bg-muted/50'
                                : 'hover:bg-muted/30'
                            }`}
                          >
                            <RadioGroupItem value={opt} id={id} />
                            <span className="text-sm font-normal leading-snug">{opt}</span>
                          </Label>
                        )
                      })}
                    </RadioGroup>
                  )}

                  {currentQuestion.question_type === 'fill_blank' && (
                    <div className="space-y-1.5">
                      <Label htmlFor="fill-answer">Missing term or phrase</Label>
                      <Input
                        id="fill-answer"
                        placeholder="Type the missing term..."
                        value={userAnswer}
                        onChange={(e) => setUserAnswer(e.target.value)}
                        autoFocus
                      />
                    </div>
                  )}

                  {currentQuestion.question_type === 'short_answer' && (
                    <div className="space-y-1.5">
                      <Label htmlFor="short-answer">Your explanation</Label>
                      <Textarea
                        id="short-answer"
                        rows={4}
                        placeholder="Explain concisely in your own words..."
                        value={userAnswer}
                        onChange={(e) => setUserAnswer(e.target.value)}
                      />
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <div className="flex items-center gap-1.5 text-xs">
                      <span className="text-muted-foreground mr-1">Confidence:</span>
                      {([
                        [1, 'Guessed'],
                        [2, 'Hard'],
                        [3, 'Good'],
                        [4, 'Easy'],
                      ] as const).map(([val, label]) => (
                        <Button
                          key={val}
                          type="button"
                          size="xs"
                          variant={confidenceRating === val ? 'default' : 'outline'}
                          onClick={() => setConfidenceRating(val)}
                        >
                          {label}
                        </Button>
                      ))}
                    </div>

                    <Button type="submit" disabled={submitting || !userAnswer.trim()}>
                      {submitting ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin mr-1.5" />
                          Checking...
                        </>
                      ) : (
                        'Check Answer'
                      )}
                    </Button>
                  </div>
                </form>
              ) : (
                <div className="space-y-4">
                  <div
                    className={`rounded-lg border p-4 space-y-2 ${
                      feedback.isCorrect
                        ? 'border-emerald-200 bg-emerald-50/60 dark:border-emerald-900 dark:bg-emerald-950/30'
                        : 'border-rose-200 bg-rose-50/60 dark:border-rose-900 dark:bg-rose-950/30'
                    }`}
                  >
                    <div className="flex items-center gap-2 font-medium text-sm">
                      {feedback.isCorrect ? (
                        <>
                          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                          <span>Correct — scheduled further out</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="h-4 w-4 text-rose-600" />
                          <span>Needs another pass — queued back in 2 minutes</span>
                        </>
                      )}
                    </div>

                    <p className="text-xs text-muted-foreground">
                      <strong className="text-foreground">Model answer:</strong>{' '}
                      {feedback.correctAnswer}
                    </p>
                    <p className="text-sm text-foreground/90 leading-relaxed">
                      {feedback.aiFeedback}
                    </p>

                    {feedback.sourceQuote && (
                      <blockquote className="flex items-start gap-2 rounded bg-background/80 border p-2.5 text-xs italic text-muted-foreground">
                        <Quote className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                        <span>"{feedback.sourceQuote}"</span>
                      </blockquote>
                    )}
                  </div>

                  <div className="flex justify-end">
                    <Button onClick={handleNextQuestion}>Next Drill →</Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>

      <Card className="h-fit">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Concept Mastery</CardTitle>
          <CardDescription className="text-xs">
            Weak concepts automatically surface first in your repetitive queue.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {concepts.map((c) => (
            <div key={c.id} className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-medium truncate">{c.name}</span>
                <span className="font-mono text-muted-foreground shrink-0">
                  {c.mastery_level}%
                </span>
              </div>
              <Progress value={c.mastery_level} className="h-1.5" />
              {c.mistake_count > 0 && (
                <p className="text-[11px] text-amber-700 dark:text-amber-400">
                  {c.mistake_count} miss{c.mistake_count === 1 ? '' : 'es'} • interval{' '}
                  {c.interval_days}d
                </p>
              )}
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  )
}

import { useCallback, useEffect, useMemo, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import {
  BookOpen,
  ClipboardCheck,
  Cpu,
  FileText,
  LogOut,
  Plus,
  Repeat,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { AssignmentsTab } from '@/components/AssignmentsTab'
import { AuthGate } from '@/components/AuthGate'
import { LessonsTab } from '@/components/LessonsTab'
import { NewStudySetDialog } from '@/components/NewStudySetDialog'
import { RepetitiveQuizTab } from '@/components/RepetitiveQuizTab'
import { SkillsDialog } from '@/components/SkillsDialog'
import { SourceViewerTab } from '@/components/SourceViewerTab'
import { supabase } from '@/lib/supabase'
import type {
  Assignment,
  Lesson,
  QuizQuestion,
  StudyConcept,
  StudySet,
} from '@/types/study'

export default function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [authReady, setAuthReady] = useState(false)

  const [studySets, setStudySets] = useState<StudySet[]>([])
  const [selectedSetId, setSelectedSetId] = useState<string | null>(null)
  const [concepts, setConcepts] = useState<StudyConcept[]>([])
  const [lessons, setLessons] = useState<Lesson[]>([])
  const [questions, setQuestions] = useState<QuizQuestion[]>([])
  const [assignments, setAssignments] = useState<Assignment[]>([])

  const [loadingSets, setLoadingSets] = useState(false)
  const [loadingDetail, setLoadingDetail] = useState(false)
  const [activeTab, setActiveTab] = useState('lessons')
  const [newDialogOpen, setNewDialogOpen] = useState(false)
  const [skillsDialogOpen, setSkillsDialogOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [nowMs, setNowMs] = useState(() => Date.now())

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 30_000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setAuthReady(true)
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
      setAuthReady(true)
    })

    return () => subscription.unsubscribe()
  }, [])

  const loadStudySets = useCallback(async (preferId?: string) => {
    setLoadingSets(true)
    setError(null)
    try {
      const { data, error: fetchErr } = await supabase
        .from('study_sets')
        .select('*')
        .order('updated_at', { ascending: false })

      if (fetchErr) throw fetchErr
      const list = (data ?? []) as StudySet[]
      setStudySets(list)

      setSelectedSetId((prev) => {
        if (preferId && list.some((s) => s.id === preferId)) return preferId
        if (prev && list.some((s) => s.id === prev)) return prev
        return list[0]?.id ?? null
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load study sets.')
    } finally {
      setLoadingSets(false)
    }
  }, [])

  const loadStudySetDetails = useCallback(async (studySetId: string) => {
    setLoadingDetail(true)
    setError(null)
    try {
      const [cRes, lRes, qRes, aRes] = await Promise.all([
        supabase
          .from('study_concepts')
          .select('*')
          .eq('study_set_id', studySetId)
          .order('mastery_level', { ascending: true }),
        supabase
          .from('lessons')
          .select('*')
          .eq('study_set_id', studySetId)
          .order('order_index', { ascending: true }),
        supabase
          .from('quiz_questions')
          .select('*')
          .eq('study_set_id', studySetId)
          .order('next_due_at', { ascending: true }),
        supabase
          .from('assignments')
          .select('*')
          .eq('study_set_id', studySetId)
          .order('created_at', { ascending: false }),
      ])

      if (cRes.error) throw cRes.error
      if (lRes.error) throw lRes.error
      if (qRes.error) throw qRes.error
      if (aRes.error) throw aRes.error

      setConcepts((cRes.data ?? []) as StudyConcept[])
      setLessons((lRes.data ?? []) as Lesson[])
      setQuestions((qRes.data ?? []) as QuizQuestion[])
      setNowMs(Date.now())
      setAssignments((aRes.data ?? []) as Assignment[])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load study materials.')
    } finally {
      setLoadingDetail(false)
    }
  }, [])

  useEffect(() => {
    if (session?.user) {
      loadStudySets()
    } else {
      setStudySets([])
      setSelectedSetId(null)
    }
  }, [session?.user, loadStudySets])

  useEffect(() => {
    if (selectedSetId) {
      loadStudySetDetails(selectedSetId)
    } else {
      setConcepts([])
      setLessons([])
      setQuestions([])
      setAssignments([])
    }
  }, [selectedSetId, loadStudySetDetails])

  const selectedSet = useMemo(
    () => studySets.find((s) => s.id === selectedSetId) ?? null,
    [studySets, selectedSetId],
  )

  const dueCount = useMemo(
    () =>
      questions.filter((q) => new Date(q.next_due_at).getTime() <= nowMs).length,
    [questions, nowMs],
  )

  async function handleToggleLessonComplete(lesson: Lesson) {
    const nextCompleted = !lesson.completed
    const { error: updateErr } = await supabase
      .from('lessons')
      .update({
        completed: nextCompleted,
        completed_at: nextCompleted ? new Date().toISOString() : null,
      })
      .eq('id', lesson.id)

    if (updateErr) {
      setError(updateErr.message)
      return
    }
    if (selectedSetId) await loadStudySetDetails(selectedSetId)
  }

  async function handleDeleteStudySet(id: string) {
    const { error: delErr } = await supabase.from('study_sets').delete().eq('id', id)
    if (delErr) {
      setError(delErr.message)
      return
    }
    await loadStudySets()
  }

  async function handleRefreshActiveSet() {
    if (!selectedSetId) return
    await Promise.all([loadStudySets(selectedSetId), loadStudySetDetails(selectedSetId)])
  }

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAF9F6] dark:bg-background p-6">
        <div className="w-full max-w-md space-y-3">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-32 w-full" />
        </div>
      </div>
    )
  }

  if (!session) {
    return <AuthGate />
  }

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-foreground dark:bg-background flex flex-col">
      <header className="sticky top-0 z-20 border-b bg-card/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-foreground text-background">
              <BookOpen className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-semibold leading-none">AI Study Coach</p>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                Grounded Lessons • Repetitive Drills • Assignments
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5"
              onClick={() => setSkillsDialogOpen(true)}
            >
              <Cpu className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Gemini Skills</span>
            </Button>
            <Button
              size="sm"
              className="gap-1.5"
              onClick={() => setNewDialogOpen(true)}
            >
              <Plus className="h-3.5 w-3.5" />
              New Study Set
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => supabase.auth.signOut()}
              title={`Sign out (${session.user.email})`}
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
        {error && (
          <Alert variant="destructive" className="mb-4">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <div className="grid gap-6 lg:grid-cols-[270px_1fr]">
          <aside className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Your Study Sets ({studySets.length})
              </h2>
            </div>

            {loadingSets ? (
              <div className="space-y-2">
                <Skeleton className="h-20 w-full" />
                <Skeleton className="h-20 w-full" />
              </div>
            ) : studySets.length === 0 ? (
              <Card>
                <CardContent className="p-4 text-xs text-muted-foreground space-y-2">
                  <p>No study sets yet.</p>
                  <Button
                    size="sm"
                    variant="outline"
                    className="w-full"
                    onClick={() => setNewDialogOpen(true)}
                  >
                    Create First Set
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-2">
                {studySets.map((set) => {
                  const active = set.id === selectedSetId
                  return (
                    <div
                      key={set.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => setSelectedSetId(set.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault()
                          setSelectedSetId(set.id)
                        }
                      }}
                      className={`group rounded-lg border p-3 transition-colors cursor-pointer space-y-2 ${
                        active
                          ? 'border-foreground bg-card shadow-xs'
                          : 'bg-card/60 hover:bg-card'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-medium leading-snug line-clamp-2">
                          {set.title}
                        </p>
                        <button
                          type="button"
                          aria-label={`Delete ${set.title}`}
                          onClick={(e) => {
                            e.stopPropagation()
                            handleDeleteStudySet(set.id)
                          }}
                          className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition-opacity cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          {set.source_mode === 'source_grounded' ? (
                            <>
                              <ShieldCheck className="h-3 w-3 text-emerald-600" />
                              Grounded
                            </>
                          ) : (
                            <>
                              <Sparkles className="h-3 w-3" />
                              Topic
                            </>
                          )}
                        </span>
                        <span className="font-mono">{Math.round(set.mastery_score)}%</span>
                      </div>
                      <Progress value={set.mastery_score} className="h-1" />
                    </div>
                  )
                })}
              </div>
            )}
          </aside>

          <section className="min-w-0">
            {!selectedSet ? (
              <Card>
                <CardContent className="py-16 text-center space-y-4">
                  <BookOpen className="h-10 w-10 text-muted-foreground mx-auto" />
                  <div className="space-y-1 max-w-md mx-auto">
                    <h1 className="text-lg font-semibold">
                      Create your first grounded study set
                    </h1>
                    <p className="text-sm text-muted-foreground">
                      Paste reading notes, upload a PDF, or enter a topic. Gemini will
                      build verified lessons, adaptive quizzes, and rubric assignments.
                    </p>
                  </div>
                  <Button onClick={() => setNewDialogOpen(true)} className="gap-2">
                    <Plus className="h-4 w-4" />
                    New Study Set
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-5">
                <Card>
                  <CardContent className="p-5 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="outline" className="capitalize text-[11px]">
                            {selectedSet.difficulty}
                          </Badge>
                          <Badge variant="secondary" className="text-[11px]">
                            {selectedSet.source_mode === 'source_grounded'
                              ? 'Source-Grounded'
                              : 'Topic-Guided'}
                          </Badge>
                          <span className="text-xs text-muted-foreground">
                            {concepts.length} concepts • {lessons.length} lessons •{' '}
                            {questions.length} drills
                          </span>
                        </div>
                        <h1 className="text-xl sm:text-2xl font-semibold tracking-tight">
                          {selectedSet.title}
                        </h1>
                        <p className="text-sm text-muted-foreground">
                          {selectedSet.description}
                        </p>
                      </div>

                      <div className="min-w-[140px] rounded-lg border bg-muted/30 p-3 text-right">
                        <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
                          Mastery
                        </p>
                        <p className="text-2xl font-semibold font-mono">
                          {Math.round(selectedSet.mastery_score)}%
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {loadingDetail ? (
                  <div className="space-y-3">
                    <Skeleton className="h-10 w-80" />
                    <Skeleton className="h-64 w-full" />
                  </div>
                ) : (
                  <Tabs value={activeTab} onValueChange={setActiveTab}>
                    <TabsList className="grid w-full grid-cols-2 sm:grid-cols-4 h-auto gap-1">
                      <TabsTrigger value="lessons" className="gap-1.5 py-2">
                        <BookOpen className="h-3.5 w-3.5" />
                        Lessons ({lessons.filter((l) => l.completed).length}/
                        {lessons.length})
                      </TabsTrigger>
                      <TabsTrigger value="quiz" className="gap-1.5 py-2">
                        <Repeat className="h-3.5 w-3.5" />
                        Repetitive Quiz
                        {dueCount > 0 && (
                          <Badge variant="secondary" className="ml-1 h-5 px-1.5 text-[10px]">
                            {dueCount} due
                          </Badge>
                        )}
                      </TabsTrigger>
                      <TabsTrigger value="assignments" className="gap-1.5 py-2">
                        <ClipboardCheck className="h-3.5 w-3.5" />
                        Assignments ({assignments.length})
                      </TabsTrigger>
                      <TabsTrigger value="source" className="gap-1.5 py-2">
                        <FileText className="h-3.5 w-3.5" />
                        Concepts & Source
                      </TabsTrigger>
                    </TabsList>

                    <TabsContent value="lessons" className="pt-4">
                      <LessonsTab
                        lessons={lessons}
                        onToggleComplete={handleToggleLessonComplete}
                        onGoToQuiz={() => setActiveTab('quiz')}
                      />
                    </TabsContent>

                    <TabsContent value="quiz" className="pt-4">
                      <RepetitiveQuizTab
                        studySetId={selectedSet.id}
                        questions={questions}
                        concepts={concepts}
                        onRefresh={handleRefreshActiveSet}
                      />
                    </TabsContent>

                    <TabsContent value="assignments" className="pt-4">
                      <AssignmentsTab
                        studySetId={selectedSet.id}
                        assignments={assignments}
                        onRefresh={handleRefreshActiveSet}
                      />
                    </TabsContent>

                    <TabsContent value="source" className="pt-4">
                      <SourceViewerTab studySet={selectedSet} concepts={concepts} />
                    </TabsContent>
                  </Tabs>
                )}
              </div>
            )}
          </section>
        </div>
      </main>

      <NewStudySetDialog
        open={newDialogOpen}
        onOpenChange={setNewDialogOpen}
        onCreated={async (id) => {
          await loadStudySets(id)
          setActiveTab('lessons')
        }}
      />

      <SkillsDialog open={skillsDialogOpen} onOpenChange={setSkillsDialogOpen} />
    </div>
  )
}

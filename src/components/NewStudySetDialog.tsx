import { useState, type ChangeEvent, type FormEvent } from 'react'
import { FileUp, Loader2, ShieldCheck, Sparkles, Upload } from 'lucide-react'
import type { Difficulty, SourceMode } from '../../shared/schemas'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { createStudySetWithAI } from '@/lib/api'
import { extractTextFromFile } from '@/lib/extractFileText'

interface NewStudySetDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onCreated: (studySetId: string) => Promise<void> | void
}

export function NewStudySetDialog({
  open,
  onOpenChange,
  onCreated,
}: NewStudySetDialogProps) {
  const [sourceMode, setSourceMode] = useState<SourceMode>('source_grounded')
  const [titleHint, setTitleHint] = useState('')
  const [sourceTitle, setSourceTitle] = useState('')
  const [sourceText, setSourceText] = useState('')
  const [difficulty, setDifficulty] = useState<Difficulty>('intermediate')
  const [extractingFile, setExtractingFile] = useState(false)
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleFileUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    setError(null)
    setExtractingFile(true)
    try {
      const text = await extractTextFromFile(file)
      setSourceText(text)
      if (!sourceTitle) {
        setSourceTitle(file.name.replace(/\.[^.]+$/, ''))
      }
      if (!titleHint) {
        setTitleHint(file.name.replace(/\.[^.]+$/, ''))
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to read file.')
    } finally {
      setExtractingFile(false)
      e.target.value = ''
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)

    const trimmed = sourceText.trim()
    if (trimmed.length < 10) {
      setError('Please enter at least a brief topic or paste your reading material.')
      return
    }
    if (sourceMode === 'source_grounded' && trimmed.length < 80) {
      setError(
        'Source-grounded mode works best with at least a paragraph (80+ characters) of notes or text. Switch to Topic-Guided mode for short topic names.',
      )
      return
    }

    setCreating(true)
    try {
      const result = await createStudySetWithAI({
        titleHint: titleHint.trim() || undefined,
        sourceMode,
        sourceTitle: sourceTitle.trim() || titleHint.trim() || 'Study Material',
        sourceText: trimmed,
        difficulty,
      })
      setTitleHint('')
      setSourceTitle('')
      setSourceText('')
      await onCreated(result.studySet.id)
      onOpenChange(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate study set.')
    } finally {
      setCreating(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !creating && onOpenChange(next)}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create Study Set</DialogTitle>
          <DialogDescription>
            Gemini will atomize key concepts, generate progressive lessons, run a
            grounding audit, and build your starter repetitive quiz.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <Tabs
            value={sourceMode}
            onValueChange={(v) => setSourceMode(v as SourceMode)}
          >
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="source_grounded" className="gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5" />
                Source-Grounded (Recommended)
              </TabsTrigger>
              <TabsTrigger value="topic_guided" className="gap-1.5">
                <Sparkles className="h-3.5 w-3.5" />
                Topic-Guided
              </TabsTrigger>
            </TabsList>

            <TabsContent value="source_grounded" className="space-y-3 pt-2">
              <p className="text-xs text-muted-foreground">
                Closed-world mode: Gemini only teaches and tests from your uploaded PDF,
                article, or pasted notes, attaching verbatim quotes verified against your
                text.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <Label
                  htmlFor="source-file-input"
                  className="inline-flex cursor-pointer items-center gap-2 rounded-md border bg-secondary px-3 py-2 text-xs font-medium hover:bg-secondary/80"
                >
                  {extractingFile ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Upload className="h-3.5 w-3.5" />
                  )}
                  {extractingFile ? 'Extracting text...' : 'Upload PDF / TXT / MD'}
                </Label>
                <input
                  id="source-file-input"
                  type="file"
                  accept=".pdf,.txt,.md,.markdown,.csv"
                  className="hidden"
                  onChange={handleFileUpload}
                  disabled={extractingFile || creating}
                />
                <span className="text-xs text-muted-foreground">
                  Up to 40 PDF pages (~58k chars)
                </span>
              </div>
            </TabsContent>

            <TabsContent value="topic_guided" className="pt-2">
              <p className="text-xs text-muted-foreground">
                Open-world mode: Enter a topic, syllabus outline, or learning goal. Claims
                are clearly tagged as Topic Knowledge with zero fabricated quotes.
              </p>
            </TabsContent>
          </Tabs>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="title-hint">Title (optional)</Label>
              <Input
                id="title-hint"
                placeholder={
                  sourceMode === 'source_grounded'
                    ? 'e.g., Chapter 4: Cellular Respiration'
                    : 'e.g., Postgres Indexing & Query Plans'
                }
                value={titleHint}
                onChange={(e) => setTitleHint(e.target.value)}
                disabled={creating}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="difficulty">Learner Level</Label>
              <Select
                value={difficulty}
                onValueChange={(v) => setDifficulty(v as Difficulty)}
                disabled={creating}
              >
                <SelectTrigger id="difficulty">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="beginner">Beginner (First principles)</SelectItem>
                  <SelectItem value="intermediate">Intermediate (Applied)</SelectItem>
                  <SelectItem value="advanced">Advanced (Deep rigor)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="source-text">
                {sourceMode === 'source_grounded'
                  ? 'Reading Material / Notes'
                  : 'Topic & Learning Focus'}
              </Label>
              <span className="text-xs text-muted-foreground">
                {sourceText.trim()
                  ? `${sourceText.trim().split(/\s+/).length} words`
                  : '0 words'}
              </span>
            </div>
            <Textarea
              id="source-text"
              rows={8}
              placeholder={
                sourceMode === 'source_grounded'
                  ? 'Paste a chapter, paper excerpt, lecture notes, or upload a PDF above...'
                  : 'Describe what you want to study (e.g., "How React reconciliation, keys, and fiber scheduling work, plus common rendering performance traps").'
              }
              value={sourceText}
              onChange={(e) => setSourceText(e.target.value)}
              disabled={creating}
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={creating}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={creating || extractingFile} className="gap-2">
              {creating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Running Gemini Skills...
                </>
              ) : (
                <>
                  <FileUp className="h-4 w-4" />
                  Generate Study Set
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

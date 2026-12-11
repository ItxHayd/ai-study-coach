import { useState, type FormEvent } from 'react'
import { BookOpenCheck, CheckCircle2, Repeat, ShieldCheck } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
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
import { supabase } from '@/lib/supabase'

export function AuthGate() {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setNotice(null)
    setLoading(true)

    try {
      if (mode === 'signin') {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        })
        if (signInError) throw signInError
      } else {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
        })
        if (signUpError) throw signUpError
        if (!data.session) {
          setNotice(
            'Account created! Check your email inbox to confirm your address before signing in.',
          )
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-foreground dark:bg-background flex items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-4xl grid gap-8 md:grid-cols-[1.1fr_1fr] items-center">
        <div className="space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            Source-Grounded AI Study Coach
          </div>
          <div className="space-y-3">
            <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-foreground">
              Read once. Master it through active recall.
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
              Upload your reading notes, PDFs, or pick a topic. Specialized Gemini skills
              extract testable concepts, verify citations against your text, and drill weak
              spots until everything sticks.
            </p>
          </div>

          <div className="space-y-3 pt-2">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 rounded-md border bg-card p-2">
                <BookOpenCheck className="h-4 w-4 text-foreground" />
              </div>
              <div>
                <p className="text-sm font-medium">Citation-Verified Lessons</p>
                <p className="text-xs text-muted-foreground">
                  Every lesson is checked against your source quotes with a second-pass
                  grounding auditor.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="mt-0.5 rounded-md border bg-card p-2">
                <Repeat className="h-4 w-4 text-foreground" />
              </div>
              <div>
                <p className="text-sm font-medium">SM-2 Repetitive Quizzes</p>
                <p className="text-xs text-muted-foreground">
                  Missed concepts resurface immediately; mastered ones space out automatically.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="mt-0.5 rounded-md border bg-card p-2">
                <CheckCircle2 className="h-4 w-4 text-foreground" />
              </div>
              <div>
                <p className="text-sm font-medium">Rubric-Graded Assignments</p>
                <p className="text-xs text-muted-foreground">
                  Feynman teach-backs and case problems graded against explicit criteria.
                </p>
              </div>
            </div>
          </div>
        </div>

        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle>{mode === 'signin' ? 'Sign in to your desk' : 'Create study account'}</CardTitle>
            <CardDescription>
              {mode === 'signin'
                ? 'Your study sets, mastery streaks, and assignments are saved privately.'
                : 'Start building source-grounded study decks with Supabase Auth.'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <Alert variant="destructive">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}
              {notice && (
                <Alert>
                  <AlertDescription>{notice}</AlertDescription>
                </Alert>
              )}

              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="reader@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  required
                  minLength={6}
                  autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                  placeholder="At least 6 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>

              <Button type="submit" className="w-full" disabled={loading}>
                {loading
                  ? mode === 'signin'
                    ? 'Signing in...'
                    : 'Creating account...'
                  : mode === 'signin'
                    ? 'Sign In'
                    : 'Create Account'}
              </Button>

              <div className="text-center text-xs text-muted-foreground pt-1">
                {mode === 'signin' ? (
                  <>
                    New here?{' '}
                    <button
                      type="button"
                      className="underline text-foreground hover:opacity-80 cursor-pointer"
                      onClick={() => {
                        setMode('signup')
                        setError(null)
                        setNotice(null)
                      }}
                    >
                      Create an account
                    </button>
                  </>
                ) : (
                  <>
                    Already have an account?{' '}
                    <button
                      type="button"
                      className="underline text-foreground hover:opacity-80 cursor-pointer"
                      onClick={() => {
                        setMode('signin')
                        setError(null)
                        setNotice(null)
                      }}
                    >
                      Sign in
                    </button>
                  </>
                )}
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

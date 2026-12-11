import { AlertTriangle, CheckCircle2, Globe } from 'lucide-react'
import type { GroundingStatus } from '../../shared/schemas'
import { Badge } from '@/components/ui/badge'

export function GroundingBadge({ status }: { status: GroundingStatus }) {
  if (status === 'verified') {
    return (
      <Badge
        variant="secondary"
        className="gap-1 border border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300"
      >
        <CheckCircle2 className="h-3 w-3" />
        Verified Quote
      </Badge>
    )
  }

  if (status === 'inferred') {
    return (
      <Badge
        variant="secondary"
        className="gap-1 border border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900 dark:bg-amber-950/60 dark:text-amber-300"
      >
        <AlertTriangle className="h-3 w-3" />
        Inferred
      </Badge>
    )
  }

  return (
    <Badge
      variant="secondary"
      className="gap-1 border border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
    >
      <Globe className="h-3 w-3" />
      Topic Knowledge
    </Badge>
  )
}

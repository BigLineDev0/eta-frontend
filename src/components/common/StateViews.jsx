import { CircleAlert, RotateCcw, SearchX } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { cn } from '@/utils/cn'

/** Squelette de cartes pendant un chargement. */
export function CardGridSkeleton({ count = 3, className }) {
  return (
    <div className={cn('grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3', className)} aria-busy="true" aria-live="polite">
      <span className="sr-only">Chargement en cours…</span>
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="overflow-hidden rounded-lg border border-line bg-white" aria-hidden="true">
          <div className="aspect-[16/10] animate-pulse bg-sunken" />
          <div className="flex flex-col gap-3 p-6">
            <div className="h-3 w-1/3 animate-pulse rounded-sm bg-sunken" />
            <div className="h-5 w-3/4 animate-pulse rounded-sm bg-sunken" />
            <div className="h-3 w-full animate-pulse rounded-sm bg-sunken" />
            <div className="h-3 w-5/6 animate-pulse rounded-sm bg-sunken" />
          </div>
        </div>
      ))}
    </div>
  )
}

export function EmptyState({ title = 'Aucun résultat', description, action, icon: Icon = SearchX, className }) {
  return (
    <div
      className={cn(
        'flex flex-col items-center gap-3 rounded-xl border border-dashed border-line-strong bg-surface px-6 py-14 text-center',
        className,
      )}
    >
      <span className="grid size-12 place-items-center rounded-full bg-white text-blue-600 shadow-sm">
        <Icon className="size-6" aria-hidden="true" />
      </span>
      <h3 className="text-h4 font-semibold">{title}</h3>
      {description && <p className="max-w-[48ch] text-small text-muted">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  )
}

export function ErrorState({ title = 'Le contenu n’a pas pu être chargé', error, onRetry, className }) {
  return (
    <div
      role="alert"
      className={cn('flex flex-col items-center gap-3 rounded-xl border border-danger-line bg-danger-bg px-6 py-12 text-center', className)}
    >
      <CircleAlert className="size-7 text-danger" aria-hidden="true" />
      <h3 className="text-h4 font-semibold text-text">{title}</h3>
      {error?.message && <p className="max-w-[52ch] text-small text-muted">{error.message}</p>}
      {onRetry && (
        <Button variant="secondary" size="sm" icon={RotateCcw} iconPosition="left" onClick={onRetry} className="mt-2">
          Réessayer
        </Button>
      )}
    </div>
  )
}

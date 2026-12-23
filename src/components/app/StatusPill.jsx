import { cn } from '@/utils/cn'

const TONES = {
  success: 'bg-success-bg text-success',
  warning: 'bg-warning-bg text-warning',
  danger: 'bg-danger-bg text-danger',
  info: 'bg-blue-100 text-blue-800',
  accent: 'bg-orange-100 text-orange-700',
  neutral: 'bg-sunken text-muted',
}

/** Étiquette de statut : le libellé porte l'information, la couleur ne fait que l'accompagner. */
export function StatusPill({ tone = 'neutral', children, className }) {
  return (
    <span
      className={cn(
        'inline-flex min-h-6 max-w-full shrink-0 items-center rounded-sm px-2 py-0.5 text-caption font-medium',
        TONES[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}

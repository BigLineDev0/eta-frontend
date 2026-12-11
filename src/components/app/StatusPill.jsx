import { cn } from '@/utils/cn'

const TONES = {
  success: 'bg-success-bg text-success',
  warning: 'bg-warning-bg text-warning',
  danger: 'bg-danger-bg text-danger',
  info: 'bg-blue-100 text-blue-800',
  accent: 'bg-orange-100 text-orange-700',
  neutral: 'bg-sunken text-muted',
}

const DOTS = {
  success: 'bg-success',
  warning: 'bg-orange-500',
  danger: 'bg-danger',
  info: 'bg-blue-600',
  accent: 'bg-orange-500',
  neutral: 'bg-disabled',
}

/** Étiquette de statut : pastille + libellé (jamais la couleur seule). */
export function StatusPill({ tone = 'neutral', children, className }) {
  return (
    <span
      className={cn(
        'inline-flex h-6 shrink-0 items-center gap-1.5 rounded-sm px-2 text-caption font-semibold whitespace-nowrap',
        TONES[tone],
        className,
      )}
    >
      <span aria-hidden="true" className={cn('size-1.5 rounded-full', DOTS[tone])} />
      {children}
    </span>
  )
}

import { cn } from '@/utils/cn'

/**
 * Surtitre de section (DS) : 600 12 px, capitales, interlettrage 12 %,
 * bleu royal, précédé d'un trait orange de 24 × 2 px.
 */
export function Eyebrow({ tone = 'default', className, children }) {
  return (
    <p
      className={cn(
        'inline-flex items-center gap-3 text-overline font-semibold uppercase',
        tone === 'light' ? 'text-blue-200' : 'text-blue-600',
        className,
      )}
    >
      <span aria-hidden="true" className={cn('h-0.5 w-6 shrink-0', tone === 'light' ? 'bg-orange-400' : 'bg-orange-500')} />
      {children}
    </p>
  )
}

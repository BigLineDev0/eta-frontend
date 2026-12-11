import { cn } from '@/utils/cn'

const TONES = {
  info: 'bg-blue-100 text-blue-800',
  accent: 'bg-orange-100 text-orange-700',
  neutral: 'bg-sunken text-text',
  onDark: 'bg-white/12 text-white',
}

/** Badge (DS) : 24 px de haut, rayon 4, Inter 600 12 px. */
export function Badge({ tone = 'info', className, children }) {
  return (
    <span
      className={cn(
        'inline-flex h-6 items-center gap-1.5 rounded-sm px-2.5 text-overline font-semibold tracking-normal',
        TONES[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}

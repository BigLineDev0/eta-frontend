import { cn } from '@/utils/cn'

/**
 * Jauge d'un ratio (0 → 1) : la piste est un ton clair de la même rampe que le remplissage.
 * `thresholds` : en dessous de `warning`, le remplissage passe en orange ; sous `danger`, en rouge.
 */
export function Meter({ value, label, thresholds = { warning: 0.85, danger: 0.7 }, size = 'md', className }) {
  const ratio = value === null || value === undefined ? 0 : Math.max(0, Math.min(1, value))
  const tone = value === null ? 'none' : ratio < thresholds.danger ? 'danger' : ratio < thresholds.warning ? 'warning' : 'ok'
  return (
    <div
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(ratio * 100)}
      className={cn(
        'w-full overflow-hidden rounded-full',
        size === 'sm' ? 'h-1.5' : 'h-2',
        { ok: 'bg-blue-100', warning: 'bg-orange-100', danger: 'bg-danger-bg', none: 'bg-sunken' }[tone],
        className,
      )}
    >
      <div
        className={cn(
          'h-full rounded-full transition-[width] duration-700 ease-out-soft',
          { ok: 'bg-blue-600', warning: 'bg-orange-500', danger: 'bg-danger', none: 'bg-transparent' }[tone],
        )}
        style={{ width: `${ratio * 100}%` }}
      />
    </div>
  )
}

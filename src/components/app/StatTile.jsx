import { cn } from '@/utils/cn'

/** Indicateur chiffré : un libellé, une valeur, un repère. Pas de graphique quand un nombre suffit. */
export function StatTile({ label, value, hint, emphasis = false, className }) {
  return (
    <div className={cn('flex flex-col gap-2 rounded-lg border border-line bg-white p-5', className)}>
      <p className="text-small text-muted">{label}</p>
      <p className={cn('text-[1.75rem] leading-none font-semibold tabular', emphasis ? 'text-orange-700' : 'text-blue-800')}>{value}</p>
      {hint && <p className="text-caption text-muted">{hint}</p>}
    </div>
  )
}

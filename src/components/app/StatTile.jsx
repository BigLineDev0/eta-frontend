import { cn } from '@/utils/cn'

/** Indicateur chiffré : un libellé, une valeur, un repère, et une icône facultative. */
export function StatTile({ label, value, hint, icon: Icon, emphasis = false, className }) {
  return (
    <div className={cn('flex flex-col gap-3 rounded-xl border border-line bg-white p-5', className)}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-small text-muted">{label}</p>
        {Icon && (
          <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-blue-100 text-blue-800">
            <Icon className="size-5" aria-hidden="true" />
          </span>
        )}
      </div>
      <p className={cn('font-display text-[1.75rem] leading-none font-extrabold tabular', emphasis ? 'text-orange-700' : 'text-blue-900')}>
        {value}
      </p>
      {hint && <p className="text-caption text-muted">{hint}</p>}
    </div>
  )
}

import { cn } from '@/utils/cn'

/**
 * Barres horizontales classées, une seule teinte. Valeur écrite en bout de ligne (lecture sans survol) ;
 * `highlight` met une entrée en avant, les autres passent en gris. Liste sémantique = vue tableau.
 * items : [{ id, label, value, detail }]
 */
export function BarList({ items, max, highlight, formatValue = String, label }) {
  const top = max ?? Math.max(...items.map((item) => item.value), 1)
  return (
    <ul className="flex flex-col gap-4" aria-label={label}>
      {items.map((item) => {
        const muted = highlight && highlight !== item.id
        return (
          <li key={item.id} className="flex flex-col gap-1.5">
            <div className="flex items-baseline justify-between gap-3 text-small">
              <span className={cn('min-w-0', muted ? 'text-muted' : 'font-semibold text-text')}>{item.label}</span>
              <span className="shrink-0 text-text tabular">
                <span className="font-semibold">{formatValue(item.value)}</span>
                {item.detail && <span className="ml-1.5 text-caption text-muted">{item.detail}</span>}
              </span>
            </div>
            <div className="h-2 rounded-r-[4px] bg-sunken" aria-hidden="true">
              <div
                className={cn('h-full rounded-r-[4px]', muted ? 'bg-line-strong' : 'bg-blue-600')}
                style={{ width: `${Math.max((item.value / top) * 100, item.value ? 2 : 0)}%` }}
              />
            </div>
          </li>
        )
      })}
    </ul>
  )
}

import { cn } from '@/utils/cn'

/** Filtres en ligne (boutons à bascule) avec compteurs ; défile horizontalement sur petit écran. */
export function FilterTabs({ options, value, onChange, label, className }) {
  return (
    <div role="group" aria-label={label} className={cn('-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1', className)}>
      {options.map((option) => {
        const active = option.id === value
        return (
          <button
            key={option.id}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.id)}
            className={cn(
              'inline-flex h-9 shrink-0 items-center gap-2 rounded-md border px-3 text-small font-medium whitespace-nowrap transition-colors duration-200',
              active
                ? 'border-blue-800 bg-blue-800 text-white'
                : 'border-line bg-white text-text hover:border-line-strong hover:text-blue-800',
            )}
          >
            {option.label}
            {option.count !== undefined && (
              <span className={cn('tabular rounded-sm px-1.5 text-caption', active ? 'bg-white/15 text-white' : 'bg-sunken text-muted')}>
                {option.count}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}

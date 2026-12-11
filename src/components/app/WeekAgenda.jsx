import { ChevronLeft, ChevronRight, MapPin } from 'lucide-react'
import { addDays, formatClock, formatDayShort, formatWeekday, sameDay, startOfWeek, TODAY } from '@/demo/time'
import { cn } from '@/utils/cn'

/**
 * Semaine du lundi au samedi : colonnes dès 1100 px, liste par jour en dessous.
 * `renderSeance(seance)` : contenu complémentaire d'une séance (statut, présence, lien d'appel…).
 */
export function WeekAgenda({ seances, weekStart = startOfWeek(TODAY), onWeekChange, renderSeance, labelOf }) {
  const days = Array.from({ length: 6 }, (_, index) => addDays(weekStart, index))
  const label = `Semaine du ${formatDayShort(weekStart)} au ${formatDayShort(addDays(weekStart, 5))}`

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-small font-semibold text-text">{label}</p>
        {onWeekChange && (
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => onWeekChange(addDays(weekStart, -7))}
              aria-label="Semaine précédente"
              className="grid size-9 place-items-center rounded-md border border-line bg-white text-blue-800 hover:border-line-strong"
            >
              <ChevronLeft className="size-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onWeekChange(startOfWeek(TODAY))}
              className="h-9 rounded-md border border-line bg-white px-3 text-small font-medium text-blue-800 hover:border-line-strong"
            >
              Aujourd’hui
            </button>
            <button
              type="button"
              onClick={() => onWeekChange(addDays(weekStart, 7))}
              aria-label="Semaine suivante"
              className="grid size-9 place-items-center rounded-md border border-line bg-white text-blue-800 hover:border-line-strong"
            >
              <ChevronRight className="size-4" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      <ol className="grid gap-3 lg:grid-cols-6 lg:gap-2">
        {days.map((date) => {
          const items = seances.filter((seance) => sameDay(seance.start, date))
          const today = sameDay(date, TODAY)
          return (
            <li
              key={date.toISOString()}
              className={cn('flex flex-col gap-2 rounded-lg p-3 lg:min-h-36', today ? 'bg-blue-100/70 ring-1 ring-blue-200' : 'bg-surface')}
            >
              <p className="flex items-baseline justify-between gap-2 text-caption">
                <span className={cn('font-semibold', today ? 'text-blue-800' : 'text-text')}>{formatWeekday(date)}</span>
                <span className="text-subtle tabular">{date.getDate()}</span>
              </p>
              {items.length === 0 && <p className="text-caption text-subtle lg:pt-2">—</p>}
              {items.map((seance) => (
                <article
                  key={seance.id}
                  className={cn(
                    'flex flex-col gap-1.5 rounded-md border-l-2 bg-white p-2.5 shadow-sm',
                    seance.status === 'annulee' ? 'border-l-disabled opacity-70' : 'border-l-blue-600',
                  )}
                >
                  <p className="text-caption font-semibold text-blue-800 tabular">
                    {formatClock(seance.start)}–{formatClock(seance.end)}
                  </p>
                  <p className={cn('text-small leading-snug font-medium text-text', seance.status === 'annulee' && 'line-through')}>
                    {labelOf ? labelOf(seance) : seance.title}
                  </p>
                  <p className="flex items-center gap-1 text-caption text-muted">
                    <MapPin className="size-3 shrink-0" aria-hidden="true" />
                    {seance.room}
                  </p>
                  {renderSeance?.(seance)}
                </article>
              ))}
            </li>
          )
        })}
      </ol>
    </div>
  )
}

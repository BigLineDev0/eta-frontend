import { addDays, formatClock, formatDayShort, formatWeekday, sameDay, startOfWeek, TODAY } from '@/demo/time'
import { cn } from '@/utils/cn'
import { isCancelled } from './calendarRange'

/** Une séance : horaire, intitulé, salle, et contenu propre à la page (statut, appel, actions). */
export function SeanceCard({ seance, renderSeance, labelOf }) {
  return (
    <article
      className={cn(
        'flex min-w-0 flex-col gap-1.5 rounded-md border border-line bg-white p-2.5 break-words',
        isCancelled(seance) && 'opacity-70',
      )}
    >
      <p className="text-caption font-semibold text-blue-800 tabular">
        {formatClock(seance.start)}–{formatClock(seance.end)}
      </p>
      <p className={cn('text-small leading-snug font-medium text-text', isCancelled(seance) && 'line-through')}>
        {labelOf ? labelOf(seance) : seance.title}
      </p>
      <p className="text-caption text-muted">{seance.room}</p>
      {renderSeance?.(seance)}
    </article>
  )
}

/**
 * Semaine du lundi au samedi (dimanche compris s'il porte une séance) : colonnes dès 1100 px, liste par
 * jour en dessous. `bare` : sans titre (le calendrier affiche le sien).
 * `renderSeance(seance)` : contenu complémentaire d'une séance (statut, présence, lien d'appel…).
 */
export function WeekAgenda({ seances, weekStart = startOfWeek(TODAY), renderSeance, labelOf, bare = false }) {
  const sunday = addDays(weekStart, 6)
  const length = seances.some((seance) => sameDay(seance.start, sunday)) ? 7 : 6
  const days = Array.from({ length }, (_, index) => addDays(weekStart, index))

  return (
    <div className="flex flex-col gap-4">
      {!bare && (
        <p className="text-small font-semibold text-text">
          Semaine du {formatDayShort(weekStart)} au {formatDayShort(addDays(weekStart, 5))}
        </p>
      )}
      <ol className={cn('grid gap-3 lg:gap-2', length === 7 ? 'lg:grid-cols-7' : 'lg:grid-cols-6')}>
        {days.map((date) => {
          const items = seances.filter((seance) => sameDay(seance.start, date))
          const today = sameDay(date, TODAY)
          return (
            <li
              key={date.toISOString()}
              className={cn(
                'flex min-w-0 flex-col gap-2 rounded-lg p-3 lg:min-h-36 lg:p-2',
                today ? 'bg-blue-100/70 ring-1 ring-blue-200' : 'bg-surface',
              )}
            >
              <p className="flex items-baseline justify-between gap-2 text-caption">
                <span className={cn('font-semibold', today ? 'text-blue-800' : 'text-text')}>{formatWeekday(date)}</span>
                <span className="text-subtle tabular">{date.getDate()}</span>
              </p>
              {items.length === 0 && <p className="text-caption text-subtle lg:pt-2">—</p>}
              {items.map((seance) => (
                <SeanceCard key={seance.id} seance={seance} renderSeance={renderSeance} labelOf={labelOf} />
              ))}
            </li>
          )
        })}
      </ol>
    </div>
  )
}

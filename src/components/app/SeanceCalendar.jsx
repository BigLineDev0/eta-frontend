import { ChevronLeft, ChevronRight } from 'lucide-react'
import { addDays, daysBetween, formatClock, formatDayLong, sameDay, TODAY } from '@/demo/time'
import { cn } from '@/utils/cn'
import { CALENDAR_VIEWS, calendarRange, calendarTitle, isCancelled, shiftDate } from './calendarRange'
import { SeanceCard, WeekAgenda } from './WeekAgenda'

const STEP_LABELS = {
  day: ['Jour précédent', 'Jour suivant'],
  week: ['Semaine précédente', 'Semaine suivante'],
  month: ['Mois précédent', 'Mois suivant'],
}
const CONTROL = 'h-9 rounded-md border border-line bg-white text-blue-800 transition-colors hover:border-line-strong'
const WEEKDAYS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim']
const MAX_PER_DAY = 3

/**
 * Calendrier des séances par jour, semaine ou mois (PLN-002). La page garde la vue et la date, et
 * charge les séances de `calendarRange(view, date)` ; un jour du mois ouvre la vue du jour.
 */
export function SeanceCalendar({ view, date, onNavigate, seances, renderSeance, labelOf }) {
  const [previous, next] = STEP_LABELS[view]
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-body font-semibold text-text" aria-live="polite">
          {calendarTitle(view, date)}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <div role="group" aria-label="Affichage du calendrier" className="flex rounded-md border border-line bg-white p-0.5">
            {CALENDAR_VIEWS.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={item.id === view}
                onClick={() => onNavigate({ view: item.id, date })}
                className={cn(
                  'h-8 rounded-sm px-3 text-small font-medium transition-colors',
                  item.id === view ? 'bg-blue-800 text-white' : 'text-text hover:text-blue-800',
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onNavigate({ view, date: shiftDate(view, date, -1) })}
              aria-label={previous}
              className={cn(CONTROL, 'grid w-9 place-items-center')}
            >
              <ChevronLeft className="size-4" aria-hidden="true" />
            </button>
            <button type="button" onClick={() => onNavigate({ view, date: TODAY })} className={cn(CONTROL, 'px-3 text-small font-medium')}>
              Aujourd’hui
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ view, date: shiftDate(view, date, 1) })}
              aria-label={next}
              className={cn(CONTROL, 'grid w-9 place-items-center')}
            >
              <ChevronRight className="size-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
      {view === 'day' && <DayList date={date} seances={seances} renderSeance={renderSeance} labelOf={labelOf} />}
      {view === 'week' && (
        <WeekAgenda seances={seances} weekStart={calendarRange('week', date).from} renderSeance={renderSeance} labelOf={labelOf} bare />
      )}
      {view === 'month' && (
        <MonthGrid date={date} seances={seances} labelOf={labelOf} onOpenDay={(day) => onNavigate({ view: 'day', date: day })} />
      )}
    </div>
  )
}

function DayList({ date, seances, renderSeance, labelOf }) {
  const items = seances.filter((seance) => sameDay(seance.start, date))
  if (items.length === 0) return <p className="rounded-lg bg-surface px-4 py-8 text-center text-small text-muted">Aucune séance ce jour.</p>
  return (
    <ol className="flex flex-col gap-3">
      {items.map((seance) => (
        <li key={seance.id}>
          <SeanceCard seance={seance} renderSeance={renderSeance} labelOf={labelOf} />
        </li>
      ))}
    </ol>
  )
}

function MonthGrid({ date, seances, labelOf, onOpenDay }) {
  const { from, to } = calendarRange('month', date)
  const days = Array.from({ length: daysBetween(from, to) + 1 }, (_, index) => addDays(from, index))
  return (
    <div>
      <div aria-hidden="true" className="grid grid-cols-7 border-b border-line pb-2 text-center text-caption font-semibold text-muted">
        {WEEKDAYS.map((day) => (
          <span key={day}>{day}</span>
        ))}
      </div>
      <ol className="grid grid-cols-7 border-l border-line">
        {days.map((day) => {
          const items = seances.filter((seance) => sameDay(seance.start, day))
          const outside = day.getMonth() !== date.getMonth()
          const today = sameDay(day, TODAY)
          const count = items.length === 0 ? 'aucune séance' : `${items.length} séance${items.length > 1 ? 's' : ''}`
          return (
            <li key={day.toISOString()} className="min-w-0 border-r border-b border-line">
              <button
                type="button"
                onClick={() => onOpenDay(day)}
                aria-label={`${formatDayLong(day)} : ${count}`}
                className={cn(
                  'flex h-full min-h-14 w-full flex-col gap-1 p-1 text-left transition-colors hover:bg-surface md:min-h-26 md:p-1.5',
                  outside && 'bg-surface/60',
                )}
              >
                <span
                  className={cn(
                    'grid size-6 place-items-center self-center rounded-full text-caption tabular md:self-start',
                    today ? 'bg-blue-800 font-semibold text-white' : outside ? 'text-subtle' : 'font-medium text-text',
                  )}
                >
                  {day.getDate()}
                </span>
                {items.length > 0 && (
                  <span className="self-center rounded-sm bg-blue-100 px-1.5 text-caption font-semibold text-blue-800 tabular md:hidden">
                    {items.length}
                  </span>
                )}
                {items.slice(0, MAX_PER_DAY).map((seance) => (
                  <span
                    key={seance.id}
                    className={cn(
                      'hidden w-full truncate rounded-sm bg-blue-100/70 px-1.5 py-0.5 text-caption text-text md:block',
                      isCancelled(seance) && 'bg-sunken text-muted line-through',
                    )}
                  >
                    <span className="font-semibold text-blue-800 tabular">{formatClock(seance.start)}</span>{' '}
                    {labelOf ? labelOf(seance) : seance.title}
                  </span>
                ))}
                {items.length > MAX_PER_DAY && (
                  <span className="hidden px-1.5 text-caption text-muted md:block">+ {items.length - MAX_PER_DAY} autres</span>
                )}
              </button>
            </li>
          )
        })}
      </ol>
    </div>
  )
}

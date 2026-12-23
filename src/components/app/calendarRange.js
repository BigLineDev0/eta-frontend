import { addDays, formatDayLong, formatDayShort, formatMonth, startOfDay, startOfWeek } from '@/demo/time'

/** Vues du calendrier (PLN-002). */
export const CALENDAR_VIEWS = [
  { id: 'day', label: 'Jour' },
  { id: 'week', label: 'Semaine' },
  { id: 'month', label: 'Mois' },
]

const firstOfMonth = (date) => new Date(date.getFullYear(), date.getMonth(), 1)

/** Premier et dernier jours affichés ; le mois est complété par les jours des semaines entamées. */
export function calendarRange(view, date) {
  if (view === 'day') return { from: startOfDay(date), to: startOfDay(date) }
  if (view === 'week') return { from: startOfWeek(date), to: addDays(startOfWeek(date), 6) }
  const from = startOfWeek(firstOfMonth(date))
  const last = new Date(date.getFullYear(), date.getMonth() + 1, 0)
  return { from, to: addDays(startOfWeek(last), 6) }
}

/** Date de la période suivante (`step` 1) ou précédente (-1). */
export function shiftDate(view, date, step) {
  if (view === 'day') return addDays(date, step)
  if (view === 'week') return addDays(date, 7 * step)
  return new Date(date.getFullYear(), date.getMonth() + step, 1)
}

export function calendarTitle(view, date) {
  if (view === 'day') return formatDayLong(date)
  if (view === 'month') return formatMonth(date)
  const { from } = calendarRange('week', date)
  return `Semaine du ${formatDayShort(from)} au ${formatDayShort(addDays(from, 5))}`
}

/** Séance annulée ou reportée (codes du prototype et de l'API) : affichée barrée. */
export const isCancelled = (seance) => ['annulee', 'cancelled', 'postponed'].includes(seance.status)

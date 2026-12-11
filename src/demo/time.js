/**
 * Dates du prototype : toutes les données d'exemple sont calculées à partir du jour
 * de la démonstration, pour que « aujourd'hui », « cette semaine » et les retards
 * restent cohérents quel que soit le jour où l'on ouvre l'interface.
 */
export const startOfDay = (date) => {
  const copy = new Date(date)
  copy.setHours(0, 0, 0, 0)
  return copy
}

export const TODAY = startOfDay(new Date())

export const addDays = (date, days) => {
  const copy = new Date(date)
  copy.setDate(copy.getDate() + days)
  return copy
}

/** Date à une heure donnée (« 16:30 »). */
export const at = (date, time) => {
  const [hours, minutes] = time.split(':').map(Number)
  const copy = new Date(date)
  copy.setHours(hours, minutes, 0, 0)
  return copy
}

/** Lundi de la semaine de `date`. */
export const startOfWeek = (date) => {
  const day = startOfDay(date)
  const offset = (day.getDay() + 6) % 7
  return addDays(day, -offset)
}

export const sameDay = (a, b) => startOfDay(a).getTime() === startOfDay(b).getTime()

export const daysBetween = (from, to) => Math.round((startOfDay(to) - startOfDay(from)) / 86_400_000)

const formatters = {
  weekday: new Intl.DateTimeFormat('fr-FR', { weekday: 'long' }),
  dayShort: new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' }),
  dayLong: new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }),
  date: new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }),
  dateShort: new Intl.DateTimeFormat('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' }),
  monthShort: new Intl.DateTimeFormat('fr-FR', { month: 'short' }),
  month: new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' }),
  time: new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit' }),
}

const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1)

export const formatDayShort = (date) => formatters.dayShort.format(date).replace(/\.$/, '')
export const formatDayLong = (date) => capitalize(formatters.dayLong.format(date))
export const formatDate = (date) => formatters.date.format(date)
export const formatDateShort = (date) => formatters.dateShort.format(date)
export const formatMonth = (date) => capitalize(formatters.month.format(date))
export const formatMonthShort = (date) => capitalize(formatters.monthShort.format(date).replace(/\.$/, ''))
export const formatTime = (date) => formatters.time.format(date).replace(':', ' h ')
/** Heure compacte pour les grilles (« 16:30 »). */
export const formatClock = (date) => formatters.time.format(date)
export const formatWeekday = (date) => capitalize(formatters.weekday.format(date))

/** « Aujourd'hui », « Demain », « Dans 3 jours », « Hier », « Il y a 5 jours ». */
export function formatRelativeDay(date, reference = TODAY) {
  const diff = daysBetween(reference, date)
  if (diff === 0) return 'Aujourd’hui'
  if (diff === 1) return 'Demain'
  if (diff === -1) return 'Hier'
  if (diff > 1) return diff < 7 ? `Dans ${diff} jours` : `Le ${formatDayShort(date)}`
  return -diff < 7 ? `Il y a ${-diff} jours` : `Le ${formatDayShort(date)}`
}

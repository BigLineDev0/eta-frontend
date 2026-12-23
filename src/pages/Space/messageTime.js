import { formatClock, formatRelativeDay } from '@/demo/time'

/** « Aujourd’hui à 14:05 », « Hier à 09:30 », « Le lun. 21 déc. à 18:00 ». */
export const messageTime = (date) => (date ? `${formatRelativeDay(date)} à ${formatClock(date)}` : '')

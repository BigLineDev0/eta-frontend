const DAY = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })
const DAY_TIME = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })
const TIME = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit' })

export const NEWS_KINDS = { news: 'Actualité', event: 'Événement' }

export const formatNewsDay = (value) => (value ? DAY.format(new Date(value)) : '')

/** « samedi 10 janvier à 10:00 – 13:00 » ; la fin n'est répétée en entier que si elle tombe un autre jour. */
export function formatEventWhen(start, end) {
  if (!start) return ''
  const from = new Date(start)
  const text = DAY_TIME.format(from)
  if (!end) return text
  const to = new Date(end)
  return from.toDateString() === to.toDateString() ? `${text} – ${TIME.format(to)}` : `${text} au ${DAY_TIME.format(to)}`
}

/** Paragraphes d'un texte saisi avec des lignes vides. */
export const paragraphsOf = (text = '') =>
  text
    .replace(/\r\n/g, '\n')
    .split(/\n{2,}/)
    .map((part) => part.trim())
    .filter(Boolean)

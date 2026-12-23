const fcfaFormatter = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 })

/** 10000 → « 10 000 FCFA » (espace insécable fine, chiffres tabulaires côté CSS). */
export function formatFcfa(amount) {
  if (typeof amount !== 'number' || !Number.isFinite(amount)) return null
  return `${fcfaFormatter.format(amount)} FCFA`
}

/** Initiales d'un nom complet : « Awa Ndiaye » → « AN ». */
export function initials(fullName = '') {
  return fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}

/** Normalise une chaîne pour la recherche (minuscules, sans accents). */
export function normalizeText(value = '') {
  return value.toString().normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim()
}

const longDateFormatter = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })

/**
 * Date ISO de l'API (« 2026-10-05 », ou date et heure) → objet Date local. Une date seule est lue
 * comme un jour du calendrier, sans décalage de fuseau.
 */
export function parseIsoDate(value) {
  if (!value) return null
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  const date = match ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])) : new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

/** « 2026-10-05 » → « 5 octobre 2026 » ; `null` si la date est absente ou invalide. */
export function formatIsoDate(value) {
  const date = parseIsoDate(value)
  return date ? longDateFormatter.format(date) : null
}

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

/**
 * Règles de validation des formulaires publics.
 * Chaque règle renvoie un message d'erreur (string) ou null.
 * Le backend devra appliquer ses propres validations : celles-ci servent l'ergonomie.
 */

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export const required =
  (message = 'Ce champ est obligatoire.') =>
  (value) => {
    if (typeof value === 'boolean') return value ? null : message
    return String(value ?? '').trim() ? null : message
  }

export const minLength = (min, message) => (value) =>
  String(value ?? '').trim().length >= min ? null : message || `${min} caractères minimum.`

export const maxLength = (max, message) => (value) =>
  String(value ?? '').trim().length <= max ? null : message || `${max} caractères maximum.`

export const email =
  (message = 'Adresse e-mail invalide. Exemple : nom@domaine.com') =>
  (value) => {
    const trimmed = String(value ?? '').trim()
    if (!trimmed) return null
    return EMAIL_PATTERN.test(trimmed) ? null : message
  }

/**
 * Téléphone : numéro sénégalais à 9 chiffres (ex. 77 123 45 67), avec ou sans +221,
 * ou numéro international au format +XXX… (8 à 15 chiffres).
 */
export const phone =
  (message = 'Numéro invalide. Exemple : 77 123 45 67 ou +221 77 123 45 67') =>
  (value) => {
    const raw = String(value ?? '').trim()
    if (!raw) return null
    const digits = raw.replace(/[\s.-]/g, '')
    if (/^(\+221|00221)?[37]\d{8}$/.test(digits)) return null
    if (/^(\+|00)\d{8,15}$/.test(digits)) return null
    return message
  }

/** Applique les règles d'un schéma { champ: [règles] } et renvoie { champ: message }. */
export function validate(values, schema) {
  const errors = {}
  for (const [field, rules] of Object.entries(schema)) {
    for (const rule of rules) {
      const error = rule(values[field], values)
      if (error) {
        errors[field] = error
        break
      }
    }
  }
  return errors
}

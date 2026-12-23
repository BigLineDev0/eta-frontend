/**
 * Conversion de casse entre le frontend (camelCase) et Django REST Framework (snake_case).
 *
 * Seules les clés des objets ordinaires sont converties, à toutes les profondeurs. Les valeurs ne
 * changent jamais : un statut `to_contact` reste `to_contact`. Les fichiers, `FormData`, `Blob`, dates
 * et tableaux de valeurs simples traversent sans modification.
 */

const isPlainObject = (value) => value !== null && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype

export const toCamelKey = (key) => key.replace(/_([a-z0-9])/g, (_, char) => char.toUpperCase())
export const toSnakeKey = (key) => key.replace(/[A-Z]/g, (char) => `_${char.toLowerCase()}`)

function convertKeys(value, convertKey) {
  if (Array.isArray(value)) return value.map((item) => convertKeys(item, convertKey))
  if (!isPlainObject(value)) return value
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [convertKey(key), convertKeys(item, convertKey)]))
}

/** Réponse de l'API → objets du frontend. */
export const camelize = (value) => convertKeys(value, toCamelKey)

/** Données du frontend → corps ou paramètres attendus par l'API. */
export const snakify = (value) => convertKeys(value, toSnakeKey)

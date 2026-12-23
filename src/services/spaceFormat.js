import { apiClient } from './api/client'

/**
 * Conversions communes aux espaces privés (apprenant, formateur, équipe) : nombres décimaux reçus en
 * texte, dates ISO, jours au format `AAAA-MM-JJ`, séances. Aucune règle métier : le serveur calcule.
 */

export const toNumber = (value) => (value === null || value === undefined || value === '' ? null : Number(value))
export const toDate = (value) => (value ? new Date(value) : null)

export const isoDay = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

export function normalizeSeance(seance) {
  return {
    id: seance.id,
    cohortId: seance.cohort?.id ?? null,
    promotionLabel: seance.cohort ? seance.cohort.shortName || seance.cohort.name : null,
    start: toDate(seance.startsAt),
    end: toDate(seance.endsAt),
    title: seance.title || seance.module?.title || 'Séance',
    room: seance.room?.name ?? (seance.deliveryMode === 'en-ligne' ? 'En ligne' : 'Lieu à confirmer'),
    onlineUrl: seance.onlineUrl || null,
    trainer: seance.trainer?.fullName ?? null,
    status: seance.status,
    attendanceTakenAt: toDate(seance.attendanceTakenAt),
  }
}

/** Liste paginée de l'API (`{ count, next, results }`) lue en entier, par pages de 100. */
export async function listAll(url, params = {}) {
  const items = []
  for (let page = 1; ; page += 1) {
    const { data } = await apiClient.get(url, { params: { ...params, page, pageSize: 100 } })
    if (!Array.isArray(data.results)) return data
    items.push(...data.results)
    if (!data.next) return items
  }
}

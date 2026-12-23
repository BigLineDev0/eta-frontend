import { apiClient } from './api/client'
import { ENDPOINTS } from './api/endpoints'
import { toDate } from './spaceFormat'

/**
 * Annonces : écriture commune à l'équipe et aux formateurs (COM-001, ESP-005).
 * Un brouillon n'est visible que de son auteur ; la publication notifie les destinataires ; une annonce
 * publiée reste modifiable par son auteur (titre et message), sans nouvelle notification.
 */

export const AUDIENCES = { students: 'Apprenants', trainers: 'Formateurs', all: 'Apprenants et formateurs' }

const cohortLabel = (cohort) => (cohort ? cohort.shortName || cohort.name : null)

export function normalizeAnnouncement(item) {
  return {
    id: item.id,
    title: item.title,
    body: item.body,
    cohort: item.cohort ? { id: item.cohort.id, label: cohortLabel(item.cohort) } : null,
    audience: item.audience,
    audienceLabel: AUDIENCES[item.audience] ?? item.audience,
    authorId: item.author?.id ?? null,
    author: item.author?.fullName ?? 'Équipe ETA',
    status: item.status ?? 'published',
    isDraft: item.status === 'draft',
    at: toDate(item.publishedAt),
    editedAt: toDate(item.editedAt),
  }
}

/** Création : `publish` faux pour un brouillon. `cohortId` nul : annonce générale. */
export async function createAnnouncement({ cohortId = null, audience = 'students', title, body, publish = true }) {
  const { data } = await apiClient.post(ENDPOINTS.announcements.list, { cohort: cohortId, audience, title, body, publish })
  return normalizeAnnouncement(data)
}

/** Modification par l'auteur. Destinataires modifiables tant que l'annonce est un brouillon. */
export async function updateAnnouncement(id, { cohortId, audience, title, body }) {
  const payload = { title, body }
  if (cohortId !== undefined) payload.cohort = cohortId
  if (audience !== undefined) payload.audience = audience
  const { data } = await apiClient.patch(ENDPOINTS.announcements.detail(id), payload)
  return normalizeAnnouncement(data)
}

export async function publishAnnouncementDraft(id) {
  const { data } = await apiClient.post(ENDPOINTS.announcements.publish(id))
  return normalizeAnnouncement(data)
}

export async function deleteAnnouncementDraft(id) {
  await apiClient.delete(ENDPOINTS.announcements.detail(id))
}

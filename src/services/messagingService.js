import { apiClient } from './api/client'
import { ENDPOINTS } from './api/endpoints'
import { listAll, toDate } from './spaceFormat'

/**
 * Messagerie apprenant–formateur (COM-006). Le serveur décide qui peut écrire à qui (même session,
 * inscription suivie, affectation en cours) et qui peut lire : les deux participants, et la pédagogie
 * seulement pour un fil signalé.
 */

const cohortLabel = (cohort) => cohort?.shortName || cohort?.name || ''

const normalizeConversation = (item) => ({
  id: item.id,
  cohort: cohortLabel(item.cohort),
  other: item.other?.fullName ?? '',
  student: item.student?.fullName ?? '',
  trainer: item.trainer?.fullName ?? '',
  lastMessageAt: toDate(item.lastMessageAt),
  lastMessage: item.lastMessage ?? '',
  unread: item.unread ?? 0,
  reported: Boolean(item.reported),
})

const normalizeMessage = (item) => ({
  id: item.id,
  authorId: item.author?.id ?? null,
  author: item.author?.fullName ?? '',
  body: item.body,
  createdAt: toDate(item.createdAt),
  readAt: toDate(item.readAt),
})

export async function listConversations() {
  return (await listAll(ENDPOINTS.conversations.list)).map(normalizeConversation)
}

/** Personnes à qui écrire, par session, avec le fil existant le cas échéant. */
export async function listContacts() {
  const { data } = await apiClient.get(ENDPOINTS.conversations.contacts)
  return data.map((row) => ({
    cohortId: row.cohort.id,
    cohort: cohortLabel(row.cohort),
    personId: row.person.id,
    person: row.person.fullName,
    conversationId: row.conversation,
  }))
}

export async function startConversation({ cohortId, personId }) {
  const { data } = await apiClient.post(ENDPOINTS.conversations.list, { cohort: cohortId, person: personId })
  return normalizeConversation(data)
}

/** Messages d'un fil ; un participant marque ainsi comme lus les messages reçus. */
export async function getThread(conversationId) {
  const { data } = await apiClient.get(ENDPOINTS.conversations.messages(conversationId))
  return { access: data.access, canWrite: data.canWrite, messages: data.messages.map(normalizeMessage) }
}

export async function sendMessage(conversationId, body) {
  const { data } = await apiClient.post(ENDPOINTS.conversations.messages(conversationId), { body })
  return normalizeMessage(data)
}

export async function reportConversation(conversationId, reason) {
  const { data } = await apiClient.post(ENDPOINTS.conversations.report(conversationId), { reason })
  return normalizeConversation(data)
}

/** Fils signalés (pédagogie) : signalements en cours d'abord. */
export async function listReportedConversations() {
  const { data } = await apiClient.get(ENDPOINTS.conversations.reported)
  return data.map((item) => ({
    id: item.id,
    cohort: cohortLabel(item.cohort),
    student: item.student.fullName,
    trainer: item.trainer.fullName,
    reportedAt: toDate(item.reportedAt),
    reportedBy: item.reportedBy?.fullName ?? '',
    reason: item.reportReason,
    resolvedAt: toDate(item.resolvedAt),
    resolvedBy: item.resolvedBy?.fullName ?? null,
  }))
}

export async function resolveReport(conversationId, note) {
  await apiClient.post(ENDPOINTS.conversations.resolve(conversationId), { note })
}

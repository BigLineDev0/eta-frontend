import { apiClient } from './api/client'
import { ENDPOINTS } from './api/endpoints'
import { toDate } from './spaceFormat'

/**
 * Notifications de l'utilisateur connecté (COM-003). Le serveur ne renvoie que les siennes ; un lien
 * est une route de l'interface (ex. `/espace/apprenant/planning`).
 */

const normalize = (item) => ({
  id: item.id,
  kind: item.kind,
  title: item.title,
  body: item.body,
  link: item.link || null,
  at: toDate(item.createdAt),
  isRead: item.isRead,
})

/** Nombre de notifications non lues. */
export async function getUnreadCount() {
  const { data } = await apiClient.get(ENDPOINTS.notifications.list, { params: { unread: true, pageSize: 1 } })
  return data.count
}

/** Les plus récentes, lues ou non. */
export async function listNotifications(count = 10) {
  const { data } = await apiClient.get(ENDPOINTS.notifications.list, { params: { pageSize: count } })
  return { items: data.results.map(normalize), total: data.count }
}

export async function markNotificationRead(id) {
  const { data } = await apiClient.post(ENDPOINTS.notifications.read(id))
  return normalize(data)
}

export async function markAllNotificationsRead() {
  const { data } = await apiClient.post(ENDPOINTS.notifications.readAll)
  return data.updated
}

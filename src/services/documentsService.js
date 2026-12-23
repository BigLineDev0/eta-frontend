import { apiClient } from './api/client'
import { ENDPOINTS } from './api/endpoints'
import { downloadFile } from './api/files'
import { toDate } from './spaceFormat'

/**
 * Pièces d'une demande ou d'un dossier apprenant. `owner` : `{ student: id }` ou `{ lead: id }`.
 * Les fichiers sont privés : chaque téléchargement passe par l'API, qui vérifie les droits.
 */

const normalizeDocument = (item) => ({ ...item, createdAt: toDate(item.createdAt), author: item.uploadedBy?.fullName ?? null })

export async function listDocuments(owner) {
  const { data } = await apiClient.get(ENDPOINTS.documents.list, { params: owner })
  return data.map(normalizeDocument)
}

export async function addDocument(owner, { kind, title, file, shared }) {
  const body = new FormData()
  for (const [name, id] of Object.entries(owner)) body.append(name, String(id))
  body.append('kind', kind)
  body.append('title', title)
  body.append('file', file)
  body.append('shared_with_student', shared ? 'true' : 'false')
  const { data } = await apiClient.post(ENDPOINTS.documents.list, body)
  return normalizeDocument(data)
}

export async function shareDocument(id, shared) {
  const { data } = await apiClient.patch(ENDPOINTS.documents.detail(id), { sharedWithStudent: shared })
  return normalizeDocument(data)
}

export async function removeDocument(id, reason) {
  await apiClient.post(ENDPOINTS.documents.remove(id), { reason })
}

/** Documents que l'équipe a partagés avec l'apprenant connecté. */
export async function getMyDocuments() {
  const { data } = await apiClient.get(ENDPOINTS.me.documents)
  return data.map(normalizeDocument)
}

export function downloadDocument(document) {
  return downloadFile(ENDPOINTS.documents.download(document.id), `${document.title}.${document.fileType.toLowerCase()}`)
}

import { apiClient } from './api/client'
import { ENDPOINTS } from './api/endpoints'
import { loadSiteContent } from './siteContentService'

/**
 * Administration des contenus du site public (« Contenus du site », droit `content.manage`).
 * `kind` : `faq`, `testimonials` ou `news`. Après chaque modification, le site relit ses contenus.
 */
const refresh = (result) => {
  loadSiteContent({ force: true })
  return result
}

export async function listContent(kind, { status, page = 1, pageSize = 25 } = {}) {
  const params = { page, page_size: pageSize, ...(status ? { status } : {}) }
  const { data } = await apiClient.get(ENDPOINTS.content.collection(kind), { params })
  return data
}

const snake = (key) => key.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`)

/**
 * Enregistre un contenu (création sans `id`). `file` : `{ field, value }` pour un visuel ou une photo
 * (`value: null` le retire) ; la requête part alors en multipart.
 */
export async function saveContent(kind, id, data, file) {
  let body = data
  if (file?.value) {
    body = new FormData()
    Object.entries(data).forEach(([key, value]) => body.append(snake(key), value ?? ''))
    body.append(file.field, file.value)
  } else if (file && file.value === null) {
    body = { ...data, [file.field]: null }
  }
  const request = id ? apiClient.patch(ENDPOINTS.content.item(kind, id), body) : apiClient.post(ENDPOINTS.content.collection(kind), body)
  return refresh((await request).data)
}

export async function contentAction(kind, id, action) {
  const { data } = await apiClient.post(ENDPOINTS.content.action(kind, id, action))
  return refresh(data)
}

export async function deleteContent(kind, id) {
  await apiClient.delete(ENDPOINTS.content.item(kind, id))
  refresh()
}

export async function listSiteTexts() {
  const { data } = await apiClient.get(ENDPOINTS.content.texts)
  return data
}

export async function saveSiteText(key, { title, body }) {
  const { data } = await apiClient.put(ENDPOINTS.content.text(key), { title, body })
  return refresh(data)
}

export async function listPageSeo() {
  const { data } = await apiClient.get(ENDPOINTS.content.seo)
  return data
}

export async function savePageSeo(page, { title, description }) {
  const { data } = await apiClient.put(ENDPOINTS.content.seoPage(page), { title, description })
  return refresh(data)
}

/** Filières : textes de leur page publique (présentation, public, admission, débouchés, parcours, outils). */
export async function listFilieres() {
  const { data } = await apiClient.get(ENDPOINTS.catalog.categories)
  return data
}

export async function saveFiliere(slug, values) {
  const { data } = await apiClient.patch(ENDPOINTS.catalog.category(slug), values)
  return data
}

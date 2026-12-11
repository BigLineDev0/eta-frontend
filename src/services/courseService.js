import { env } from '@/config/env'
import { COURSES, COURSE_CATEGORIES, DELIVERY_MODES } from '@/data/courses'
import { normalizeText } from '@/utils/format'
import { apiClient } from './api/client'
import { ENDPOINTS } from './api/endpoints'
import { mockNotFound, mockResponse } from './api/mock'

/**
 * Filtre local, appliqué aux données temporaires.
 * En phase 3, ces mêmes paramètres seront envoyés en query string à l'API.
 */
function filterCourses(courses, { search, category, mode, featured } = {}) {
  const query = normalizeText(search)
  return courses.filter((course) => {
    if (featured && !course.featured) return false
    if (category && course.category !== category) return false
    if (mode && !course.deliveryModes.includes(mode)) return false
    if (query) {
      const haystack = normalizeText(`${course.title} ${course.summary} ${course.description}`)
      if (!haystack.includes(query)) return false
    }
    return true
  })
}

/** Liste des formations publiées. Paramètres : { search, category, mode, featured }. */
export async function getCourses(params = {}) {
  if (env.useMockData) return mockResponse(filterCourses(COURSES, params))
  const { data } = await apiClient.get(ENDPOINTS.courses.list, { params })
  return data
}

/** Détail d'une formation par son slug. Rejette une ApiError 404 si elle n'existe pas. */
export async function getCourseBySlug(slug) {
  if (env.useMockData) {
    const course = COURSES.find((item) => item.slug === slug)
    return course ? mockResponse(course) : mockNotFound("Cette formation n'existe pas ou n'est plus publiée.")
  }
  const { data } = await apiClient.get(ENDPOINTS.courses.detail(slug))
  return data
}

/** Référentiels de filtrage du catalogue. */
export async function getCourseFilters() {
  if (env.useMockData) return mockResponse({ categories: COURSE_CATEGORIES, deliveryModes: DELIVERY_MODES })
  const { data } = await apiClient.get(ENDPOINTS.courses.categories)
  return data
}

/** Libellés synchrones (référentiels stables) pour l'affichage. */
export const getCategoryLabel = (id) => COURSE_CATEGORIES.find((item) => item.id === id)?.label ?? id
export const getModeLabel = (id) => DELIVERY_MODES.find((item) => item.id === id)?.label ?? id

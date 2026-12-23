import { env } from '@/config/env'
import { COURSES, COURSE_CATEGORIES, DELIVERY_MODES } from '@/data/courses'
import { normalizeText } from '@/utils/format'
import { apiClient } from './api/client'
import { ENDPOINTS } from './api/endpoints'
import { mockNotFound, mockResponse } from './api/mock'

/**
 * Filtre local, appliqué aux données locales (VITE_USE_MOCK_DATA=true).
 * Avec l'API, les mêmes paramètres partent en query string.
 */
function filterCourses(courses, { search, category, mode, featured, type, level } = {}) {
  const query = normalizeText(search)
  return courses.filter((course) => {
    if (featured && !course.featured) return false
    if (category && course.category !== category) return false
    if (mode && !course.deliveryModes.includes(mode)) return false
    if (type && course.format !== type) return false
    if (level && course.levelId !== level) return false
    if (query) {
      const haystack = normalizeText(`${course.title} ${course.summary} ${course.description}`)
      if (!haystack.includes(query)) return false
    }
    return true
  })
}

/** Montant reçu de l'API (chaîne décimale, « 7500.00 ») → nombre, comme dans les données locales. */
const toAmount = (value) => (value === null || value === undefined || value === '' ? null : Number(value))

/** Forme de l'API → forme utilisée par les composants (identique aux données locales). */
function normalizeCourse(course) {
  return {
    ...course,
    // `level` reste le libellé affiché (« Débutant à intermédiaire ») ; la valeur brute est `levelId`.
    level: course.levelLabel || course.level || null,
    levelId: course.level || null,
    pricing: course.pricing
      ? { registrationFee: toAmount(course.pricing.registrationFee), monthlyFee: toAmount(course.pricing.monthlyFee) }
      : null,
  }
}

/** Paramètres envoyés à l'API : seuls les filtres renseignés. */
const queryOf = ({ search, category, mode, featured, type, level } = {}) =>
  Object.fromEntries(
    Object.entries({ search, category, mode, type, level, featured: featured || undefined }).filter(
      ([, value]) => value !== undefined && value !== '',
    ),
  )

/** Liste des formations publiées. Paramètres : { search, category (filière), type (format), level, mode, featured }. */
export async function getCourses(params = {}) {
  if (env.useMockData) return mockResponse(filterCourses(COURSES, params))
  const { data } = await apiClient.get(ENDPOINTS.courses.list, { params: queryOf(params) })
  return (Array.isArray(data) ? data : (data.results ?? [])).map(normalizeCourse)
}

/** Détail d'une formation par son slug. Rejette une ApiError 404 si elle n'existe pas. */
export async function getCourseBySlug(slug) {
  if (env.useMockData) {
    const course = COURSES.find((item) => item.slug === slug)
    return course ? mockResponse(course) : mockNotFound("Cette formation n'existe pas ou n'est plus publiée.")
  }
  const { data } = await apiClient.get(ENDPOINTS.courses.detail(slug))
  return normalizeCourse(data)
}

/** Sessions publiées et ouvertes à la préinscription d'une formation (sans montant). */
export async function getOpenSessions(courseSlug) {
  if (env.useMockData || !courseSlug) return mockResponse([])
  const { data } = await apiClient.get(ENDPOINTS.sessions.open, { params: { course: courseSlug } })
  return Array.isArray(data) ? data : (data.results ?? [])
}

/** Référentiels de filtrage du catalogue : filières, formats, niveaux, modalités. */
export async function getCourseFilters() {
  if (env.useMockData) return mockResponse({ categories: COURSE_CATEGORIES, deliveryModes: DELIVERY_MODES, formats: [], levels: [] })
  const { data } = await apiClient.get(ENDPOINTS.courses.categories)
  return { formats: [], levels: [], ...data }
}

/** Page d'une filière : présentation, public, admission, débouchés, parcours, outils. 404 si inconnue. */
export async function getFiliere(slug) {
  if (env.useMockData) return mockNotFound("Cette filière n'existe pas.")
  const { data } = await apiClient.get(ENDPOINTS.courses.category(slug))
  return data
}

/** Libellés synchrones (référentiels stables) pour l'affichage. */
export const getCategoryLabel = (id) => COURSE_CATEGORIES.find((item) => item.id === id)?.label ?? id
/** Filière d'une formation : libellé servi par l'API, sinon référentiel local. */
export const categoryLabelOf = (course) => course.categoryLabel || getCategoryLabel(course.category)
export const getModeLabel = (id) => DELIVERY_MODES.find((item) => item.id === id)?.label ?? id

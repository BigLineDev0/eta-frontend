import { getCourseBySlug, getCourseFilters, getCourses, getFiliere } from '@/services/courseService'
import { useAsync } from './useAsync'

/** Liste des formations, filtrable : { search, category (filière), type (format), level, mode, featured }. */
export function useCourses(params = {}) {
  const { search = '', category = '', type = '', level = '', mode = '', featured = false } = params
  const key = `courses?search=${search}&category=${category}&type=${type}&level=${level}&mode=${mode}&featured=${featured}`
  return useAsync(() => getCourses({ search, category, type, level, mode, featured }), key)
}

/** Référentiels du catalogue (filières, formats, niveaux, modalités). */
export function useCourseFilters() {
  return useAsync(getCourseFilters, 'course-filters')
}

/** Page d'une filière. */
export function useFiliere(slug) {
  return useAsync(() => getFiliere(slug), `filiere:${slug}`)
}

/** Détail d'une formation. */
export function useCourse(slug) {
  return useAsync(() => getCourseBySlug(slug), `course:${slug}`)
}

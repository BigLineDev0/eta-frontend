import { getCourseBySlug, getCourses } from '@/services/courseService'
import { useAsync } from './useAsync'

/** Liste des formations, filtrable : { search, category, mode, featured }. */
export function useCourses(params = {}) {
  const { search = '', category = '', mode = '', featured = false } = params
  const key = `courses?search=${search}&category=${category}&mode=${mode}&featured=${featured}`
  return useAsync(() => getCourses({ search, category, mode, featured }), key)
}

/** Détail d'une formation. */
export function useCourse(slug) {
  return useAsync(() => getCourseBySlug(slug), `course:${slug}`)
}

import { useAsync } from '@/hooks/useAsync'
import { currentEnrollment, getMyEnrollments } from '@/services/learnerService'

/**
 * Données d'un écran de l'espace apprenant (API) : l'inscription affichée, puis ce que charge `load`.
 * `key` relance le chargement quand il change (semaine affichée, nouvel envoi…).
 */
export function useLearnerQuery(key, load) {
  return useAsync(async () => {
    const enrollment = currentEnrollment(await getMyEnrollments())
    if (!enrollment) return { enrollment: null }
    return { enrollment, ...(await load(enrollment)) }
  }, `learner:${key}`)
}

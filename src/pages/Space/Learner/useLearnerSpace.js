import { useDemo } from '@/demo/demoContext'
import { courseOf, learnerById, promotionById, sessionOf } from '@/demo/selectors'

/** Contexte de l'apprenant connecté (profil de démonstration). */
export function useLearnerSpace() {
  const demo = useDemo()
  const learner = learnerById(demo.profile.personId)
  const promotion = promotionById(learner.promotionId)
  return { ...demo, learner, promotion, session: sessionOf(promotion), course: courseOf(promotion) }
}

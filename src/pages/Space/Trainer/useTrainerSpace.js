import { useDemo } from '@/demo/demoContext'
import { promotionsOfTrainer, sessionOf, trainerById } from '@/demo/selectors'

/** Contexte du formateur connecté : ses promotions (en cours et clôturées). */
export function useTrainerSpace() {
  const demo = useDemo()
  const trainer = trainerById(demo.profile.personId)
  const promotions = promotionsOfTrainer(trainer.id)
  const active = promotions.filter((promotion) => sessionOf(promotion).status === 'en-cours')
  return { ...demo, trainer, promotions, active, activeIds: active.map((promotion) => promotion.id) }
}

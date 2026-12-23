import { GraduationCap } from 'lucide-react'
import { EmptyState } from '@/components/common/StateViews'
import { SpaceLoad } from '../SpaceLoad'

/** Chargement, erreur (avec « Réessayer ») ou absence d'inscription, puis `children(data)`. */
export function LearnerLoad({ query, children }) {
  return (
    <SpaceLoad query={query}>
      {(data) =>
        data.enrollment ? (
          children(data)
        ) : (
          <EmptyState
            icon={GraduationCap}
            title="Aucune inscription en cours"
            description="Votre espace se remplira dès que l’académie aura confirmé votre inscription à une formation."
          />
        )
      }
    </SpaceLoad>
  )
}

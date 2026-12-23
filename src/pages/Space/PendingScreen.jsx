import { Cable } from 'lucide-react'
import { Panel } from '@/components/app/Panel'
import { SpaceHeader } from '@/components/app/SpaceHeader'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'

const SPACE_LABELS = { learner: 'Espace apprenant', trainer: 'Espace formateur', team: 'Espace équipe' }

/**
 * Écran d'un espace pas encore relié à l'API (intégration progressive, étape 6). Aucune donnée
 * d'exemple n'y est affichée : les données fictives du prototype ne se mêlent pas aux données réelles.
 */
export default function PendingScreen({ space, title }) {
  useDocumentMeta({ title: `${title} · ${SPACE_LABELS[space]}` })
  return (
    <div className="flex flex-col gap-6">
      <SpaceHeader title={title} />
      <Panel title="Écran en cours de raccordement">
        <p className="flex items-start gap-3 rounded-lg bg-surface px-4 py-5 text-small text-muted">
          <Cable className="mt-0.5 size-5 shrink-0 text-blue-600" aria-hidden="true" />
          Cet écran sera relié aux données de la plateforme lors d’une prochaine étape de l’intégration. En attendant, il n’affiche aucune
          donnée.
        </p>
      </Panel>
    </div>
  )
}

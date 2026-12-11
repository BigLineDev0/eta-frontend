import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Panel } from '@/components/app/Panel'
import { SpaceHeader } from '@/components/app/SpaceHeader'
import { StatusPill } from '@/components/app/StatusPill'
import { WeekAgenda } from '@/components/app/WeekAgenda'
import { SPACE_ROUTES } from '@/config/routes'
import { END_OF_TODAY, promotionById, seancesOf } from '@/demo/selectors'
import { startOfWeek, TODAY } from '@/demo/time'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { useTrainerSpace } from './useTrainerSpace'

export default function TrainerSessionsPage() {
  useDocumentMeta({ title: 'Séances et appel · Espace formateur' })
  const { state, activeIds } = useTrainerSpace()
  const [week, setWeek] = useState(() => startOfWeek(TODAY))

  return (
    <div className="flex flex-col gap-8">
      <SpaceHeader
        eyebrow="Séances et appel"
        title="Mon planning de formateur"
        description="Ouvrez une séance pour faire l’appel : présent, retard, absence justifiée ou non."
      />
      <Panel>
        <WeekAgenda
          seances={seancesOf(state, activeIds)}
          weekStart={week}
          onWeekChange={setWeek}
          labelOf={(seance) => `${promotionById(seance.promotionId).short} · ${seance.title}`}
          renderSeance={(seance) => {
            if (seance.status === 'annulee') return <StatusPill tone="neutral">Reportée</StatusPill>
            if (seance.start >= END_OF_TODAY) return null
            if (!seance.attendance)
              return (
                <Link to={SPACE_ROUTES.trainer.rollCall(seance.id)} className="self-start rounded-sm">
                  <StatusPill tone="accent">Appel à saisir</StatusPill>
                </Link>
              )
            const present = Object.values(seance.attendance).filter((status) => status === 'present' || status === 'retard').length
            return (
              <Link to={SPACE_ROUTES.trainer.rollCall(seance.id)} className="self-start rounded-sm">
                <StatusPill tone="success">
                  {present}/{Object.keys(seance.attendance).length} présents
                </StatusPill>
              </Link>
            )
          }}
        />
      </Panel>
    </div>
  )
}

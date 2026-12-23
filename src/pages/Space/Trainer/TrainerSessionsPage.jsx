import { useState } from 'react'
import { StatusPill } from '@/components/app/StatusPill'
import { env } from '@/config/env'
import { END_OF_TODAY, promotionById, seancesOf } from '@/demo/selectors'
import { TODAY } from '@/demo/time'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { PlanningBoard, RollCallPill, SessionsView } from './PlanningBoard'
import { useTrainerSpace } from './useTrainerSpace'

export default function TrainerSessionsPage() {
  useDocumentMeta({ title: 'Séances et appel · Espace formateur' })
  return env.liveSpaces ? <PlanningBoard rollCall /> : <DemoSessions />
}

/** Prototype : données d'exemple. */
function DemoSessions() {
  const { state, activeIds } = useTrainerSpace()
  const [calendar, setCalendar] = useState({ view: 'week', date: TODAY })
  return (
    <SessionsView
      seances={seancesOf(state, activeIds)}
      calendar={calendar}
      onNavigate={setCalendar}
      labelOf={(seance) => `${promotionById(seance.promotionId).short} · ${seance.title}`}
      renderSeance={(seance) => {
        if (seance.status === 'annulee') return <StatusPill tone="neutral">Reportée</StatusPill>
        if (seance.start >= END_OF_TODAY) return null
        if (!seance.attendance)
          return (
            <RollCallPill seanceId={seance.id} tone="accent">
              Appel à saisir
            </RollCallPill>
          )
        const present = Object.values(seance.attendance).filter((status) => status === 'present' || status === 'retard').length
        return (
          <RollCallPill seanceId={seance.id} tone="success">
            {present}/{Object.keys(seance.attendance).length} présents
          </RollCallPill>
        )
      }}
    />
  )
}

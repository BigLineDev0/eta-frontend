import { useState } from 'react'
import { SpaceHeader } from '@/components/app/SpaceHeader'
import { Panel } from '@/components/app/Panel'
import { StatusPill } from '@/components/app/StatusPill'
import { WeekAgenda } from '@/components/app/WeekAgenda'
import { attendanceState, seancesOf } from '@/demo/selectors'
import { startOfWeek, TODAY } from '@/demo/time'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { useLearnerSpace } from './useLearnerSpace'

export default function LearnerPlanningPage() {
  useDocumentMeta({ title: 'Planning · Espace apprenant' })
  const { state, learner, promotion } = useLearnerSpace()
  const [week, setWeek] = useState(() => startOfWeek(TODAY))
  const seances = seancesOf(state, [promotion.id])

  return (
    <div className="flex flex-col gap-8">
      <SpaceHeader
        eyebrow="Planning"
        title="Mes séances"
        description={`${promotion.name} · ${promotion.room}. Les changements de séance vous sont signalés ici et par notification.`}
      />
      <Panel>
        <WeekAgenda
          seances={seances}
          weekStart={week}
          onWeekChange={setWeek}
          renderSeance={(seance) => {
            if (seance.status === 'annulee') return <StatusPill tone="neutral">Reportée</StatusPill>
            const status = seance.attendance?.[learner.id]
            if (!status) return null
            const info = attendanceState(status)
            return <StatusPill tone={info.tone}>{info.label}</StatusPill>
          }}
        />
      </Panel>
    </div>
  )
}

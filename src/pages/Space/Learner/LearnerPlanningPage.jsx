import { useState } from 'react'
import { calendarRange } from '@/components/app/calendarRange'
import { SeanceCalendar } from '@/components/app/SeanceCalendar'
import { SpaceHeader } from '@/components/app/SpaceHeader'
import { Panel } from '@/components/app/Panel'
import { StatusPill } from '@/components/app/StatusPill'
import { env } from '@/config/env'
import { ATTENDANCE_STATUSES, labelOf, SEANCE_STATUSES } from '@/config/statusLabels'
import { attendanceState, seancesOf } from '@/demo/selectors'
import { TODAY } from '@/demo/time'
import { useAsync } from '@/hooks/useAsync'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { getMyAttendance, getMySeances } from '@/services/learnerService'
import { LearnerLoad } from './LearnerLoad'
import { useLearnerQuery } from './useLearnerQuery'
import { useLearnerSpace } from './useLearnerSpace'

export default function LearnerPlanningPage() {
  useDocumentMeta({ title: 'Planning · Espace apprenant' })
  return env.liveSpaces ? <LivePlanning /> : <DemoPlanning />
}

/** Prototype : données d'exemple. */
function DemoPlanning() {
  const { state, learner, promotion } = useLearnerSpace()
  const [calendar, setCalendar] = useState({ view: 'week', date: TODAY })
  return (
    <PlanningView
      description={`${promotion.name} · ${promotion.room}`}
      seances={seancesOf(state, [promotion.id])}
      calendar={calendar}
      onNavigate={setCalendar}
      renderSeance={(seance) => {
        if (seance.status === 'annulee') return <StatusPill tone="neutral">Reportée</StatusPill>
        const status = seance.attendance?.[learner.id]
        if (!status) return null
        const info = attendanceState(status)
        return <StatusPill tone={info.tone}>{info.label}</StatusPill>
      }}
    />
  )
}

/** Espace réel : séances de la session (annulations et reports compris) et présences saisies. */
function LivePlanning() {
  const query = useLearnerQuery('planning', async (enrollment) => ({ attendance: await getMyAttendance(enrollment) }))
  return <LearnerLoad query={query}>{(data) => <LiveCalendar {...data} />}</LearnerLoad>
}

function LiveCalendar({ enrollment, attendance }) {
  const [calendar, setCalendar] = useState({ view: 'week', date: TODAY })
  const { from, to } = calendarRange(calendar.view, calendar.date)
  const seances = useAsync(() => getMySeances(enrollment, from, to), `learner:seances:${from.toISOString()}:${to.toISOString()}`)
  const presence = Object.fromEntries(attendance.records.map((record) => [record.seance.id, record.status]))

  return (
    <PlanningView
      description={`${[enrollment.course.title, enrollment.promotionLabel].filter(Boolean).join(' · ')}`}
      seances={seances.data ?? []}
      loading={seances.isLoading}
      error={seances.isError ? seances.error : null}
      onRetry={seances.retry}
      calendar={calendar}
      onNavigate={setCalendar}
      renderSeance={(seance) => {
        if (seance.status === 'cancelled' || seance.status === 'postponed') {
          const info = labelOf(SEANCE_STATUSES, seance.status)
          return <StatusPill tone={info.tone}>{info.label}</StatusPill>
        }
        const status = presence[seance.id]
        if (!status) return null
        const info = labelOf(ATTENDANCE_STATUSES, status)
        return <StatusPill tone={info.tone}>{info.label}</StatusPill>
      }}
    />
  )
}

function PlanningView({ description, seances, calendar, onNavigate, renderSeance, loading = false, error = null, onRetry }) {
  return (
    <div className="flex flex-col gap-8">
      <SpaceHeader title="Planning" meta={description} />
      <Panel>
        <div aria-busy={loading} className={loading ? 'opacity-60 transition-opacity' : undefined}>
          {error && (
            <p role="alert" className="mb-4 rounded-lg bg-danger-bg px-4 py-3 text-small text-text">
              {error.message}{' '}
              <button type="button" onClick={onRetry} className="font-semibold text-blue-600 underline-offset-2 hover:underline">
                Réessayer
              </button>
            </p>
          )}
          <SeanceCalendar {...calendar} onNavigate={onNavigate} seances={seances} renderSeance={renderSeance} />
        </div>
      </Panel>
    </div>
  )
}

import { DataList } from '@/components/app/DataList'
import { formatGrade, formatPercent } from '@/components/app/format'
import { Meter } from '@/components/app/Meter'
import { Panel } from '@/components/app/Panel'
import { SpaceHeader } from '@/components/app/SpaceHeader'
import { StatusPill } from '@/components/app/StatusPill'
import {
  ASSIGNMENT_TYPES,
  ATTENDANCE_STATES,
  attendanceHistory,
  attendanceRate,
  attendanceState,
  averageOf,
  gradesOf,
} from '@/demo/selectors'
import { formatDayShort, formatTime } from '@/demo/time'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { useLearnerSpace } from './useLearnerSpace'

function Figure({ label, value, children }) {
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-line bg-white p-5 md:p-6">
      <p className="text-small text-muted">{label}</p>
      <p className="text-[2.25rem] leading-none font-semibold text-blue-800">{value}</p>
      {children}
    </div>
  )
}

export default function LearnerResultsPage() {
  useDocumentMeta({ title: 'Résultats et présences · Espace apprenant' })
  const { state, learner } = useLearnerSpace()
  const grades = gradesOf(state, learner.id)
  const history = [...attendanceHistory(state, learner.id)].reverse()
  const rate = attendanceRate(state, learner.id)
  const counts = Object.fromEntries(ATTENDANCE_STATES.map((item) => [item.id, history.filter((entry) => entry.status === item.id).length]))

  return (
    <div className="flex flex-col gap-8">
      <SpaceHeader
        eyebrow="Résultats et présences"
        title="Ma progression"
        description="Vos notes, les retours de vos formateurs et l’historique de vos présences."
      />

      <div className="grid gap-4 md:grid-cols-3">
        <Figure label="Moyenne générale" value={formatGrade(averageOf(grades))}>
          <p className="text-caption text-muted">Sur {grades.length} évaluations corrigées</p>
        </Figure>
        <Figure label="Assiduité" value={formatPercent(rate)}>
          <Meter value={rate} label="Taux d’assiduité" size="sm" className="mt-1" />
        </Figure>
        <Figure label="Retards et absences" value={`${counts.retard + counts.absent}`}>
          <p className="text-caption text-muted">
            {counts.retard} retard{counts.retard > 1 ? 's' : ''}, {counts.absent} absence{counts.absent > 1 ? 's' : ''}, {counts.excuse}{' '}
            justifiée{counts.excuse > 1 ? 's' : ''}
          </p>
        </Figure>
      </div>

      <Panel title="Évaluations" id="grades">
        <DataList
          caption="Évaluations corrigées"
          rows={grades}
          rowKey={(row) => row.assignment.id}
          columns={[
            {
              key: 'title',
              header: 'Évaluation',
              render: (row) => <span className="font-semibold text-text">{row.assignment.title}</span>,
            },
            { key: 'type', header: 'Type', render: (row) => <span className="text-muted">{ASSIGNMENT_TYPES[row.assignment.type]}</span> },
            {
              key: 'date',
              header: 'Échéance',
              render: (row) => <span className="text-muted tabular">{formatDayShort(row.assignment.due)}</span>,
            },
            {
              key: 'grade',
              header: 'Note',
              render: (row) => <span className="font-semibold text-blue-800 tabular">{formatGrade(row.grade)}</span>,
            },
            {
              key: 'feedback',
              header: 'Retour du formateur',
              className: 'w-[42%]',
              render: (row) => <span className="text-muted">{row.feedback}</span>,
            },
          ]}
        />
      </Panel>

      <Panel
        title="Historique des présences"
        description="Trois dernières semaines. Un oubli ou une erreur ? Signalez-le à votre formateur."
        id="presence"
      >
        <DataList
          caption="Présences par séance"
          rows={history}
          rowKey={(row) => row.seance.id}
          columns={[
            {
              key: 'date',
              header: 'Séance',
              render: (row) => (
                <span className="flex flex-col">
                  <span className="font-semibold text-text">{formatDayShort(row.seance.start)}</span>
                  <span className="text-caption text-muted tabular">{formatTime(row.seance.start)}</span>
                </span>
              ),
            },
            { key: 'topic', header: 'Thème', render: (row) => <span className="text-muted">{row.seance.title}</span> },
            {
              key: 'status',
              header: 'Statut',
              render: (row) => {
                const info = attendanceState(row.status)
                return <StatusPill tone={info.tone}>{info.label}</StatusPill>
              },
            },
          ]}
        />
      </Panel>
    </div>
  )
}

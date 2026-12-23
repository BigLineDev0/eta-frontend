import { DataList } from '@/components/app/DataList'
import { formatGrade, formatPercent } from '@/components/app/format'
import { Meter } from '@/components/app/Meter'
import { Panel, PanelEmpty } from '@/components/app/Panel'
import { SpaceHeader } from '@/components/app/SpaceHeader'
import { StatusPill } from '@/components/app/StatusPill'
import { env } from '@/config/env'
import { ASSIGNMENT_KINDS, ATTENDANCE_STATUSES, labelOf } from '@/config/statusLabels'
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
import { getMyAttendance, getMyGrades } from '@/services/learnerService'
import { LearnerLoad } from './LearnerLoad'
import { useLearnerQuery } from './useLearnerQuery'
import { useLearnerSpace } from './useLearnerSpace'

const plural = (count, word) => `${count} ${word}${count > 1 ? 's' : ''}`

export default function LearnerResultsPage() {
  useDocumentMeta({ title: 'Résultats et présences · Espace apprenant' })
  return env.liveSpaces ? <LiveResults /> : <DemoResults />
}

/** Prototype : données d'exemple. */
function DemoResults() {
  const { state, learner } = useLearnerSpace()
  const grades = gradesOf(state, learner.id)
  const history = [...attendanceHistory(state, learner.id)].reverse()
  const counts = Object.fromEntries(ATTENDANCE_STATES.map((item) => [item.id, history.filter((entry) => entry.status === item.id).length]))
  return (
    <ResultsView
      average={averageOf(grades)}
      rate={attendanceRate(state, learner.id)}
      counts={{ late: counts.retard, absent: counts.absent, excused: counts.excuse }}
      grades={grades.map((row) => ({
        id: row.assignment.id,
        title: row.assignment.title,
        kind: ASSIGNMENT_TYPES[row.assignment.type],
        due: row.assignment.due,
        grade: row.grade,
        feedback: row.feedback,
      }))}
      history={history.map((row) => ({
        id: row.seance.id,
        start: row.seance.start,
        title: row.seance.title,
        status: attendanceState(row.status),
      }))}
      historyNote="Trois dernières semaines. Un oubli ou une erreur ? Signalez-le à votre formateur."
    />
  )
}

/** Espace réel : notes publiées et présences saisies ; moyenne et taux calculés par le serveur. */
function LiveResults() {
  const query = useLearnerQuery('results', async (enrollment) => {
    const [grades, attendance] = await Promise.all([getMyGrades(enrollment), getMyAttendance(enrollment)])
    return { grades, attendance }
  })
  return (
    <LearnerLoad query={query}>
      {({ grades, attendance }) => (
        <ResultsView
          average={grades.average}
          rate={attendance.rate}
          counts={attendance.counts}
          grades={grades.items.map((item) => ({
            id: item.assignment.id,
            title: item.assignment.title,
            kind: ASSIGNMENT_KINDS[item.assignment.kind] ?? item.assignment.kind,
            due: item.assignment.due,
            grade: item.scoreOn20,
            feedback: item.feedback,
          }))}
          history={attendance.records.map((record) => ({
            id: record.id,
            start: record.seance.start,
            title: record.seance.title,
            status: labelOf(ATTENDANCE_STATUSES, record.status),
          }))}
          historyNote="Séances dont l’appel a été saisi. Un oubli ou une erreur ? Signalez-le à votre formateur."
          rateNote={attendance.rate === null ? 'Pas encore calculable : aucun appel saisi.' : null}
        />
      )}
    </LearnerLoad>
  )
}

function Figure({ label, value, children }) {
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-line bg-white p-5 md:p-6">
      <p className="text-small text-muted">{label}</p>
      <p className="text-[2.25rem] leading-none font-semibold text-blue-800">{value}</p>
      {children}
    </div>
  )
}

function ResultsView({ average, rate, counts, grades, history, historyNote, rateNote = null }) {
  return (
    <div className="flex flex-col gap-8">
      <SpaceHeader title="Résultats et présences" />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Figure label="Moyenne générale" value={formatGrade(average)}>
          <p className="text-caption text-muted">
            Sur {plural(grades.length, 'évaluation')} corrigée{grades.length > 1 ? 's' : ''}
          </p>
        </Figure>
        <Figure label="Assiduité" value={formatPercent(rate)}>
          {rateNote ? (
            <p className="text-caption text-muted">{rateNote}</p>
          ) : (
            <Meter value={rate} label="Taux d’assiduité" size="sm" className="mt-1" />
          )}
        </Figure>
        <Figure label="Retards et absences" value={`${counts.late + counts.absent}`}>
          <p className="text-caption text-muted">
            {plural(counts.late, 'retard')}, {plural(counts.absent, 'absence')}, {counts.excused} justifiée{counts.excused > 1 ? 's' : ''}
          </p>
        </Figure>
      </div>

      <Panel title="Évaluations" id="grades">
        <DataList
          caption="Évaluations corrigées"
          rows={grades}
          empty={<PanelEmpty>Aucune note publiée pour le moment.</PanelEmpty>}
          columns={[
            { key: 'title', header: 'Évaluation', render: (row) => <span className="font-semibold text-text">{row.title}</span> },
            { key: 'type', header: 'Type', render: (row) => <span className="text-muted">{row.kind}</span> },
            { key: 'date', header: 'Échéance', render: (row) => <span className="text-muted tabular">{formatDayShort(row.due)}</span> },
            {
              key: 'grade',
              header: 'Note',
              render: (row) => <span className="font-semibold text-blue-800 tabular">{formatGrade(row.grade)}</span>,
            },
            {
              key: 'feedback',
              header: 'Retour du formateur',
              className: 'w-[42%]',
              render: (row) => <span className="text-muted">{row.feedback || '—'}</span>,
            },
          ]}
        />
      </Panel>

      <Panel title="Historique des présences" description={historyNote} id="presence">
        <DataList
          caption="Présences par séance"
          rows={history}
          empty={<PanelEmpty>Aucune présence enregistrée pour le moment.</PanelEmpty>}
          columns={[
            {
              key: 'date',
              header: 'Séance',
              render: (row) => (
                <span className="flex flex-col">
                  <span className="font-semibold text-text">{formatDayShort(row.start)}</span>
                  <span className="text-caption text-muted tabular">{formatTime(row.start)}</span>
                </span>
              ),
            },
            { key: 'topic', header: 'Thème', render: (row) => <span className="text-muted">{row.title}</span> },
            { key: 'status', header: 'Statut', render: (row) => <StatusPill tone={row.status.tone}>{row.status.label}</StatusPill> },
          ]}
        />
      </Panel>
    </div>
  )
}

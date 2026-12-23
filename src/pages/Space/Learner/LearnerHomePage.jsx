import { CircleCheckBig, Megaphone, NotebookPen, Wallet } from 'lucide-react'
import { formatGrade, formatPercent } from '@/components/app/format'
import { AttendanceBreakdown, GradeTrend } from '@/components/app/charts/DashboardCharts'
import { Meter } from '@/components/app/Meter'
import { ModuleTrack } from '@/components/app/ModuleTrack'
import { Panel, PanelEmpty } from '@/components/app/Panel'
import { SpaceHeader } from '@/components/app/SpaceHeader'
import { StatusPill } from '@/components/app/StatusPill'
import { WeekAgenda } from '@/components/app/WeekAgenda'
import { Button } from '@/components/ui/Button'
import { env } from '@/config/env'
import { SPACE_ROUTES } from '@/config/routes'
import { ASSIGNMENT_KINDS, INSTALLMENT_STATUSES, labelOf, WORK_STATUSES } from '@/config/statusLabels'
import {
  ASSIGNMENT_TYPES,
  attendanceHistory,
  attendanceRate,
  averageOf,
  billingOf,
  BILLING_STATES,
  gradesOf,
  nextSeance,
  programProgress,
  personName,
  seancesOf,
  submissionStatus,
  SUBMISSION_STATES,
} from '@/demo/selectors'
import { addDays, formatDayLong, formatRelativeDay, formatTime, startOfWeek, TODAY } from '@/demo/time'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import {
  getMyAnnouncements,
  getMyAssignments,
  getMyAttendance,
  getMyBilling,
  getMyGrades,
  getMyProgram,
  getMySeances,
} from '@/services/learnerService'
import { formatFcfa } from '@/utils/format'
import { LearnerLoad } from './LearnerLoad'
import { useLearnerQuery } from './useLearnerQuery'
import { useLearnerSpace } from './useLearnerSpace'

function NextSeance({ seance }) {
  return (
    <Panel title="Prochaine séance" action={{ label: 'Mon planning', to: SPACE_ROUTES.learner.planning }} id="next">
      {seance ? (
        <div className="flex flex-col gap-0.5">
          <p className="text-body font-semibold text-text">
            {formatRelativeDay(seance.start)}, {formatTime(seance.start)}
          </p>
          <p className="text-small text-muted">{seance.title}</p>
          <p className="text-caption text-muted">
            {seance.room} · jusqu’à {formatTime(seance.end)}
          </p>
        </div>
      ) : (
        <PanelEmpty>Aucune séance programmée pour le moment.</PanelEmpty>
      )}
    </Panel>
  )
}

export default function LearnerHomePage() {
  useDocumentMeta({ title: 'Tableau de bord · Espace apprenant' })
  return env.liveSpaces ? <LiveHome /> : <DemoHome />
}

/** Prototype : données d'exemple. */
function DemoHome() {
  const { state, learner, promotion, course } = useLearnerSpace()
  const progress = programProgress(promotion)
  const billing = billingOf(state, learner.id)
  const grades = gradesOf(state, learner.id)
  const history = attendanceHistory(state, learner.id)
  const tasks = state.assignments
    .filter((assignment) => assignment.promotionId === promotion.id)
    .map((assignment) => ({ assignment, submission: submissionStatus(assignment, learner.id) }))
    .filter(({ submission }) => ['a-rendre', 'en-retard'].includes(submission.status))
    .sort((a, b) => a.assignment.due - b.assignment.due)
  const payment = billing.next && ['bientot', 'retard'].includes(billing.next.status) ? billing.next : null

  return (
    <HomeView
      subtitle={`${course.title} · ${promotion.short}`}
      modules={progress.modules}
      next={nextSeance(state, [promotion.id])}
      seances={seancesOf(state, [promotion.id])}
      tasks={tasks.map(({ assignment, submission }) => ({
        id: assignment.id,
        title: assignment.title,
        kind: ASSIGNMENT_TYPES[assignment.type],
        due: assignment.due,
        status: SUBMISSION_STATES[submission.status],
      }))}
      payment={payment && { label: payment.label, amount: payment.amount, due: payment.due, status: BILLING_STATES[payment.status] }}
      rate={attendanceRate(state, learner.id)}
      attendanceNote={`${history.filter((entry) => entry.status !== 'absent').length} séances suivies sur ${history.length} depuis trois semaines.`}
      grades={grades.slice(0, 3).map((entry) => ({
        id: entry.assignment.id,
        title: entry.assignment.title,
        kind: ASSIGNMENT_TYPES[entry.assignment.type],
        grade: entry.grade,
      }))}
      average={averageOf(grades)}
      announcements={state.announcements
        .filter((item) => !item.promotionId || item.promotionId === promotion.id)
        .slice(0, 3)
        .map((item) => ({ ...item, author: personName(item.authorId) }))}
    />
  )
}

/** Espace réel : données de l'API, calculées par le serveur. */
function LiveHome() {
  const query = useLearnerQuery('home', async (enrollment) => {
    const from = startOfWeek(TODAY)
    const [program, seances, attendance, works, grades, billing, announcements] = await Promise.all([
      getMyProgram(enrollment),
      getMySeances(enrollment, from, addDays(from, 41)),
      getMyAttendance(enrollment),
      getMyAssignments(enrollment),
      getMyGrades(enrollment),
      getMyBilling(enrollment),
      getMyAnnouncements(enrollment, 3),
    ])
    return { program, seances, attendance, works, grades, billing, announcements }
  })

  return (
    <LearnerLoad query={query}>
      {({ enrollment, program, seances, attendance, works, grades, billing, announcements }) => {
        const now = new Date()
        const payment = billing?.installments
          .filter((item) => ['overdue', 'due_soon'].includes(item.status))
          .sort((a, b) => a.due - b.due)[0]
        const { present, late, excused, absent } = attendance.counts
        const recorded = present + late + excused + absent
        return (
          <HomeView
            subtitle={[enrollment.course.title, enrollment.promotionLabel].filter(Boolean).join(' · ')}
            modules={program?.modules ?? []}
            next={seances.find((seance) => seance.status === 'planned' && seance.start > now) ?? null}
            seances={seances}
            tasks={works
              .filter((work) => work.canSubmit && ['todo', 'missing'].includes(work.status))
              .sort((a, b) => a.assignment.due - b.assignment.due)
              .map((work) => ({
                id: work.assignment.id,
                title: work.assignment.title,
                kind: ASSIGNMENT_KINDS[work.assignment.kind] ?? work.assignment.kind,
                due: work.assignment.due,
                status: labelOf(WORK_STATUSES, work.status),
              }))}
            payment={
              payment && {
                label: payment.label,
                amount: payment.remaining,
                due: payment.due,
                status: labelOf(INSTALLMENT_STATUSES, payment.status),
              }
            }
            rate={attendance.rate}
            attendanceNote={
              recorded
                ? `${present + late} séance${present + late > 1 ? 's' : ''} suivie${present + late > 1 ? 's' : ''} sur ${recorded} depuis le début de la formation.`
                : 'Aucun appel saisi pour le moment.'
            }
            grades={[...grades.items]
              .sort((a, b) => b.publishedAt - a.publishedAt)
              .slice(0, 3)
              .map((item) => ({
                id: item.assignment.id,
                title: item.assignment.title,
                kind: ASSIGNMENT_KINDS[item.assignment.kind] ?? item.assignment.kind,
                grade: item.scoreOn20,
              }))}
            average={grades.average}
            announcements={announcements}
            attendanceCounts={attendance.counts}
            gradeHistory={[...grades.items]
              .filter((item) => item.scoreOn20 !== null && item.publishedAt)
              .sort((a, b) => a.publishedAt - b.publishedAt)
              .map((item) => ({ id: item.assignment.id, title: item.assignment.title, date: item.publishedAt, grade: item.scoreOn20 }))}
            billing={billing && { paid: billing.balances.collected, planned: billing.balances.totalPlanned }}
          />
        )
      }}
    </LearnerLoad>
  )
}

/** Accueil de l'apprenant. Le panneau « Annonces » est masqué si `announcements` vaut `null`. */
function HomeView({
  subtitle,
  modules,
  next,
  seances,
  tasks,
  payment,
  rate,
  attendanceNote,
  grades,
  average,
  announcements,
  attendanceCounts,
  gradeHistory = [],
  billing,
}) {
  return (
    <div className="flex flex-col gap-6">
      <SpaceHeader title="Tableau de bord" meta={`${formatDayLong(TODAY)} · ${subtitle}`} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {modules.length > 0 && (
          <Panel
            title="Ma formation"
            action={{ label: 'Programme', to: SPACE_ROUTES.learner.course }}
            className="lg:col-span-2"
            id="program"
            bodyClassName="justify-center"
          >
            <ModuleTrack modules={modules} />
          </Panel>
        )}
        <NextSeance seance={next} />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Panel title="À faire" className="lg:col-span-2" id="todo">
          {tasks.length === 0 && !payment ? (
            <PanelEmpty icon={CircleCheckBig}>Rien en attente : vous êtes à jour.</PanelEmpty>
          ) : (
            <ul className="flex flex-col divide-y divide-line">
              {tasks.map((task) => (
                <li key={task.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 py-3.5 first:pt-0 last:pb-0">
                  <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-blue-100 text-blue-800">
                    <NotebookPen className="size-5" aria-hidden="true" />
                  </span>
                  <div className="flex min-w-0 flex-1 basis-[calc(100%-3.5rem)] flex-col gap-0.5 sm:basis-0">
                    <p className="text-small font-semibold text-text">{task.title}</p>
                    <p className="text-caption text-muted">
                      {task.kind} · à rendre {formatRelativeDay(task.due).toLowerCase()}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 pl-14 sm:pl-0">
                    <StatusPill tone={task.status.tone}>{task.status.label}</StatusPill>
                    <Button to={`${SPACE_ROUTES.learner.assignments}?devoir=${task.id}`} variant="secondary" size="sm">
                      Déposer
                    </Button>
                  </div>
                </li>
              ))}
              {payment && (
                <li className="flex flex-wrap items-center gap-x-4 gap-y-3 py-3.5 first:pt-0 last:pb-0">
                  <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-orange-100 text-orange-700">
                    <Wallet className="size-5" aria-hidden="true" />
                  </span>
                  <div className="flex min-w-0 flex-1 basis-[calc(100%-3.5rem)] flex-col gap-0.5 sm:basis-0">
                    <p className="text-small font-semibold text-text">
                      {payment.label} · {formatFcfa(payment.amount)}
                    </p>
                    <p className="text-caption text-muted">Échéance {formatRelativeDay(payment.due).toLowerCase()}</p>
                  </div>
                  <div className="flex items-center gap-3 pl-14 sm:pl-0">
                    <StatusPill tone={payment.status.tone}>{payment.status.label}</StatusPill>
                    <Button to={SPACE_ROUTES.learner.payments} variant="secondary" size="sm">
                      Voir
                    </Button>
                  </div>
                </li>
              )}
            </ul>
          )}
        </Panel>

        <Panel title="Assiduité" action={{ label: 'Historique', to: SPACE_ROUTES.learner.results }} id="attendance">
          <p className="text-[2.75rem] leading-none font-semibold text-blue-800">{formatPercent(rate)}</p>
          <Meter value={rate} label="Taux d’assiduité" className="mt-4" />
          <p className="mt-3 text-small text-muted">{attendanceNote}</p>
          {attendanceCounts &&
            attendanceCounts.present + attendanceCounts.late + attendanceCounts.excused + attendanceCounts.absent > 0 && (
              <div className="mt-5 border-t border-line pt-5">
                <AttendanceBreakdown counts={attendanceCounts} />
              </div>
            )}
        </Panel>

        <Panel
          title="Cette semaine"
          className="lg:col-span-2"
          action={{ label: 'Planning complet', to: SPACE_ROUTES.learner.planning }}
          id="week"
        >
          <WeekAgenda seances={seances} />
        </Panel>

        <Panel title="Derniers résultats" action={{ label: 'Tout voir', to: SPACE_ROUTES.learner.results }} id="grades">
          {grades.length === 0 ? (
            <p className="text-small text-muted">Aucune note publiée pour le moment.</p>
          ) : (
            <ul className="flex flex-col divide-y divide-line">
              {grades.map((entry) => (
                <li key={entry.id} className="flex items-center justify-between gap-4 py-3 first:pt-0">
                  <div className="flex min-w-0 flex-col">
                    <p className="truncate text-small font-medium text-text">{entry.title}</p>
                    <p className="text-caption text-muted">{entry.kind}</p>
                  </div>
                  <p className="text-body font-semibold text-blue-800 tabular">{formatGrade(entry.grade)}</p>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-auto flex items-center justify-between border-t border-line pt-4 text-small">
            <span className="text-muted">Moyenne générale</span>
            <span className="font-semibold text-text tabular">{formatGrade(average)}</span>
          </p>
        </Panel>

        {gradeHistory.length > 1 && (
          <Panel title="Évolution de mes notes" className={billing?.planned ? 'lg:col-span-2' : 'lg:col-span-3'} id="grade-trend">
            <GradeTrend grades={gradeHistory} />
          </Panel>
        )}

        {billing?.planned > 0 && (
          <Panel
            title="Mes paiements"
            action={{ label: 'Détail', to: SPACE_ROUTES.learner.payments }}
            className={gradeHistory.length > 1 ? '' : 'lg:col-span-3'}
            id="billing"
          >
            <p className="text-[1.75rem] leading-none font-semibold text-blue-800 tabular">{formatFcfa(billing.paid)}</p>
            <Meter value={billing.paid / billing.planned} label="Part réglée" thresholds={{ warning: 0, danger: 0 }} className="mt-4" />
            <p className="mt-2 text-caption text-muted">réglés sur {formatFcfa(billing.planned)} prévus</p>
          </Panel>
        )}

        {announcements && (
          <Panel title="Annonces" className="lg:col-span-3" id="news">
            {announcements.length === 0 && <PanelEmpty>Aucune annonce pour le moment.</PanelEmpty>}
            <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {announcements.map((item) => (
                <li key={item.id} className="flex flex-col gap-2 rounded-lg bg-surface p-4">
                  <p className="flex items-center gap-2 text-caption text-muted">
                    <Megaphone className="size-3.5" aria-hidden="true" />
                    {item.author} · {formatRelativeDay(item.at)}
                  </p>
                  <p className="text-small font-semibold text-text">{item.title}</p>
                  <p className="line-clamp-3 text-small text-muted">{item.body}</p>
                </li>
              ))}
            </ul>
          </Panel>
        )}
      </div>
    </div>
  )
}

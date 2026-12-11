import { ArrowRight, CalendarClock, CircleCheckBig, MapPin, Megaphone, NotebookPen, Wallet } from 'lucide-react'
import photo from '@/assets/images/photos/hero-apprenante-classe.webp'
import { formatGrade, formatPercent } from '@/components/app/format'
import { Meter } from '@/components/app/Meter'
import { ModuleTrack } from '@/components/app/ModuleTrack'
import { Panel, PanelEmpty } from '@/components/app/Panel'
import { SpaceHero } from '@/components/app/SpaceHero'
import { StatusPill } from '@/components/app/StatusPill'
import { WeekAgenda } from '@/components/app/WeekAgenda'
import { Button } from '@/components/ui/Button'
import { SPACE_ROUTES } from '@/config/routes'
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
import { formatDayLong, formatRelativeDay, formatTime, TODAY } from '@/demo/time'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { formatFcfa } from '@/utils/format'
import { useLearnerSpace } from './useLearnerSpace'

function NextSeanceCard({ seance }) {
  if (!seance) return <p className="text-small text-blue-100">Aucune séance programmée pour le moment.</p>
  return (
    <>
      <p className="flex items-center gap-2 text-overline font-semibold tracking-[0.12em] text-orange-400 uppercase">
        <CalendarClock className="size-4" aria-hidden="true" />
        Prochaine séance
      </p>
      <div className="flex flex-col gap-1">
        <p className="text-h3 font-semibold text-white">
          {formatRelativeDay(seance.start)}, {formatTime(seance.start)}
        </p>
        <p className="text-small text-blue-100">{seance.title}</p>
      </div>
      <p className="flex items-center gap-2 text-caption text-blue-200">
        <MapPin className="size-3.5" aria-hidden="true" />
        {seance.room} · jusqu’à {formatTime(seance.end)}
      </p>
      <Button to={SPACE_ROUTES.learner.planning} variant="inverse" size="sm" icon={ArrowRight} className="self-start">
        Mon planning
      </Button>
    </>
  )
}

export default function LearnerHomePage() {
  useDocumentMeta({ title: 'Accueil · Espace apprenant' })
  const { state, learner, promotion, course } = useLearnerSpace()
  const progress = programProgress(promotion)
  const seances = seancesOf(state, [promotion.id])
  const next = nextSeance(state, [promotion.id])
  const billing = billingOf(state, learner.id)
  const grades = gradesOf(state, learner.id)
  const history = attendanceHistory(state, learner.id)
  const rate = attendanceRate(state, learner.id)
  const announcements = state.announcements.filter((item) => !item.promotionId || item.promotionId === promotion.id).slice(0, 3)

  const tasks = state.assignments
    .filter((assignment) => assignment.promotionId === promotion.id)
    .map((assignment) => ({ assignment, submission: submissionStatus(assignment, learner.id) }))
    .filter(({ submission }) => ['a-rendre', 'en-retard'].includes(submission.status))
    .sort((a, b) => a.assignment.due - b.assignment.due)
  const payment = billing.next && ['bientot', 'retard'].includes(billing.next.status) ? billing.next : null

  return (
    <div className="flex flex-col gap-6">
      <SpaceHero
        image={photo}
        eyebrow={formatDayLong(TODAY)}
        title={`Bonjour ${learner.firstName}`}
        description={`${course.title} · ${promotion.short}. Voici où vous en êtes et ce qui vous attend.`}
        aside={<NextSeanceCard seance={next} />}
      >
        <ModuleTrack modules={progress.modules} tone="dark" />
      </SpaceHero>

      <div className="grid gap-6 lg:grid-cols-3">
        <Panel title="À faire" description="Vos prochaines échéances, par ordre d’urgence." className="lg:col-span-2" id="todo">
          {tasks.length === 0 && !payment ? (
            <PanelEmpty icon={CircleCheckBig}>Rien en attente : vous êtes à jour.</PanelEmpty>
          ) : (
            <ul className="flex flex-col divide-y divide-line">
              {tasks.map(({ assignment, submission }) => (
                <li key={assignment.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 py-3.5 first:pt-0 last:pb-0">
                  <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-blue-100 text-blue-800">
                    <NotebookPen className="size-5" aria-hidden="true" />
                  </span>
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <p className="text-small font-semibold text-text">{assignment.title}</p>
                    <p className="text-caption text-muted">
                      {ASSIGNMENT_TYPES[assignment.type]} · à rendre {formatRelativeDay(assignment.due).toLowerCase()}
                    </p>
                  </div>
                  <StatusPill tone={SUBMISSION_STATES[submission.status].tone}>{SUBMISSION_STATES[submission.status].label}</StatusPill>
                  <Button to={`${SPACE_ROUTES.learner.assignments}?devoir=${assignment.id}`} variant="secondary" size="sm">
                    Déposer
                  </Button>
                </li>
              ))}
              {payment && (
                <li className="flex flex-wrap items-center gap-x-4 gap-y-3 py-3.5 first:pt-0 last:pb-0">
                  <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-orange-100 text-orange-700">
                    <Wallet className="size-5" aria-hidden="true" />
                  </span>
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <p className="text-small font-semibold text-text">
                      {payment.label} · {formatFcfa(payment.amount)}
                    </p>
                    <p className="text-caption text-muted">Échéance {formatRelativeDay(payment.due).toLowerCase()}</p>
                  </div>
                  <StatusPill tone={BILLING_STATES[payment.status].tone}>{BILLING_STATES[payment.status].label}</StatusPill>
                  <Button to={SPACE_ROUTES.learner.payments} variant="secondary" size="sm">
                    Voir
                  </Button>
                </li>
              )}
            </ul>
          )}
        </Panel>

        <Panel title="Assiduité" action={{ label: 'Historique', to: SPACE_ROUTES.learner.results }} id="attendance">
          <p className="text-[2.75rem] leading-none font-semibold text-blue-800">{formatPercent(rate)}</p>
          <Meter value={rate} label="Taux d’assiduité" className="mt-4" />
          <p className="mt-3 text-small text-muted">
            {history.filter((entry) => entry.status !== 'absent').length} séances suivies sur {history.length} depuis trois semaines.
          </p>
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
          <ul className="flex flex-col divide-y divide-line">
            {grades.slice(0, 3).map((entry) => (
              <li key={entry.assignment.id} className="flex items-center justify-between gap-4 py-3 first:pt-0">
                <div className="flex min-w-0 flex-col">
                  <p className="truncate text-small font-medium text-text">{entry.assignment.title}</p>
                  <p className="text-caption text-muted">{ASSIGNMENT_TYPES[entry.assignment.type]}</p>
                </div>
                <p className="text-body font-semibold text-blue-800 tabular">{formatGrade(entry.grade)}</p>
              </li>
            ))}
          </ul>
          <p className="mt-auto flex items-center justify-between border-t border-line pt-4 text-small">
            <span className="text-muted">Moyenne générale</span>
            <span className="font-semibold text-text tabular">{formatGrade(averageOf(grades))}</span>
          </p>
        </Panel>

        <Panel title="Annonces" className="lg:col-span-3" id="news">
          <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {announcements.map((item) => (
              <li key={item.id} className="flex flex-col gap-2 rounded-lg bg-surface p-4">
                <p className="flex items-center gap-2 text-caption text-muted">
                  <Megaphone className="size-3.5 text-orange-500" aria-hidden="true" />
                  {personName(item.authorId)} · {formatRelativeDay(item.at)}
                </p>
                <p className="text-small font-semibold text-text">{item.title}</p>
                <p className="line-clamp-3 text-small text-muted">{item.body}</p>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  )
}

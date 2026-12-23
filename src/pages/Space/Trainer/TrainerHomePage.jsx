import { CircleCheckBig } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Avatar } from '@/components/app/Avatar'
import { RateList } from '@/components/app/charts/DashboardCharts'
import { CounterStrip } from '@/components/app/CounterStrip'
import { formatGrade, formatPercent } from '@/components/app/format'
import { Meter } from '@/components/app/Meter'
import { ModuleTrack } from '@/components/app/ModuleTrack'
import { Panel, PanelEmpty } from '@/components/app/Panel'
import { SpaceHeader } from '@/components/app/SpaceHeader'
import { StatusPill } from '@/components/app/StatusPill'
import { Button } from '@/components/ui/Button'
import { env } from '@/config/env'
import { SPACE_ROUTES } from '@/config/routes'
import {
  learnerById,
  learnersOf,
  nextSeance,
  pendingRollCalls,
  promotionAttendanceRate,
  promotionAverage,
  promotionById,
  programProgress,
  toGrade,
} from '@/demo/selectors'
import { formatDayLong, formatDayShort, formatRelativeDay, formatTime, sameDay, TODAY } from '@/demo/time'
import { useAsync } from '@/hooks/useAsync'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import {
  getGradingQueue,
  getMyCohorts,
  getNextSeance,
  getPendingRollCalls,
  getTrainerCharts,
  listOpenAlerts,
} from '@/services/trainerService'
import { SpaceLoad } from '../SpaceLoad'
import { useTrainerSpace } from './useTrainerSpace'

const plural = (count, word) => `${word}${count > 1 ? 's' : ''}`

export default function TrainerHomePage() {
  useDocumentMeta({ title: 'Tableau de bord · Espace formateur' })
  return env.liveSpaces ? <LiveHome /> : <DemoHome />
}

/** Prototype : données d'exemple. */
function DemoHome() {
  const { state, active, activeIds } = useTrainerSpace()
  const alerts = state.alerts.filter((alert) => activeIds.includes(alert.promotionId) && alert.status !== 'cloturee')
  const next = nextSeance(state, activeIds)
  const grading = toGrade(state, activeIds)
  const learnerCount = active.reduce((sum, promotion) => sum + learnersOf(promotion.id).length, 0)

  return (
    <HomeView
      summary={`${active.length} ${plural(active.length, 'session')} en cours · ${learnerCount} apprenants suivis.`}
      next={
        next && {
          start: next.start,
          label: `${promotionById(next.promotionId).short} · ${next.title}`,
          room: next.room,
          expected: learnersOf(next.promotionId).length,
          to: SPACE_ROUTES.trainer.rollCall(next.id),
          canCall: sameDay(next.start, TODAY),
        }
      }
      rollCalls={pendingRollCalls(state, activeIds).map((seance) => ({
        id: seance.id,
        start: seance.start,
        label: `${promotionById(seance.promotionId).short} · ${seance.title}`,
      }))}
      gradingCount={grading.length}
      grading={grading.slice(0, 4).map(({ assignment, learnerId, submission }) => ({
        key: `${assignment.id}-${learnerId}`,
        name: learnerById(learnerId).name,
        title: assignment.title,
        submittedAt: submission.submittedAt,
        to: `${SPACE_ROUTES.trainer.grading}?rendu=${assignment.id}:${learnerId}`,
      }))}
      alertsCount={alerts.length}
      promotions={active.map((promotion) => {
        const rate = promotionAttendanceRate(state, promotion.id)
        return {
          id: promotion.id,
          name: promotion.name,
          meta: `${learnersOf(promotion.id).length} apprenants · ${promotion.room}`,
          modules: programProgress(promotion).modules,
          openAlerts: alerts.filter((alert) => alert.promotionId === promotion.id).length,
          stats: [
            { label: 'Assiduité', value: formatPercent(rate), ratio: rate },
            { label: 'Moyenne', value: formatGrade(promotionAverage(state, promotion.id)) },
          ],
        }
      })}
    />
  )
}

/** Espace réel : appels en attente, file de correction, alertes ouvertes et sessions en cours. */
function LiveHome() {
  const query = useAsync(async () => {
    const [cohorts, rollCalls, grading, alerts, next, charts] = await Promise.all([
      getMyCohorts({ activeOnly: true }),
      getPendingRollCalls(),
      getGradingQueue(),
      listOpenAlerts(),
      getNextSeance(),
      getTrainerCharts(),
    ])
    return { cohorts, rollCalls, grading, alerts, next, charts }
  }, 'trainer:home')

  return (
    <SpaceLoad query={query}>
      {({ cohorts, rollCalls, grading, alerts, next, charts }) => {
        const learnerCount = cohorts.reduce((sum, cohort) => sum + cohort.studentsCount, 0)
        const nextCohort = next && cohorts.find((cohort) => cohort.id === next.cohortId)
        return (
          <HomeView
            charts={charts}
            summary={
              cohorts.length
                ? `${cohorts.length} ${plural(cohorts.length, 'session')} en cours · ${learnerCount} ${plural(learnerCount, 'apprenant')} ${plural(learnerCount, 'suivi')}.`
                : 'Aucune session en cours ne vous est affectée pour le moment.'
            }
            next={
              next && {
                start: next.start,
                label: [next.promotionLabel, next.title].filter(Boolean).join(' · '),
                room: next.room,
                expected: nextCohort?.studentsCount ?? null,
                to: SPACE_ROUTES.trainer.rollCall(next.id),
                canCall: next.start <= new Date(),
              }
            }
            rollCalls={rollCalls.map((seance) => ({
              id: seance.id,
              start: seance.start,
              label: [seance.promotionLabel, seance.title].filter(Boolean).join(' · '),
            }))}
            gradingCount={grading.length}
            grading={grading.slice(0, 4).map((item) => ({
              key: item.id,
              name: item.student.fullName,
              title: item.assignment.title,
              submittedAt: item.submittedAt,
              isDraft: Boolean(item.draft),
              to: `${SPACE_ROUTES.trainer.grading}?rendu=${item.id}`,
            }))}
            alertsCount={alerts.length}
            promotions={cohorts.map((cohort) => ({
              id: cohort.id,
              name: cohort.name,
              meta: `${cohort.studentsCount} ${plural(cohort.studentsCount, 'apprenant')} · ${cohort.room}`,
              modules: cohort.modules,
              openAlerts: alerts.filter((alert) => alert.cohortId === cohort.id).length,
              stats: [
                { label: 'Travaux rendus', value: formatPercent(cohort.results.completionRate), ratio: cohort.results.completionRate },
                { label: 'Moyenne', value: formatGrade(cohort.results.average) },
              ],
            }))}
          />
        )
      }}
    </SpaceLoad>
  )
}

function NextSeance({ next }) {
  return (
    <Panel title={next && sameDay(next.start, TODAY) ? 'Séance du jour' : 'Prochaine séance'} id="next">
      {next ? (
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-0 flex-col gap-0.5">
            <p className="text-body font-semibold text-text">
              {formatRelativeDay(next.start)}, {formatTime(next.start)}
            </p>
            <p className="text-small text-muted">{next.label}</p>
            <p className="text-caption text-muted">
              {next.room}
              {next.expected !== null && ` · ${next.expected} ${plural(next.expected, 'apprenant')} ${plural(next.expected, 'attendu')}`}
            </p>
          </div>
          <Button to={next.to} size="sm">
            {next.canCall ? 'Faire l’appel' : 'Préparer la séance'}
          </Button>
        </div>
      ) : (
        <PanelEmpty>Aucune séance programmée.</PanelEmpty>
      )}
    </Panel>
  )
}

function HomeView({ summary, next, rollCalls, grading, gradingCount, alertsCount, promotions, charts }) {
  return (
    <div className="flex flex-col gap-6">
      <SpaceHeader title="Tableau de bord" meta={`${formatDayLong(TODAY)} · ${summary}`} />
      <CounterStrip
        items={[
          { to: SPACE_ROUTES.trainer.sessions, value: rollCalls.length, label: `${plural(rollCalls.length, 'appel')} à saisir` },
          { to: SPACE_ROUTES.trainer.grading, value: gradingCount, label: `${plural(gradingCount, 'rendu')} à corriger` },
          { to: SPACE_ROUTES.trainer.followUp, value: alertsCount, label: `${plural(alertsCount, 'apprenant')} à suivre` },
        ]}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="flex flex-col gap-6">
          <NextSeance next={next} />
          <Panel title="Appels à saisir" id="rollcalls">
            {rollCalls.length === 0 ? (
              <PanelEmpty icon={CircleCheckBig}>Toutes les présences sont à jour.</PanelEmpty>
            ) : (
              <ul className="flex flex-col divide-y divide-line">
                {rollCalls.map((seance) => (
                  <li key={seance.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3 first:pt-0 last:pb-0">
                    <div className="flex min-w-0 flex-1 flex-col">
                      <p className="text-small font-semibold text-text">
                        {formatDayShort(seance.start)} · {formatTime(seance.start)}
                      </p>
                      <p className="truncate text-caption text-muted">{seance.label}</p>
                    </div>
                    <Button to={SPACE_ROUTES.trainer.rollCall(seance.id)} size="sm">
                      Faire l’appel
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>

        <Panel
          title="À corriger"
          action={gradingCount ? { label: 'Toutes les corrections', to: SPACE_ROUTES.trainer.grading } : undefined}
          id="grading"
        >
          {grading.length === 0 ? (
            <PanelEmpty icon={CircleCheckBig}>Aucun rendu en attente.</PanelEmpty>
          ) : (
            <ul className="flex flex-col divide-y divide-line">
              {grading.map((item) => (
                <li key={item.key} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <Avatar name={item.name} size="sm" />
                  <div className="flex min-w-0 flex-1 flex-col">
                    <p className="flex flex-wrap items-center gap-x-2 text-small font-semibold text-text">
                      {item.name}
                      {item.isDraft && <span className="text-caption font-medium text-orange-700">· brouillon</span>}
                    </p>
                    <p className="truncate text-caption text-muted">
                      {item.title} · rendu {formatRelativeDay(item.submittedAt).toLowerCase()}
                    </p>
                  </div>
                  <Button to={item.to} variant="secondary" size="sm">
                    Corriger
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        {charts && <TrainerCharts charts={charts} />}

        <Panel
          title="Mes sessions en cours"
          className="lg:col-span-2"
          action={{ label: 'Toutes mes sessions', to: SPACE_ROUTES.trainer.promotions }}
          id="promotions"
        >
          {promotions.length === 0 ? (
            <PanelEmpty>Aucune session en cours.</PanelEmpty>
          ) : (
            <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {promotions.map((promotion) => (
                <li key={promotion.id}>
                  <Link
                    to={SPACE_ROUTES.trainer.promotion(promotion.id)}
                    className="group flex h-full flex-col gap-5 rounded-lg border border-line p-5 transition-colors hover:border-blue-600"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex flex-col">
                        <p className="text-body font-semibold text-blue-800 group-hover:text-blue-600">{promotion.name}</p>
                        <p className="text-caption text-muted">{promotion.meta}</p>
                      </div>
                      {promotion.openAlerts > 0 && <StatusPill tone="danger">{promotion.openAlerts} à suivre</StatusPill>}
                    </div>
                    <ModuleTrack modules={promotion.modules} />
                    <dl className="grid grid-cols-2 gap-4 border-t border-line pt-4">
                      {promotion.stats.map((stat) => (
                        <div key={stat.label} className="flex flex-col gap-1.5">
                          <dt className="text-caption text-muted">{stat.label}</dt>
                          <dd className="flex items-center gap-3">
                            <span className="shrink-0 text-small font-semibold text-text tabular">{stat.value}</span>
                            {stat.ratio !== undefined && stat.ratio !== null && (
                              <Meter value={stat.ratio} label={`${stat.label} · ${promotion.name}`} size="sm" />
                            )}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  )
}

/** Assiduité de ses sessions et de ses dernières séances (taux calculés par le serveur). */
function TrainerCharts({ charts }) {
  return (
    <>
      <Panel title="Présence aux dernières séances" action={{ label: 'Mes séances', to: SPACE_ROUTES.trainer.sessions }} id="recent">
        {charts.seances.length ? (
          <RateList
            label="Présence"
            items={charts.seances.map((seance) => ({
              id: seance.id,
              label: `${formatDayShort(seance.start)} · ${seance.cohort}`,
              rate: seance.rate,
            }))}
          />
        ) : (
          <PanelEmpty>Aucun appel saisi pour le moment.</PanelEmpty>
        )}
      </Panel>
      <Panel title="Assiduité par session" id="attendance">
        {charts.cohorts.length ? <RateList label="Assiduité" items={charts.cohorts} /> : <PanelEmpty>Aucune session en cours.</PanelEmpty>}
      </Panel>
    </>
  )
}

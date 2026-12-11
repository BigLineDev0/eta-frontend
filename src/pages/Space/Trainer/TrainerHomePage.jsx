import { ArrowRight, CalendarClock, CircleCheckBig, ClipboardCheck, ClipboardList, LifeBuoy, MapPin } from 'lucide-react'
import { Link } from 'react-router-dom'
import photo from '@/assets/images/photos/hero-accompagnement.webp'
import { Avatar } from '@/components/app/Avatar'
import { formatGrade, formatPercent } from '@/components/app/format'
import { Meter } from '@/components/app/Meter'
import { ModuleTrack } from '@/components/app/ModuleTrack'
import { Panel, PanelEmpty } from '@/components/app/Panel'
import { SpaceHero } from '@/components/app/SpaceHero'
import { StatusPill } from '@/components/app/StatusPill'
import { Button } from '@/components/ui/Button'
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
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { useTrainerSpace } from './useTrainerSpace'

function Counter({ to, icon: Icon, value, label }) {
  return (
    <Link
      to={to}
      className="group flex items-center gap-3 rounded-lg border border-white/12 bg-white/5 px-4 py-3 transition-colors hover:bg-white/10"
    >
      <Icon className="size-5 shrink-0 text-orange-400" aria-hidden="true" />
      <span className="text-h3 leading-none font-semibold text-white">{value}</span>
      <span className="text-small text-blue-100">{label}</span>
    </Link>
  )
}

export default function TrainerHomePage() {
  useDocumentMeta({ title: 'Accueil · Espace formateur' })
  const { state, trainer, active, activeIds } = useTrainerSpace()
  const rollCalls = pendingRollCalls(state, activeIds)
  const grading = toGrade(state, activeIds)
  const alerts = state.alerts.filter((alert) => activeIds.includes(alert.promotionId) && alert.status !== 'cloturee')
  const next = nextSeance(state, activeIds)
  const learnerCount = active.reduce((sum, promotion) => sum + learnersOf(promotion.id).length, 0)

  return (
    <div className="flex flex-col gap-6">
      <SpaceHero
        image={photo}
        eyebrow={formatDayLong(TODAY)}
        title={`Bonjour ${trainer.name.split(' ')[0]}`}
        description={`${active.length} promotion${active.length > 1 ? 's' : ''} en cours · ${learnerCount} apprenants suivis.`}
        aside={
          next && (
            <>
              <p className="flex items-center gap-2 text-overline font-semibold tracking-[0.12em] text-orange-400 uppercase">
                <CalendarClock className="size-4" aria-hidden="true" />
                {sameDay(next.start, TODAY) ? 'Séance du jour' : 'Prochaine séance'}
              </p>
              <div className="flex flex-col gap-1">
                <p className="text-h3 font-semibold text-white">
                  {formatRelativeDay(next.start)}, {formatTime(next.start)}
                </p>
                <p className="text-small text-blue-100">
                  {promotionById(next.promotionId).short} · {next.title}
                </p>
              </div>
              <p className="flex items-center gap-2 text-caption text-blue-200">
                <MapPin className="size-3.5" aria-hidden="true" />
                {next.room} · {learnersOf(next.promotionId).length} apprenants attendus
              </p>
              <Button to={SPACE_ROUTES.trainer.rollCall(next.id)} variant="inverse" size="sm" icon={ArrowRight} className="self-start">
                {sameDay(next.start, TODAY) ? 'Faire l’appel' : 'Préparer la séance'}
              </Button>
            </>
          )
        }
      >
        <div className="flex flex-wrap gap-3">
          <Counter
            to={SPACE_ROUTES.trainer.sessions}
            icon={ClipboardList}
            value={rollCalls.length}
            label={`appel${rollCalls.length > 1 ? 's' : ''} à saisir`}
          />
          <Counter
            to={SPACE_ROUTES.trainer.grading}
            icon={ClipboardCheck}
            value={grading.length}
            label={`rendu${grading.length > 1 ? 's' : ''} à corriger`}
          />
          <Counter
            to={SPACE_ROUTES.trainer.followUp}
            icon={LifeBuoy}
            value={alerts.length}
            label={`apprenant${alerts.length > 1 ? 's' : ''} à suivre`}
          />
        </div>
      </SpaceHero>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Appels à saisir" description="Séances passées dont les présences ne sont pas encore enregistrées." id="rollcalls">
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
                    <p className="truncate text-caption text-muted">
                      {promotionById(seance.promotionId).short} · {seance.title}
                    </p>
                  </div>
                  <Button to={SPACE_ROUTES.trainer.rollCall(seance.id)} size="sm">
                    Faire l’appel
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel
          title="À corriger"
          description="Du plus ancien au plus récent."
          action={grading.length ? { label: 'Toutes les corrections', to: SPACE_ROUTES.trainer.grading } : undefined}
          id="grading"
        >
          {grading.length === 0 ? (
            <PanelEmpty icon={CircleCheckBig}>Aucun rendu en attente.</PanelEmpty>
          ) : (
            <ul className="flex flex-col divide-y divide-line">
              {grading.slice(0, 4).map(({ assignment, learnerId, submission }) => (
                <li key={`${assignment.id}-${learnerId}`} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <Avatar name={learnerById(learnerId).name} size="sm" />
                  <div className="flex min-w-0 flex-1 flex-col">
                    <p className="text-small font-semibold text-text">{learnerById(learnerId).name}</p>
                    <p className="truncate text-caption text-muted">
                      {assignment.title} · rendu {formatRelativeDay(submission.submittedAt).toLowerCase()}
                    </p>
                  </div>
                  <Button to={`${SPACE_ROUTES.trainer.grading}?rendu=${assignment.id}:${learnerId}`} variant="secondary" size="sm">
                    Corriger
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel
          title="Mes promotions en cours"
          className="lg:col-span-2"
          action={{ label: 'Toutes mes promotions', to: SPACE_ROUTES.trainer.promotions }}
          id="promotions"
        >
          <ul className="grid gap-4 md:grid-cols-2">
            {active.map((promotion) => {
              const rate = promotionAttendanceRate(state, promotion.id)
              const openAlerts = alerts.filter((alert) => alert.promotionId === promotion.id).length
              return (
                <li key={promotion.id}>
                  <Link
                    to={SPACE_ROUTES.trainer.promotion(promotion.id)}
                    className="group flex h-full flex-col gap-5 rounded-lg border border-line p-5 transition-[border-color,box-shadow] hover:border-blue-200 hover:shadow-md"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex flex-col">
                        <p className="text-body font-semibold text-blue-800 group-hover:text-blue-600">{promotion.name}</p>
                        <p className="text-caption text-muted">
                          {learnersOf(promotion.id).length} apprenants · {promotion.room}
                        </p>
                      </div>
                      {openAlerts > 0 && <StatusPill tone="danger">{openAlerts} à suivre</StatusPill>}
                    </div>
                    <ModuleTrack modules={programProgress(promotion).modules} />
                    <dl className="grid grid-cols-2 gap-4 border-t border-line pt-4">
                      <div className="flex flex-col gap-1.5">
                        <dt className="text-caption text-muted">Assiduité</dt>
                        <dd className="flex items-center gap-3">
                          <span className="shrink-0 text-small font-semibold text-text tabular">{formatPercent(rate)}</span>
                          <Meter value={rate} label={`Assiduité ${promotion.short}`} size="sm" />
                        </dd>
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <dt className="text-caption text-muted">Moyenne</dt>
                        <dd className="text-small font-semibold text-text tabular">{formatGrade(promotionAverage(state, promotion.id))}</dd>
                      </div>
                    </dl>
                  </Link>
                </li>
              )
            })}
          </ul>
        </Panel>
      </div>
    </div>
  )
}

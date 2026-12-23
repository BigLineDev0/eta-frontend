import { CalendarClock, CalendarPlus } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { calendarRange } from '@/components/app/calendarRange'
import { useNotify } from '@/components/app/notifyContext'
import { Panel } from '@/components/app/Panel'
import { SeanceCalendar } from '@/components/app/SeanceCalendar'
import { SpaceHeader } from '@/components/app/SpaceHeader'
import { StatusPill } from '@/components/app/StatusPill'
import { Button } from '@/components/ui/Button'
import { SelectField } from '@/components/ui/form/Inputs'
import { SPACE_ROUTES } from '@/config/routes'
import { labelOf, SEANCE_STATUSES } from '@/config/statusLabels'
import { formatDateShort, TODAY } from '@/demo/time'
import { useAsync } from '@/hooks/useAsync'
import { getPlanningCohorts, getSeances } from '@/services/trainerService'
import { CancelSeanceDialog, GenerateSeancesDialog, PostponeSeanceDialog, ScheduleSeanceDialog } from './SeanceDialogs'

export const RollCallPill = ({ seanceId, tone, children }) => (
  <Link to={SPACE_ROUTES.trainer.rollCall(seanceId)} className="self-start rounded-sm">
    <StatusPill tone={tone}>{children}</StatusPill>
  </Link>
)

/**
 * Séances de la période affichée (espace réel) et planification : planifier, générer une période, reporter,
 * annuler. Le serveur limite les promotions au périmètre de l'utilisateur. `canPlan` : droit de planifier ;
 * `rollCall` : liens vers l'appel (formateur) ; `cohortFilter` : choix de la session affichée (équipe).
 */
export function PlanningBoard({ title, description, canPlan = true, rollCall = false, cohortFilter = false }) {
  const notify = useNotify()
  const [calendar, setCalendar] = useState({ view: 'week', date: TODAY })
  const [version, setVersion] = useState(0)
  const [dialog, setDialog] = useState(null)
  const [cohort, setCohort] = useState('')
  const { from, to } = calendarRange(calendar.view, calendar.date)
  const seances = useAsync(() => getSeances(from, to, { cohort }), `seances:${cohort}:${from.toISOString()}:${to.toISOString()}:${version}`)
  const cohorts = useAsync(getPlanningCohorts, 'seances:planning-cohorts')
  const [now] = useState(() => new Date())
  const planning = cohorts.data ?? []

  const close = () => setDialog(null)
  const done = (message, focusDay = null) => {
    setDialog(null)
    if (focusDay) setCalendar((current) => ({ ...current, date: focusDay }))
    setVersion((value) => value + 1)
    notify(message)
  }
  const withWarnings = (message, warnings) => (warnings?.length ? `${message} Attention : ${warnings.join(' ')}` : message)

  return (
    <>
      <SessionsView
        title={title}
        description={description}
        toolbar={
          cohortFilter &&
          planning.length > 1 && (
            <SelectField
              label="Session"
              value={cohort}
              onChange={(event) => setCohort(event.target.value)}
              placeholder="Toutes les sessions"
              options={planning.map((item) => ({ value: String(item.id), label: `${item.label} · ${item.course}` }))}
              className="w-full sm:w-80"
            />
          )
        }
        actions={
          canPlan &&
          planning.length > 0 && (
            <>
              <Button variant="secondary" icon={CalendarClock} iconPosition="left" onClick={() => setDialog({ kind: 'generate' })}>
                Générer une période
              </Button>
              <Button icon={CalendarPlus} iconPosition="left" onClick={() => setDialog({ kind: 'schedule' })}>
                Planifier une séance
              </Button>
            </>
          )
        }
        seances={seances.data ?? []}
        loading={seances.isLoading}
        error={seances.isError ? seances.error : null}
        onRetry={seances.retry}
        calendar={calendar}
        onNavigate={setCalendar}
        labelOf={(seance) => [seance.promotionLabel, seance.title, cohortFilter && seance.trainer].filter(Boolean).join(' · ')}
        renderSeance={(seance) => {
          if (seance.status === 'cancelled' || seance.status === 'postponed') {
            const info = labelOf(SEANCE_STATUSES, seance.status)
            return <StatusPill tone={info.tone}>{info.label}</StatusPill>
          }
          if (seance.attendanceTakenAt)
            return !rollCall ? (
              <StatusPill tone="success">Appel saisi</StatusPill>
            ) : (
              <RollCallPill seanceId={seance.id} tone="success">
                Appel saisi
              </RollCallPill>
            )
          if (seance.start > now) {
            if (seance.status !== 'planned' || !canPlan) return null
            return (
              <span className="flex flex-wrap gap-x-3 gap-y-1">
                <SeanceAction onClick={() => setDialog({ kind: 'postpone', seance })}>Reporter</SeanceAction>
                <SeanceAction onClick={() => setDialog({ kind: 'cancel', seance })}>Annuler</SeanceAction>
              </span>
            )
          }
          return !rollCall ? (
            <StatusPill tone="warning">Appel non saisi</StatusPill>
          ) : (
            <RollCallPill seanceId={seance.id} tone="accent">
              Appel à saisir
            </RollCallPill>
          )
        }}
      />
      {dialog?.kind === 'schedule' && (
        <ScheduleSeanceDialog
          cohorts={planning}
          onClose={close}
          onDone={({ seance, warnings }) =>
            done(
              withWarnings(`Séance du ${formatDateShort(seance.start)} planifiée : les apprenants sont prévenus.`, warnings),
              seance.start,
            )
          }
        />
      )}
      {dialog?.kind === 'generate' && (
        <GenerateSeancesDialog
          cohorts={planning}
          onClose={close}
          onDone={(result) =>
            done(
              `${result.created} séance${result.created > 1 ? 's' : ''} créée${result.created > 1 ? 's' : ''} : les apprenants reçoivent un récapitulatif.`,
              result.planned[0]?.start ?? null,
            )
          }
        />
      )}
      {dialog?.kind === 'cancel' && (
        <CancelSeanceDialog seance={dialog.seance} onClose={close} onDone={() => done('Séance annulée : les apprenants sont prévenus.')} />
      )}
      {dialog?.kind === 'postpone' && (
        <PostponeSeanceDialog
          seance={dialog.seance}
          onClose={close}
          onDone={({ seance, warnings }) =>
            done(
              withWarnings(`Séance reportée au ${formatDateShort(seance.start)} : les apprenants sont prévenus.`, warnings),
              seance.start,
            )
          }
        />
      )}
    </>
  )
}

function SeanceAction({ onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-sm text-caption font-semibold text-blue-600 underline-offset-2 hover:text-blue-800 hover:underline"
    >
      {children}
    </button>
  )
}

export function SessionsView({
  title = 'Séances et appel',
  description,
  toolbar = null,
  seances,
  calendar,
  onNavigate,
  labelOf: label,
  renderSeance,
  loading = false,
  error = null,
  onRetry,
  actions = null,
}) {
  return (
    <div className="flex flex-col gap-8">
      <SpaceHeader title={title} meta={description} actions={actions} />
      {toolbar}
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
          <SeanceCalendar {...calendar} onNavigate={onNavigate} seances={seances} labelOf={label} renderSeance={renderSeance} />
        </div>
      </Panel>
    </div>
  )
}

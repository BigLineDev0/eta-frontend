import { CircleCheckBig, Flag, MessageSquarePlus, Scale } from 'lucide-react'
import { useState } from 'react'
import { AlertCard, AlertCardView } from '@/components/app/AlertCard'
import { Dialog } from '@/components/app/Dialog'
import { NoteDialog } from '@/components/app/dialogs/NoteDialog'
import { useNotify } from '@/components/app/notifyContext'
import { PanelEmpty } from '@/components/app/Panel'
import { SpaceHeader } from '@/components/app/SpaceHeader'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { CheckboxField, SelectField, TextAreaField } from '@/components/ui/form/Inputs'
import { env } from '@/config/env'
import { ALERT_EVENT_KINDS, ALERT_ORIGINS, ALERT_STATES, labelOf, REPORTED_SIGNALS, TRAINER_OPINIONS } from '@/config/statusLabels'
import { ALERT_SIGNALS, learnerById, learnersOf } from '@/demo/selectors'
import { formatDayShort, formatRelativeDay, formatTime } from '@/demo/time'
import { useAsync } from '@/hooks/useAsync'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { addAlertNote, getActiveLearners, getOpenAlerts, giveAlertOpinion, reportLearner } from '@/services/trainerService'
import { SpaceLoad } from '../SpaceLoad'
import { useTrainerSpace } from './useTrainerSpace'

export default function TrainerFollowUpPage() {
  useDocumentMeta({ title: 'Suivi des apprenants · Espace formateur' })
  return env.liveSpaces ? <LiveFollowUp /> : <DemoFollowUp />
}

/** Prototype : alertes et observations enregistrées en mémoire. */
function DemoFollowUp() {
  const { state, dispatch, notify, trainer, activeIds } = useTrainerSpace()
  const [noting, setNoting] = useState(null)
  const [reporting, setReporting] = useState(false)
  const alerts = state.alerts.filter((alert) => activeIds.includes(alert.promotionId) && alert.status !== 'cloturee')
  const learners = activeIds.flatMap((id) => learnersOf(id))

  const report = async ({ learner, signals, level, text }) => {
    dispatch({
      type: 'alert/create',
      learnerId: learner,
      promotionId: learnerById(learner).promotionId,
      signals,
      level,
      text,
      by: trainer.id,
    })
    setReporting(false)
    notify('Difficulté signalée à l’équipe pédagogique.')
  }

  return (
    <FollowUpView
      onReport={() => setReporting(true)}
      empty={alerts.length === 0}
      cards={alerts.map((alert) => (
        <AlertCard
          key={alert.id}
          alert={alert}
          actions={
            <Button variant="secondary" size="sm" icon={MessageSquarePlus} iconPosition="left" onClick={() => setNoting(alert)}>
              Ajouter une observation
            </Button>
          }
        />
      ))}
      dialogs={
        <>
          <NoteDialog
            open={Boolean(noting)}
            onClose={() => setNoting(null)}
            title="Ajouter une observation"
            description={noting && learnerById(noting.learnerId).name}
            onSave={({ text }) => {
              dispatch({ type: 'alert/log', alertId: noting.id, text, by: trainer.id })
              setNoting(null)
              notify('Observation ajoutée au suivi.')
            }}
          />
          <ReportDialog
            key={reporting ? 'open' : 'closed'}
            open={reporting}
            onClose={() => setReporting(false)}
            learners={learners.map((person) => ({ value: person.id, label: person.name }))}
            signals={ALERT_SIGNALS.map((signal) => ({ value: signal, label: signal }))}
            withLevel
            onReport={report}
          />
        </>
      }
    />
  )
}

/** Espace réel : alertes ouvertes des apprenants du formateur, signalement, observations et avis. */
function LiveFollowUp() {
  const query = useAsync(async () => {
    const [alerts, learners] = await Promise.all([getOpenAlerts(), getActiveLearners()])
    return { alerts, learners }
  }, 'trainer:follow-up')
  return <SpaceLoad query={query}>{(data) => <LiveAlerts {...data} />}</SpaceLoad>
}

const OPINION_TAGS = { confirm: 'confirme', nuance: 'nuance', contest: 'conteste' }

function eventTag(event) {
  if (event.kind === 'trainer_opinion') return `Avis du formateur : ${OPINION_TAGS[event.payload.opinion] ?? event.payload.opinion}`
  if (event.kind === 'state_change' && event.payload.toState)
    return `Nouvel état : ${labelOf(ALERT_STATES, event.payload.toState).label.toLowerCase()}`
  return ALERT_EVENT_KINDS[event.kind] ?? event.kind
}

function signalsOf(alert) {
  const labels = alert.facts.flatMap((fact) => (fact.signals.length ? fact.signals : [fact.label]))
  return [...new Set(labels)]
}

function LiveAlerts({ alerts: initial, learners }) {
  const notify = useNotify()
  const [alerts, setAlerts] = useState(initial)
  const [dialog, setDialog] = useState(null)
  const close = () => setDialog(null)

  const appendEvent = (alertId, event) =>
    setAlerts((current) => current.map((alert) => (alert.id === alertId ? { ...alert, events: [...alert.events, event] } : alert)))

  const report = async ({ learner, signals, text }) => {
    const alert = await reportLearner({ enrollmentId: Number(learner), signals, comment: text })
    setAlerts((current) => [alert, ...current.filter((item) => item.id !== alert.id)])
    close()
    notify('Difficulté signalée : l’équipe pédagogique est prévenue.')
  }

  const target = dialog && alerts.find((alert) => alert.id === dialog.alertId)

  return (
    <FollowUpView
      onReport={() => setDialog({ type: 'report' })}
      empty={alerts.length === 0}
      cards={alerts.map((alert) => (
        <AlertCardView
          key={alert.id}
          name={alert.student.fullName}
          subtitle={[
            alert.cohortLabel,
            `ouverte ${formatRelativeDay(alert.openedAt).toLowerCase()}`,
            alert.owner && `suivie par ${alert.owner}`,
          ]
            .filter(Boolean)
            .join(' · ')}
          pills={[labelOf(ALERT_STATES, alert.state), { tone: 'neutral', label: ALERT_ORIGINS[alert.origin] ?? alert.origin }]}
          signals={signalsOf(alert)}
          log={[...alert.events]
            .sort((a, b) => a.at - b.at)
            .map((event) => ({
              key: String(event.id),
              tag: eventTag(event),
              meta: `${event.author ?? 'Plateforme'} · ${formatDayShort(event.at)}, ${formatTime(event.at)}`,
              text: event.text,
            }))}
          actions={
            <>
              <Button
                variant="secondary"
                size="sm"
                icon={MessageSquarePlus}
                iconPosition="left"
                onClick={() => setDialog({ type: 'note', alertId: alert.id })}
              >
                Ajouter une observation
              </Button>
              <Button
                variant="ghost"
                size="sm"
                icon={Scale}
                iconPosition="left"
                onClick={() => setDialog({ type: 'opinion', alertId: alert.id })}
              >
                Donner mon avis
              </Button>
            </>
          }
        />
      ))}
      dialogs={
        <>
          <NoteDialog
            open={dialog?.type === 'note' && Boolean(target)}
            onClose={close}
            title="Ajouter une observation"
            description={target?.student.fullName}
            onSave={async ({ text }) => {
              const event = await addAlertNote(target.id, text)
              appendEvent(target.id, event)
              close()
              notify('Observation ajoutée au suivi.')
            }}
          />
          <NoteDialog
            open={dialog?.type === 'opinion' && Boolean(target)}
            onClose={close}
            title="Donner mon avis"
            description={target && `${target.student.fullName} · votre avis est versé au suivi, il ne clôt pas l’alerte.`}
            choices={TRAINER_OPINIONS}
            choiceLabel="Votre position"
            label="Ce que vous observez en séance"
            submitLabel="Enregistrer mon avis"
            onSave={async ({ choice, text }) => {
              const event = await giveAlertOpinion(target.id, { opinion: choice.value, comment: text })
              appendEvent(target.id, event)
              close()
              notify('Avis enregistré dans le suivi.')
            }}
          />
          <ReportDialog
            key={dialog?.type === 'report' ? 'open' : 'closed'}
            open={dialog?.type === 'report'}
            onClose={close}
            learners={learners.map((person) => ({ value: String(person.enrollmentId), label: `${person.name} · ${person.cohortLabel}` }))}
            signals={REPORTED_SIGNALS}
            onReport={report}
          />
        </>
      }
    />
  )
}

/**
 * Signalement d'une difficulté par le formateur (ESP-006) : crée ou complète une alerte explicable,
 * sans conclusion automatique. `withLevel` : niveau de vigilance du prototype (absent de l'API).
 */
function ReportDialog({ open, onClose, learners, signals: signalOptions, withLevel = false, onReport }) {
  const [learner, setLearner] = useState('')
  const [signals, setSignals] = useState([])
  const [level, setLevel] = useState('modere')
  const [text, setText] = useState('')
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const toggle = (signal) =>
    setSignals((current) => (current.includes(signal) ? current.filter((item) => item !== signal) : [...current, signal]))

  const submit = async (event) => {
    event.preventDefault()
    const next = {}
    if (!learner) next.learner = 'Choisissez l’apprenant concerné.'
    if (!signals.length) next.signals = 'Cochez au moins un signal observé.'
    if (text.trim().length < 6) next.text = 'Décrivez la situation en une phrase.'
    setErrors(next)
    if (Object.keys(next).length) return
    setSaving(true)
    try {
      await onReport({ learner, signals, level, text: text.trim() })
    } catch (error) {
      setErrors({ form: error.message })
      setSaving(false)
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Signaler une difficulté"
      description="L’équipe pédagogique est prévenue et prend contact avec l’apprenant."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Annuler
          </Button>
          <Button type="submit" form="report-form" icon={Flag} iconPosition="left" disabled={saving}>
            {saving ? 'Envoi…' : 'Signaler'}
          </Button>
        </>
      }
    >
      <form id="report-form" noValidate onSubmit={submit} className="flex flex-col gap-5">
        <SelectField
          label="Apprenant"
          required
          options={learners}
          value={learner}
          onChange={(event) => setLearner(event.target.value)}
          error={errors.learner}
        />
        <fieldset className="flex flex-col gap-1">
          <legend className="mb-2 text-small font-medium text-text">Signaux observés</legend>
          {signalOptions.map((signal) => (
            <CheckboxField
              key={signal.value}
              label={signal.label}
              checked={signals.includes(signal.value)}
              onChange={() => toggle(signal.value)}
            />
          ))}
          {errors.signals && <p className="text-caption text-danger">{errors.signals}</p>}
        </fieldset>
        {withLevel && (
          <SelectField
            label="Niveau de vigilance"
            options={[
              { value: 'modere', label: 'Vigilance' },
              { value: 'eleve', label: 'Risque élevé' },
            ]}
            value={level}
            onChange={(event) => setLevel(event.target.value)}
          />
        )}
        <TextAreaField
          label="Votre appréciation"
          required
          rows={3}
          value={text}
          onChange={(event) => setText(event.target.value)}
          error={errors.text}
          hint="Faits observés, sans conclusion : l’équipe pédagogique échange ensuite avec l’apprenant."
        />
        {errors.form && (
          <Alert tone="error" title="Le signalement n’a pas été envoyé">
            {errors.form}
          </Alert>
        )}
      </form>
    </Dialog>
  )
}

function FollowUpView({ onReport, empty, cards, dialogs }) {
  return (
    <div className="flex flex-col gap-8">
      <SpaceHeader
        title="Suivi des apprenants"
        actions={
          <Button onClick={onReport} icon={Flag} iconPosition="left">
            Signaler une difficulté
          </Button>
        }
      />
      {empty ? (
        <PanelEmpty icon={CircleCheckBig}>Aucun apprenant à suivre dans vos sessions.</PanelEmpty>
      ) : (
        <div className="flex flex-col gap-5">{cards}</div>
      )}
      {dialogs}
    </div>
  )
}

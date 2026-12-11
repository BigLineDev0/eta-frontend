import { CircleCheckBig, Flag, MessageSquarePlus } from 'lucide-react'
import { useState } from 'react'
import { AlertCard } from '@/components/app/AlertCard'
import { Dialog } from '@/components/app/Dialog'
import { NoteDialog } from '@/components/app/dialogs/NoteDialog'
import { PanelEmpty } from '@/components/app/Panel'
import { SpaceHeader } from '@/components/app/SpaceHeader'
import { Button } from '@/components/ui/Button'
import { CheckboxField, SelectField, TextAreaField } from '@/components/ui/form/Inputs'
import { ALERT_SIGNALS, learnerById, learnersOf } from '@/demo/selectors'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { useTrainerSpace } from './useTrainerSpace'

/** Signalement d'une difficulté par le formateur (ESP-006) : crée une alerte explicable, sans conclusion automatique. */
function ReportDialog({ open, onClose, learners, onReport }) {
  const [learnerId, setLearnerId] = useState('')
  const [signals, setSignals] = useState([])
  const [level, setLevel] = useState('modere')
  const [text, setText] = useState('')
  const [errors, setErrors] = useState({})

  const toggle = (signal) =>
    setSignals((current) => (current.includes(signal) ? current.filter((item) => item !== signal) : [...current, signal]))

  const submit = (event) => {
    event.preventDefault()
    const next = {}
    if (!learnerId) next.learner = 'Choisissez l’apprenant concerné.'
    if (!signals.length) next.signals = 'Cochez au moins un signal observé.'
    if (text.trim().length < 6) next.text = 'Décrivez la situation en une phrase.'
    setErrors(next)
    if (Object.keys(next).length) return
    onReport({ learnerId, signals, level, text: text.trim() })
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
          <Button type="submit" form="report-form" icon={Flag} iconPosition="left">
            Signaler
          </Button>
        </>
      }
    >
      <form id="report-form" noValidate onSubmit={submit} className="flex flex-col gap-5">
        <SelectField
          label="Apprenant"
          required
          options={learners.map((person) => ({ value: person.id, label: person.name }))}
          value={learnerId}
          onChange={(event) => setLearnerId(event.target.value)}
          error={errors.learner}
        />
        <fieldset className="flex flex-col gap-1">
          <legend className="mb-2 text-small font-medium text-text">Signaux observés</legend>
          {ALERT_SIGNALS.map((signal) => (
            <CheckboxField key={signal} label={signal} checked={signals.includes(signal)} onChange={() => toggle(signal)} />
          ))}
          {errors.signals && <p className="text-caption text-danger">{errors.signals}</p>}
        </fieldset>
        <SelectField
          label="Niveau de vigilance"
          options={[
            { value: 'modere', label: 'Vigilance' },
            { value: 'eleve', label: 'Risque élevé' },
          ]}
          value={level}
          onChange={(event) => setLevel(event.target.value)}
        />
        <TextAreaField
          label="Votre appréciation"
          required
          rows={3}
          value={text}
          onChange={(event) => setText(event.target.value)}
          error={errors.text}
        />
      </form>
    </Dialog>
  )
}

export default function TrainerFollowUpPage() {
  useDocumentMeta({ title: 'Suivi des apprenants · Espace formateur' })
  const { state, dispatch, notify, trainer, activeIds } = useTrainerSpace()
  const [noting, setNoting] = useState(null)
  const [reporting, setReporting] = useState(false)
  const alerts = state.alerts.filter((alert) => activeIds.includes(alert.promotionId) && alert.status !== 'cloturee')
  const learners = activeIds.flatMap((id) => learnersOf(id))

  const report = ({ learnerId, signals, level, text }) => {
    dispatch({ type: 'alert/create', learnerId, promotionId: learnerById(learnerId).promotionId, signals, level, text, by: trainer.id })
    setReporting(false)
    notify('Difficulté signalée à l’équipe pédagogique.')
  }

  return (
    <div className="flex flex-col gap-8">
      <SpaceHeader
        eyebrow="Suivi des apprenants"
        title="Repérer tôt, accompagner ensemble"
        description="Une absence n’est jamais un abandon : signalez ce que vous observez, l’équipe pédagogique prend le relais avec l’apprenant."
        actions={
          <Button onClick={() => setReporting(true)} icon={Flag} iconPosition="left">
            Signaler une difficulté
          </Button>
        }
      />

      {alerts.length === 0 ? (
        <PanelEmpty icon={CircleCheckBig}>Aucun apprenant à suivre dans vos promotions.</PanelEmpty>
      ) : (
        <div className="flex flex-col gap-5">
          {alerts.map((alert) => (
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
        </div>
      )}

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
        learners={learners}
        onReport={report}
      />
    </div>
  )
}

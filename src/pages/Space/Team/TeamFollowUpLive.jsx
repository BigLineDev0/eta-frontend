import { CircleCheckBig, ClipboardCheck, HandHelping, MessageSquarePlus, PhoneCall, Route, SlidersHorizontal, UserX } from 'lucide-react'
import { useState } from 'react'
import { AlertCardView } from '@/components/app/AlertCard'
import { Dialog } from '@/components/app/Dialog'
import { NoteDialog } from '@/components/app/dialogs/NoteDialog'
import { FilterTabs } from '@/components/app/FilterTabs'
import { useNotify } from '@/components/app/notifyContext'
import { PanelEmpty } from '@/components/app/Panel'
import { ReadOnlyNote } from '@/components/app/ReadOnlyNote'
import { SpaceHeader } from '@/components/app/SpaceHeader'
import { StatTile } from '@/components/app/StatTile'
import { Button } from '@/components/ui/Button'
import { SelectField, TextAreaField, TextField } from '@/components/ui/form/Inputs'
import {
  ALERT_ACTION_STATUSES,
  ALERT_ACTION_TYPES,
  ALERT_EVENT_KINDS,
  ALERT_ORIGINS,
  ALERT_STATES,
  CONTACT_CHANNELS,
  CONTACT_RESULTS,
  DROPOUT_REASONS,
  labelOf,
  TRAINER_OPINIONS,
} from '@/config/statusLabels'
import { formatDateShort, formatDayShort, formatRelativeDay, formatTime } from '@/demo/time'
import { useAsync } from '@/hooks/useAsync'
import { isoDay } from '@/services/spaceFormat'
import {
  addTeamAlertNote,
  confirmAlertDropout,
  getAlerts,
  getAlertStats,
  planAlertAction,
  recordAlertContact,
  transitionAlert,
  updateAlertAction,
} from '@/services/teamService'
import { SpaceLoad } from '../SpaceLoad'
import { AlertRulesDialog } from './AlertRulesDialog'
import { useStaffAccess } from './teamHooks'
import { ActionError, ListLoad } from './teamLive'

const CLOSING_STATES = ['stabilized', 'closed_no_action']
const optionLabel = (options, value) => options.find((option) => option.value === value)?.label ?? value

export function FollowUpHeader({ actions }) {
  return <SpaceHeader actions={actions} title="Alertes de décrochage" />
}

export function LiveFollowUpPage() {
  const { can } = useStaffAccess()
  return can('alert.view') ? <AlertsWorkspace can={can} /> : <AlertsSynthesis />
}

/** Synthèse sans données nominatives (permission `alert.stats`). */
function AlertsSynthesis() {
  const query = useAsync(getAlertStats, 'alerts:stats')
  return (
    <div className="flex flex-col gap-6">
      <FollowUpHeader />
      <ReadOnlyNote>Synthèse : le suivi nominatif des apprenants relève de l’équipe pédagogique.</ReadOnlyNote>
      <SpaceLoad query={query}>
        {(stats) => (
          <div className="flex flex-col gap-6">
            <section aria-labelledby="open-states" className="flex flex-col gap-3">
              <h2 id="open-states" className="text-h4 font-semibold text-blue-800">
                Alertes non clôturées
              </h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {['watch', 'to_handle', 'support', 'interruption_to_confirm'].map((code) => (
                  <StatTile key={code} label={ALERT_STATES[code].label} value={stats.openByState[code] ?? 0} />
                ))}
              </div>
            </section>
            <section aria-labelledby="closed-states" className="flex flex-col gap-3">
              <h2 id="closed-states" className="text-h4 font-semibold text-blue-800">
                Alertes clôturées
              </h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                {['stabilized', 'dropout_confirmed', 'closed_no_action'].map((code) => (
                  <StatTile key={code} label={ALERT_STATES[code].label} value={stats.closedByState[code] ?? 0} />
                ))}
              </div>
            </section>
          </div>
        )}
      </SpaceLoad>
    </div>
  )
}

function AlertsWorkspace({ can }) {
  const [filter, setFilter] = useState('open')
  const [rulesOpen, setRulesOpen] = useState(false)
  const canAct = can('alert.act')
  const query = useAsync(() => getAlerts({ open: filter === 'open' }), `team:alerts:${filter}`)
  return (
    <div className="flex flex-col gap-6">
      <FollowUpHeader
        actions={
          can('retention.rules') && (
            <Button variant="secondary" icon={SlidersHorizontal} iconPosition="left" onClick={() => setRulesOpen(true)}>
              Règles d’alerte
            </Button>
          )
        }
      />
      {rulesOpen && <AlertRulesDialog onClose={() => setRulesOpen(false)} />}
      {!canAct && <ReadOnlyNote>Consultation seule : les actions de suivi relèvent du responsable pédagogique.</ReadOnlyNote>}
      <FilterTabs
        label="Filtrer par état"
        value={filter}
        onChange={setFilter}
        options={[
          { id: 'open', label: 'En cours', count: filter === 'open' ? query.data?.length : undefined },
          { id: 'closed', label: 'Clôturées', count: filter === 'closed' ? query.data?.length : undefined },
        ]}
      />
      <ListLoad query={query} rows={2}>
        {(alerts) => <AlertList key={filter} initial={alerts} canAct={canAct} open={filter === 'open'} />}
      </ListLoad>
    </div>
  )
}

function eventTag(event) {
  const { payload } = event
  if (event.kind === 'state_change' && payload.toState) return `Nouvel état : ${labelOf(ALERT_STATES, payload.toState).label.toLowerCase()}`
  if (event.kind === 'contact_attempt')
    return `${optionLabel(CONTACT_CHANNELS, payload.channel)} · ${optionLabel(CONTACT_RESULTS, payload.result).toLowerCase()}`
  if (event.kind === 'trainer_opinion') return `Avis du formateur : ${optionLabel(TRAINER_OPINIONS, payload.opinion).toLowerCase()}`
  if (event.kind === 'reason_recorded') return `Motif consigné : ${optionLabel(DROPOUT_REASONS, payload.category).toLowerCase()}`
  return ALERT_EVENT_KINDS[event.kind] ?? event.kind
}

function logOf(alert) {
  const events = alert.events.map((event) => ({
    at: event.at,
    key: `e${event.id}`,
    tag: eventTag(event),
    meta: `${event.author ?? 'Plateforme'} · ${formatDayShort(event.at)}, ${formatTime(event.at)}`,
    text: event.text,
  }))
  const actions = alert.actions.map((action) => ({
    at: action.at,
    key: `a${action.id}`,
    tag: `Mesure : ${optionLabel(ALERT_ACTION_TYPES, action.type).toLowerCase()} (${labelOf(ALERT_ACTION_STATUSES, action.status).label.toLowerCase()})`,
    meta: [action.owner, action.due && `échéance ${formatDateShort(action.due)}`].filter(Boolean).join(' · '),
    text: action.outcome ? `${action.description} — Bilan : ${action.outcome}` : action.description,
  }))
  return [...events, ...actions].sort((a, b) => a.at - b.at)
}

const signalsOf = (alert) => [...new Set(alert.facts.flatMap((fact) => (fact.signals.length ? fact.signals : [fact.label])))]

function AlertList({ initial, canAct, open }) {
  const notify = useNotify()
  const { user } = useStaffAccess()
  const [alerts, setAlerts] = useState(initial)
  const [dialog, setDialog] = useState(null)
  const close = () => setDialog(null)
  const target = dialog && alerts.find((alert) => alert.id === dialog.alertId)

  /** Remplace l'alerte par sa version à jour ; une alerte clôturée quitte la liste « En cours ». */
  const apply = (updated, message) => {
    setAlerts((current) =>
      open && !updated.isOpen
        ? current.filter((alert) => alert.id !== updated.id)
        : current.map((alert) => (alert.id === updated.id ? updated : alert)),
    )
    close()
    notify(message)
  }

  if (!alerts.length) {
    return <PanelEmpty icon={CircleCheckBig}>{open ? 'Aucune alerte en cours.' : 'Aucune alerte clôturée.'}</PanelEmpty>
  }

  const planned = target ? target.actions.filter((action) => action.status === 'planned') : []

  return (
    <>
      <div className="flex flex-col gap-5">
        {alerts.map((alert) => {
          const openActions = alert.actions.filter((action) => action.status === 'planned').length
          return (
            <AlertCardView
              key={alert.id}
              name={alert.student.fullName}
              subtitle={[
                alert.cohortLabel,
                `ouverte ${formatRelativeDay(alert.openedAt).toLowerCase()}`,
                alert.owner ? `suivie par ${alert.owner}` : 'sans responsable désigné',
                alert.closedAt && `clôturée le ${formatDateShort(alert.closedAt)}`,
              ]
                .filter(Boolean)
                .join(' · ')}
              pills={[labelOf(ALERT_STATES, alert.state), { tone: 'neutral', label: ALERT_ORIGINS[alert.origin] ?? alert.origin }]}
              signals={signalsOf(alert)}
              log={logOf(alert)}
              actions={
                canAct &&
                alert.isOpen && (
                  <>
                    {alert.allowedTransitions.length > 0 && (
                      <Button
                        size="sm"
                        icon={Route}
                        iconPosition="left"
                        onClick={() => setDialog({ type: 'transition', alertId: alert.id })}
                      >
                        Faire évoluer
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="secondary"
                      icon={HandHelping}
                      iconPosition="left"
                      onClick={() => setDialog({ type: 'action', alertId: alert.id })}
                    >
                      Planifier une mesure
                    </Button>
                    {openActions > 0 && (
                      <Button
                        size="sm"
                        variant="secondary"
                        icon={ClipboardCheck}
                        iconPosition="left"
                        onClick={() => setDialog({ type: 'outcome', alertId: alert.id })}
                      >
                        Bilan d’une mesure
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="ghost"
                      icon={PhoneCall}
                      iconPosition="left"
                      onClick={() => setDialog({ type: 'contact', alertId: alert.id })}
                    >
                      Contact
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      icon={MessageSquarePlus}
                      iconPosition="left"
                      onClick={() => setDialog({ type: 'note', alertId: alert.id })}
                    >
                      Observation
                    </Button>
                    {alert.canConfirmDropout && (
                      <Button
                        size="sm"
                        variant="ghost"
                        icon={UserX}
                        iconPosition="left"
                        onClick={() => setDialog({ type: 'dropout', alertId: alert.id })}
                      >
                        Confirmer l’abandon
                      </Button>
                    )}
                  </>
                )
              }
            />
          )
        })}
      </div>

      {target && dialog.type === 'transition' && (
        <NoteDialog
          key={`transition-${target.id}`}
          open
          onClose={close}
          title="Faire évoluer l’alerte"
          description={`${target.student.fullName} · état actuel : ${labelOf(ALERT_STATES, target.state).label.toLowerCase()}`}
          choices={target.allowedTransitions.map((state) => ({ value: state, label: labelOf(ALERT_STATES, state).label }))}
          choiceLabel="Nouvel état"
          label="Motif ou bilan"
          submitLabel="Enregistrer"
          onSave={async ({ choice, text }) => {
            const updated = await transitionAlert(target.id, { state: choice.value, reason: text })
            apply(
              updated,
              CLOSING_STATES.includes(choice.value)
                ? 'Alerte clôturée : son historique est conservé.'
                : `Alerte passée à « ${choice.label} ».`,
            )
          }}
        />
      )}
      {target && dialog.type === 'note' && (
        <NoteDialog
          key={`note-${target.id}`}
          open
          onClose={close}
          title="Ajouter une observation"
          description={target.student.fullName}
          onSave={async ({ text }) => apply(await addTeamAlertNote(target.id, text), 'Observation ajoutée au suivi.')}
        />
      )}
      {target && dialog.type === 'dropout' && (
        <NoteDialog
          key={`dropout-${target.id}`}
          open
          onClose={close}
          title="Confirmer l’abandon"
          description={`${target.student.fullName} · décision humaine, après échanges : le motif est une catégorie déclarée, pas une cause mesurée.`}
          choices={DROPOUT_REASONS}
          choiceLabel="Motif déclaré"
          label="Commentaire"
          submitLabel="Confirmer l’abandon"
          onSave={async ({ choice, text }) =>
            apply(await confirmAlertDropout(target.id, { reasonCategory: choice.value, comment: text }), 'Abandon confirmé et consigné.')
          }
        />
      )}
      {target && dialog.type === 'outcome' && (
        <NoteDialog
          key={`outcome-${target.id}`}
          open
          onClose={close}
          title="Bilan d’une mesure"
          description={target.student.fullName}
          choices={planned.map((action) => ({
            value: String(action.id),
            label: `${optionLabel(ALERT_ACTION_TYPES, action.type)}${action.due ? ` · ${formatDateShort(action.due)}` : ''}`,
          }))}
          choiceLabel="Mesure"
          label="Bilan"
          submitLabel="Marquer comme réalisée"
          onSave={async ({ choice, text }) =>
            apply(
              await updateAlertAction(target.id, Number(choice.value), { status: 'done', outcome: text }),
              'Mesure marquée comme réalisée.',
            )
          }
        />
      )}
      {target && dialog.type === 'action' && (
        <ActionDialog
          key={`action-${target.id}`}
          alert={target}
          onClose={close}
          onSave={async (values) =>
            apply(await planAlertAction(target.id, { ...values, owner: user.id }), 'Mesure planifiée dans le suivi.')
          }
        />
      )}
      {target && dialog.type === 'contact' && (
        <ContactDialog
          key={`contact-${target.id}`}
          alert={target}
          onClose={close}
          onSave={async (values) => apply(await recordAlertContact(target.id, values), 'Tentative de contact consignée.')}
        />
      )}
    </>
  )
}

/** Fenêtre de saisie commune : validation locale, envoi, erreur du serveur sans fermer la fenêtre. */
function FormDialog({ id, title, description, submitLabel, validate, onSubmit, onClose, children }) {
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const submit = async (event) => {
    event.preventDefault()
    if (!validate()) return
    setSaving(true)
    setError(null)
    try {
      await onSubmit()
    } catch (failure) {
      setError(failure)
      setSaving(false)
    }
  }
  return (
    <Dialog
      open
      onClose={onClose}
      title={title}
      description={description}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Annuler
          </Button>
          <Button type="submit" form={id} disabled={saving}>
            {saving ? 'Enregistrement…' : submitLabel}
          </Button>
        </>
      }
    >
      <form id={id} noValidate onSubmit={submit} className="flex flex-col gap-5">
        {children}
        <ActionError error={error} />
      </form>
    </Dialog>
  )
}

function ActionDialog({ alert, onClose, onSave }) {
  const [today] = useState(() => isoDay(new Date()))
  const [type, setType] = useState('')
  const [description, setDescription] = useState('')
  const [due, setDue] = useState('')
  const [errors, setErrors] = useState({})
  const validate = () => {
    const next = {}
    if (!type) next.type = 'Choisissez la mesure.'
    if (description.trim().length < 6) next.description = 'Précisez la mesure en une phrase.'
    if (!due) next.due = 'Indiquez une échéance.'
    setErrors(next)
    return Object.keys(next).length === 0
  }
  return (
    <FormDialog
      id="alert-action"
      title="Planifier une mesure"
      description={`${alert.student.fullName} · vous en serez le responsable.`}
      submitLabel="Planifier"
      validate={validate}
      onClose={onClose}
      onSubmit={() => onSave({ actionType: type, description: description.trim(), dueDate: due })}
    >
      <SelectField
        label="Mesure"
        required
        options={ALERT_ACTION_TYPES}
        value={type}
        onChange={(event) => setType(event.target.value)}
        error={errors.type}
      />
      <TextAreaField
        label="Détails"
        required
        rows={3}
        value={description}
        onChange={(event) => setDescription(event.target.value)}
        error={errors.description}
        hint="Objet, modalités convenues avec l’apprenant."
      />
      <TextField
        label="Échéance"
        required
        type="date"
        min={today}
        value={due}
        onChange={(event) => setDue(event.target.value)}
        error={errors.due}
      />
    </FormDialog>
  )
}

function ContactDialog({ alert, onClose, onSave }) {
  const [channel, setChannel] = useState('')
  const [result, setResult] = useState('')
  const [comment, setComment] = useState('')
  const [errors, setErrors] = useState({})
  const validate = () => {
    const next = {}
    if (!channel) next.channel = 'Indiquez le canal.'
    if (!result) next.result = 'Indiquez le résultat.'
    setErrors(next)
    return Object.keys(next).length === 0
  }
  return (
    <FormDialog
      id="alert-contact"
      title="Consigner une tentative de contact"
      description={alert.student.fullName}
      submitLabel="Consigner"
      validate={validate}
      onClose={onClose}
      onSubmit={() => onSave({ channel, result, comment: comment.trim() })}
    >
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <SelectField
          label="Canal"
          required
          options={CONTACT_CHANNELS}
          value={channel}
          onChange={(event) => setChannel(event.target.value)}
          error={errors.channel}
        />
        <SelectField
          label="Résultat"
          required
          options={CONTACT_RESULTS}
          value={result}
          onChange={(event) => setResult(event.target.value)}
          error={errors.result}
        />
      </div>
      <TextAreaField label="Compte rendu" rows={3} value={comment} onChange={(event) => setComment(event.target.value)} />
    </FormDialog>
  )
}

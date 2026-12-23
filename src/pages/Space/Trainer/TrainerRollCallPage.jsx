import { ArrowLeft, CheckCheck, History, Lock, MessageSquareText, Save } from 'lucide-react'
import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { Avatar } from '@/components/app/Avatar'
import { useNotify } from '@/components/app/notifyContext'
import { Panel } from '@/components/app/Panel'
import { SpaceHeader } from '@/components/app/SpaceHeader'
import { StatusPill } from '@/components/app/StatusPill'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { TextAreaField } from '@/components/ui/form/Inputs'
import { env } from '@/config/env'
import { SPACE_ROUTES } from '@/config/routes'
import { ENROLLMENT_STATUSES, labelOf } from '@/config/statusLabels'
import { ATTENDANCE_STATES, END_OF_TODAY, learnersOf, promotionById } from '@/demo/selectors'
import { formatDayLong, formatTime } from '@/demo/time'
import { useAsync } from '@/hooks/useAsync'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { getAttendanceSheet, saveAttendanceSheet } from '@/services/trainerService'
import { cn } from '@/utils/cn'
import { SpaceLoad } from '../SpaceLoad'
import { useTrainerSpace } from './useTrainerSpace'

/** Choix de présence, codes de l'API ; `tone` donne la couleur du choix sélectionné. */
const LIVE_OPTIONS = [
  { id: 'present', label: 'Présent', tone: 'present' },
  { id: 'late', label: 'Retard', tone: 'late' },
  { id: 'excused', label: 'Excusé', tone: 'excused' },
  { id: 'absent', label: 'Absent', tone: 'absent' },
]
const DEMO_TONES = { present: 'present', retard: 'late', excuse: 'excused', absent: 'absent' }

const SELECTED = {
  present: 'border-success bg-success text-white',
  late: 'border-orange-500 bg-orange-500 text-white',
  excused: 'border-subtle bg-subtle text-white',
  absent: 'border-danger bg-danger text-white',
}
const DOTS = { present: 'bg-success', late: 'bg-orange-500', excused: 'bg-subtle', absent: 'bg-danger' }

export default function TrainerRollCallPage() {
  useDocumentMeta({ title: 'Appel · Espace formateur' })
  return env.liveSpaces ? <LiveRollCall /> : <DemoRollCall />
}

/** Prototype : appel enregistré en mémoire. */
function DemoRollCall() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { state, dispatch, notify, activeIds } = useTrainerSpace()
  const seance = state.seances.find((item) => item.id === id && activeIds.includes(item.promotionId))
  const [draft, setDraft] = useState(() => seance?.attendance ?? {})
  const [note, setNote] = useState(seance?.note ?? '')

  if (!seance) return <Navigate to={SPACE_ROUTES.trainer.sessions} replace />
  const promotion = promotionById(seance.promotionId)
  const upcoming = seance.start >= END_OF_TODAY
  const editing = Boolean(seance.attendance)

  const save = () => {
    dispatch({ type: 'attendance/save', seanceId: seance.id, attendance: draft, note })
    notify(editing ? 'Présences corrigées : la modification est historisée.' : 'Appel enregistré.')
    navigate(SPACE_ROUTES.trainer.sessions)
  }

  return (
    <RollCallView
      title={seance.title}
      description={`${promotion.name} · ${formatDayLong(seance.start)}, ${formatTime(seance.start)} – ${formatTime(seance.end)} · ${seance.room}`}
      recorded={editing}
      locked={upcoming ? 'L’appel s’ouvre le jour de la séance. Voici la liste des apprenants attendus.' : null}
      options={ATTENDANCE_STATES.map((option) => ({ id: option.id, label: option.label, tone: DEMO_TONES[option.id] }))}
      learners={learnersOf(promotion.id).map((person) => ({ id: person.id, name: person.name }))}
      draft={draft}
      onStatus={(learnerId, status) => setDraft((current) => ({ ...current, [learnerId]: status }))}
      onMarkRest={(ids) =>
        setDraft((current) => ({ ...current, ...Object.fromEntries(ids.map((key) => [key, current[key] ?? 'present'])) }))
      }
      extra={
        <TextAreaField
          label="Observation sur la séance"
          rows={3}
          value={note}
          onChange={(event) => setNote(event.target.value)}
          hint="Facultatif : visible par l’équipe pédagogique, pas par les apprenants."
        />
      }
      onSave={save}
    />
  )
}

/** Espace réel : feuille d'appel du serveur (apprenants attendus, droits, motif de correction). */
function LiveRollCall() {
  const { id } = useParams()
  const query = useAsync(() => getAttendanceSheet(id), `trainer:sheet:${id}`)
  return <SpaceLoad query={query}>{(sheet) => <LiveSheet sheet={sheet} />}</SpaceLoad>
}

function LiveSheet({ sheet }) {
  const navigate = useNavigate()
  const notify = useNotify()
  const { seance, entries } = sheet
  const [draft, setDraft] = useState(() =>
    Object.fromEntries(entries.filter((entry) => entry.status).map((entry) => [entry.enrollmentId, entry.status])),
  )
  const [comments, setComments] = useState(() => Object.fromEntries(entries.map((entry) => [entry.enrollmentId, entry.comment])))
  const [reason, setReason] = useState('')
  const [submit, setSubmit] = useState({ saving: false, error: null, reasonError: null })

  const recorded = entries.some((entry) => entry.status)
  const changed = entries.some(
    (entry) =>
      entry.status && (draft[entry.enrollmentId] !== entry.status || (comments[entry.enrollmentId] ?? '').trim() !== entry.comment),
  )
  const reasonRequired = recorded && sheet.correctionRequiresReason && changed

  let locked = null
  if (seance.status === 'cancelled' || seance.status === 'postponed') {
    locked = 'Cette séance a été annulée ou reportée : il n’y a pas d’appel à saisir.'
  } else if (!sheet.canRecord) {
    locked = `L’appel s’ouvre à l’heure de début de la séance (${formatTime(seance.start)}). Voici la liste des apprenants attendus.`
  }

  const save = async () => {
    if (reasonRequired && !reason.trim()) {
      setSubmit({ saving: false, error: null, reasonError: 'Indiquez pourquoi l’appel est corrigé après le jour de la séance.' })
      return
    }
    setSubmit({ saving: true, error: null, reasonError: null })
    try {
      await saveAttendanceSheet(seance.id, {
        entries: entries
          .filter((entry) => draft[entry.enrollmentId])
          .map((entry) => ({
            enrollmentId: entry.enrollmentId,
            status: draft[entry.enrollmentId],
            comment: (comments[entry.enrollmentId] ?? '').trim(),
          })),
        reason: reason.trim(),
      })
      notify(recorded ? 'Présences corrigées : la modification est historisée.' : 'Appel enregistré.')
      navigate(SPACE_ROUTES.trainer.sessions)
    } catch (error) {
      setSubmit({ saving: false, error: error.fieldErrors?.reason ? null : error, reasonError: error.fieldErrors?.reason ?? null })
    }
  }

  return (
    <RollCallView
      title={seance.title}
      description={[
        seance.promotionLabel,
        `${formatDayLong(seance.start)}, ${formatTime(seance.start)} – ${formatTime(seance.end)}`,
        seance.room,
      ]
        .filter(Boolean)
        .join(' · ')}
      recorded={recorded}
      correctionNote={
        sheet.correctionRequiresReason
          ? 'Le jour de la séance est passé : toute correction demande un motif et reste tracée avec son auteur.'
          : undefined
      }
      locked={locked}
      options={LIVE_OPTIONS}
      learners={entries.map((entry) => ({
        id: entry.enrollmentId,
        name: entry.name,
        meta: entry.enrollmentStatus === 'confirmed' ? entry.reference : labelOf(ENROLLMENT_STATUSES, entry.enrollmentStatus).label,
      }))}
      draft={draft}
      onStatus={(enrollmentId, status) => setDraft((current) => ({ ...current, [enrollmentId]: status }))}
      onMarkRest={(ids) =>
        setDraft((current) => ({ ...current, ...Object.fromEntries(ids.map((key) => [key, current[key] ?? 'present'])) }))
      }
      comments={comments}
      onComment={(enrollmentId, text) => setComments((current) => ({ ...current, [enrollmentId]: text }))}
      extra={
        reasonRequired && (
          <TextAreaField
            label="Motif de la correction"
            required
            rows={2}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            error={submit.reasonError}
            hint="Exemple : justificatif médical reçu le lendemain."
          />
        )
      }
      error={submit.error}
      saving={submit.saving}
      onSave={save}
    />
  )
}

/** Sélecteur d'état de présence d'un apprenant (groupe radio accessible au clavier). */
function AttendanceChoice({ name, groupName, options, value, onChange, disabled }) {
  return (
    <fieldset className="flex flex-wrap gap-1.5" disabled={disabled}>
      <legend className="sr-only">Présence de {name}</legend>
      {options.map((option) => (
        <label
          key={option.id}
          className={cn(
            'inline-flex h-9 cursor-pointer items-center rounded-md border px-3 text-small font-medium transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-blue-600',
            value === option.id ? SELECTED[option.tone] : 'border-line bg-white text-text hover:border-line-strong',
            disabled && 'cursor-not-allowed opacity-60',
          )}
        >
          <input
            type="radio"
            name={groupName}
            value={option.id}
            checked={value === option.id}
            onChange={() => onChange(option.id)}
            className="sr-only"
          />
          {option.label}
        </label>
      ))}
    </fieldset>
  )
}

/** Commentaire facultatif d'une présence (heure d'arrivée, justificatif…), replié par défaut. */
function PresenceComment({ learner, value, onChange, disabled }) {
  const [open, setOpen] = useState(Boolean(value))
  const input = useRef(null)
  const id = `presence-comment-${learner.id}`
  const reveal = () => {
    flushSync(() => setOpen(true))
    input.current?.focus()
  }
  if (!open) {
    return (
      <button
        type="button"
        onClick={reveal}
        disabled={disabled}
        className="inline-flex items-center gap-1.5 self-start rounded-sm text-caption font-semibold text-blue-600 hover:text-blue-800 disabled:hidden"
      >
        <MessageSquareText className="size-3.5" aria-hidden="true" />
        Ajouter une précision
      </button>
    )
  }
  return (
    <div className="flex w-full flex-col gap-1">
      <label htmlFor={id} className="sr-only">
        Précision pour {learner.name}
      </label>
      <input
        ref={input}
        id={id}
        value={value}
        maxLength={500}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Précision (arrivée à 9 h 20, justificatif reçu…)"
        className="h-9 w-full rounded-md border border-line bg-white px-3 text-small text-text placeholder:text-subtle focus:border-blue-600 focus:outline-none disabled:bg-surface"
      />
    </div>
  )
}

function RollCallView({
  title,
  description,
  recorded,
  correctionNote = 'Toute correction est enregistrée avec son auteur et son heure (cahier des charges PLN-009).',
  locked,
  options,
  learners,
  draft,
  onStatus,
  onMarkRest,
  comments,
  onComment,
  extra,
  error = null,
  saving = false,
  onSave,
}) {
  const missing = learners.filter((person) => !draft[person.id]).length
  const tally = options.map((option) => ({ ...option, count: learners.filter((person) => draft[person.id] === option.id).length }))

  return (
    <div className="flex flex-col gap-8">
      <Link
        to={SPACE_ROUTES.trainer.sessions}
        className="inline-flex items-center gap-1.5 self-start rounded-sm text-small font-semibold text-blue-600 hover:text-blue-800"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Séances
      </Link>
      <SpaceHeader
        meta={`${recorded ? 'Appel enregistré' : 'Appel à saisir'} · ${description}`}
        title={title}
        actions={
          !locked &&
          missing > 0 && (
            <Button
              variant="secondary"
              icon={CheckCheck}
              iconPosition="left"
              onClick={() => onMarkRest(learners.map((person) => person.id))}
            >
              Marquer les autres présents
            </Button>
          )
        }
      />

      {locked && (
        <p className="flex items-center gap-3 rounded-xl border border-line bg-white p-5 text-small text-muted">
          <Lock className="size-5 shrink-0 text-blue-800" aria-hidden="true" />
          {locked}
        </p>
      )}
      {!locked && recorded && (
        <p className="flex items-center gap-3 rounded-xl border border-info-line bg-blue-100 p-5 text-small text-blue-800">
          <History className="size-5 shrink-0" aria-hidden="true" />
          {correctionNote}
        </p>
      )}

      <Panel
        flush
        title={`${learners.length} apprenant${learners.length > 1 ? 's' : ''} attendu${learners.length > 1 ? 's' : ''}`}
        id="rollcall"
        headerExtra={
          !locked && (
            <ul className="flex flex-wrap gap-2" aria-label="Décompte de l’appel">
              {tally.map((option) => (
                <li key={option.id} className="inline-flex items-center gap-1.5 rounded-sm bg-surface px-2 py-1 text-caption text-muted">
                  <span aria-hidden="true" className={cn('size-1.5 rounded-full', DOTS[option.tone])} />
                  {option.label}
                  <span className="font-semibold text-text tabular">{option.count}</span>
                </li>
              ))}
            </ul>
          )
        }
      >
        {learners.length === 0 ? (
          <p className="px-5 py-6 text-small text-muted md:px-6">Aucun apprenant inscrit n’est attendu à cette séance.</p>
        ) : (
          <ul className="mt-5 flex flex-col divide-y divide-line border-t border-line md:mt-6">
            {learners.map((person) => (
              <li key={person.id} className="flex flex-col gap-3 px-5 py-4 md:px-6">
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                  <span className="flex min-w-0 items-center gap-3">
                    <Avatar name={person.name} size="sm" />
                    <span className="flex min-w-0 flex-col">
                      <span className="truncate text-small font-semibold text-text">{person.name}</span>
                      {person.meta && <span className="text-caption text-muted">{person.meta}</span>}
                    </span>
                  </span>
                  <AttendanceChoice
                    name={person.name}
                    groupName={`presence-${person.id}`}
                    options={options}
                    value={draft[person.id]}
                    disabled={Boolean(locked)}
                    onChange={(status) => onStatus(person.id, status)}
                  />
                </div>
                {onComment && !locked && (
                  <PresenceComment learner={person} value={comments[person.id] ?? ''} onChange={(text) => onComment(person.id, text)} />
                )}
                {onComment && locked && comments[person.id] && <p className="text-caption text-muted">{comments[person.id]}</p>}
              </li>
            ))}
          </ul>
        )}
      </Panel>

      {!locked && learners.length > 0 && extra && <div className="rounded-xl border border-line bg-white p-5 md:p-6">{extra}</div>}
      {!locked && learners.length > 0 && (
        <div className="sticky bottom-4 z-10 flex flex-col gap-4 rounded-xl border border-line bg-white p-4 shadow-lg md:px-6">
          {error && (
            <Alert tone="error" title="L’appel n’a pas été enregistré">
              {error.message}
            </Alert>
          )}
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-small text-muted" aria-live="polite">
              {missing ? (
                <StatusPill tone="accent">
                  {missing} apprenant{missing > 1 ? 's' : ''} sans statut
                </StatusPill>
              ) : (
                'Tous les apprenants ont un statut.'
              )}
            </p>
            <Button onClick={onSave} disabled={missing > 0 || saving} icon={Save} iconPosition="left">
              {saving ? 'Enregistrement…' : recorded ? 'Enregistrer la correction' : 'Enregistrer l’appel'}
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

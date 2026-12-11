import { ArrowLeft, CheckCheck, History, Lock, Save } from 'lucide-react'
import { useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { Avatar } from '@/components/app/Avatar'
import { Panel } from '@/components/app/Panel'
import { SpaceHeader } from '@/components/app/SpaceHeader'
import { Button } from '@/components/ui/Button'
import { TextAreaField } from '@/components/ui/form/Inputs'
import { SPACE_ROUTES } from '@/config/routes'
import { ATTENDANCE_STATES, END_OF_TODAY, learnersOf, promotionById } from '@/demo/selectors'
import { formatDayLong, formatTime } from '@/demo/time'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { cn } from '@/utils/cn'
import { useTrainerSpace } from './useTrainerSpace'

const SELECTED = {
  present: 'border-success bg-success text-white',
  retard: 'border-orange-500 bg-orange-500 text-white',
  excuse: 'border-subtle bg-subtle text-white',
  absent: 'border-danger bg-danger text-white',
}

/** Sélecteur d'état de présence d'un apprenant (groupe radio accessible au clavier). */
function AttendanceChoice({ learner, value, onChange, disabled }) {
  return (
    <fieldset className="flex flex-wrap gap-1.5" disabled={disabled}>
      <legend className="sr-only">Présence de {learner.name}</legend>
      {ATTENDANCE_STATES.map((option) => (
        <label
          key={option.id}
          className={cn(
            'inline-flex h-9 cursor-pointer items-center rounded-md border px-3 text-small font-medium transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-blue-600',
            value === option.id ? SELECTED[option.id] : 'border-line bg-white text-text hover:border-line-strong',
            disabled && 'cursor-not-allowed opacity-60',
          )}
        >
          <input
            type="radio"
            name={`presence-${learner.id}`}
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

export default function TrainerRollCallPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { state, dispatch, notify, activeIds } = useTrainerSpace()
  const seance = state.seances.find((item) => item.id === id && activeIds.includes(item.promotionId))
  useDocumentMeta({ title: 'Appel · Espace formateur' })
  const [draft, setDraft] = useState(() => seance?.attendance ?? {})
  const [note, setNote] = useState(seance?.note ?? '')

  if (!seance) return <Navigate to={SPACE_ROUTES.trainer.sessions} replace />
  const promotion = promotionById(seance.promotionId)
  const learners = learnersOf(promotion.id)
  const upcoming = seance.start >= END_OF_TODAY
  const editing = Boolean(seance.attendance)
  const missing = learners.filter((person) => !draft[person.id]).length

  const save = () => {
    dispatch({ type: 'attendance/save', seanceId: seance.id, attendance: draft, note })
    notify(editing ? 'Présences corrigées : la modification est historisée.' : 'Appel enregistré.')
    navigate(SPACE_ROUTES.trainer.sessions)
  }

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
        eyebrow={editing ? 'Appel enregistré' : 'Faire l’appel'}
        title={seance.title}
        description={`${promotion.name} · ${formatDayLong(seance.start)}, ${formatTime(seance.start)} – ${formatTime(seance.end)} · ${seance.room}`}
        actions={
          !upcoming && (
            <Button
              variant="secondary"
              icon={CheckCheck}
              iconPosition="left"
              onClick={() => setDraft(Object.fromEntries(learners.map((person) => [person.id, draft[person.id] ?? 'present'])))}
            >
              Marquer les autres présents
            </Button>
          )
        }
      />

      {upcoming && (
        <p className="flex items-center gap-3 rounded-xl border border-line bg-white p-5 text-small text-muted">
          <Lock className="size-5 shrink-0 text-blue-800" aria-hidden="true" />
          L’appel s’ouvre le jour de la séance. Voici la liste des apprenants attendus.
        </p>
      )}
      {editing && (
        <p className="flex items-center gap-3 rounded-xl border border-info-line bg-blue-100 p-5 text-small text-blue-800">
          <History className="size-5 shrink-0" aria-hidden="true" />
          Toute correction est enregistrée avec son auteur et son heure (cahier des charges PLN-009).
        </p>
      )}

      <Panel flush>
        <ul className="flex flex-col divide-y divide-line">
          {learners.map((person) => (
            <li key={person.id} className="flex flex-col gap-3 px-5 py-4 md:flex-row md:items-center md:justify-between md:px-6">
              <span className="flex items-center gap-3">
                <Avatar name={person.name} size="sm" />
                <span className="text-small font-semibold text-text">{person.name}</span>
              </span>
              <AttendanceChoice
                learner={person}
                value={draft[person.id]}
                disabled={upcoming}
                onChange={(status) => setDraft((current) => ({ ...current, [person.id]: status }))}
              />
            </li>
          ))}
        </ul>
      </Panel>

      {!upcoming && (
        <div className="flex flex-col gap-5 rounded-xl border border-line bg-white p-5 md:p-6">
          <TextAreaField
            label="Observation sur la séance"
            rows={3}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            hint="Facultatif : visible par l’équipe pédagogique, pas par les apprenants."
          />
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-small text-muted" aria-live="polite">
              {missing ? `${missing} apprenant${missing > 1 ? 's' : ''} sans statut.` : 'Tous les apprenants ont un statut.'}
            </p>
            <Button onClick={save} disabled={missing > 0} icon={Save} iconPosition="left">
              {editing ? 'Enregistrer la correction' : 'Enregistrer l’appel'}
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

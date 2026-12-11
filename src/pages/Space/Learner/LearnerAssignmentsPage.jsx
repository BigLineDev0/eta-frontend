import { CalendarClock, ExternalLink, MessageSquareQuote, Upload } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Dialog } from '@/components/app/Dialog'
import { FilterTabs } from '@/components/app/FilterTabs'
import { formatGrade } from '@/components/app/format'
import { SpaceHeader } from '@/components/app/SpaceHeader'
import { StatusPill } from '@/components/app/StatusPill'
import { EmptyState } from '@/components/common/StateViews'
import { Button } from '@/components/ui/Button'
import { TextAreaField, TextField } from '@/components/ui/form/Inputs'
import { ASSIGNMENT_TYPES, assignmentsOf, submissionStatus, SUBMISSION_STATES } from '@/demo/selectors'
import { formatDayShort, formatRelativeDay, formatTime } from '@/demo/time'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { useLearnerSpace } from './useLearnerSpace'

const FILTERS = [
  { id: 'todo', label: 'À rendre', match: ['a-rendre', 'en-retard'] },
  { id: 'sent', label: 'En correction', match: ['rendu'] },
  { id: 'done', label: 'Corrigés', match: ['corrige'] },
]

function SubmitDialog({ assignment, onClose, onSubmit }) {
  const [link, setLink] = useState('')
  const [comment, setComment] = useState('')
  const [error, setError] = useState(null)

  const submit = (event) => {
    event.preventDefault()
    if (!/^https?:\/\/\S+\.\S+/.test(link.trim())) return setError('Indiquez un lien complet, par exemple https://github.com/…')
    onSubmit({ link: link.trim(), comment: comment.trim() })
    return undefined
  }

  return (
    <Dialog
      open={Boolean(assignment)}
      onClose={onClose}
      title="Déposer mon travail"
      description={assignment?.title}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Annuler
          </Button>
          <Button type="submit" form="submit-assignment" icon={Upload} iconPosition="left">
            Déposer
          </Button>
        </>
      }
    >
      <form id="submit-assignment" noValidate onSubmit={submit} className="flex flex-col gap-5">
        <p className="rounded-lg bg-surface p-4 text-small text-muted">{assignment?.instructions}</p>
        <TextField
          label="Lien du travail"
          required
          type="url"
          value={link}
          onChange={(event) => setLink(event.target.value)}
          error={error}
          hint="Dépôt GitHub, document partagé ou fichier en ligne. L’envoi de fichiers sera proposé avec la plateforme."
          placeholder="https://"
        />
        <TextAreaField
          label="Message au formateur"
          rows={3}
          value={comment}
          onChange={(event) => setComment(event.target.value)}
          hint="Facultatif."
        />
      </form>
    </Dialog>
  )
}

export default function LearnerAssignmentsPage() {
  useDocumentMeta({ title: 'Devoirs · Espace apprenant' })
  const { state, dispatch, notify, learner, promotion } = useLearnerSpace()
  const [searchParams, setSearchParams] = useSearchParams()
  const [filter, setFilter] = useState('todo')

  const items = assignmentsOf(state, promotion.id)
    .map((assignment) => ({ assignment, submission: submissionStatus(assignment, learner.id) }))
    .sort((a, b) => a.assignment.due - b.assignment.due)
  const target = items.find(
    (item) => item.assignment.id === searchParams.get('devoir') && ['a-rendre', 'en-retard'].includes(item.submission.status),
  )
  const active = FILTERS.find((item) => item.id === filter)
  const visible = items.filter((item) => active.match.includes(item.submission.status))

  const close = () => setSearchParams({}, { replace: true })
  const submit = ({ link, comment }) => {
    dispatch({ type: 'assignment/submit', assignmentId: target.assignment.id, learnerId: learner.id, link, comment })
    notify('Travail déposé : votre formateur est prévenu.')
    close()
  }

  return (
    <div className="flex flex-col gap-8">
      <SpaceHeader
        eyebrow="Devoirs"
        title="Exercices, projets et quiz"
        description="Déposez vos travaux avant l’échéance et retrouvez les retours de votre formateur."
      />

      <FilterTabs
        label="Filtrer les devoirs"
        value={filter}
        onChange={setFilter}
        options={FILTERS.map((item) => ({ ...item, count: items.filter((entry) => item.match.includes(entry.submission.status)).length }))}
      />

      {visible.length === 0 ? (
        <EmptyState title="Rien dans cette liste" description="Les devoirs apparaissent ici dès leur publication par votre formateur." />
      ) : (
        <ul className="grid gap-4 xl:grid-cols-2">
          {visible.map(({ assignment, submission }) => {
            const info = SUBMISSION_STATES[submission.status]
            return (
              <li key={assignment.id} className="flex flex-col gap-4 rounded-xl border border-line bg-white p-5 md:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-caption font-semibold tracking-[0.08em] text-orange-700 uppercase">
                    {ASSIGNMENT_TYPES[assignment.type]}
                  </p>
                  <StatusPill tone={info.tone}>{info.label}</StatusPill>
                </div>
                <div className="flex flex-col gap-1.5">
                  <h2 className="text-h4 font-semibold text-blue-800">{assignment.title}</h2>
                  <p className="text-small text-muted">{assignment.instructions}</p>
                </div>
                <p className="flex items-center gap-2 text-caption text-muted">
                  <CalendarClock className="size-4 text-blue-600" aria-hidden="true" />
                  Échéance : {formatDayShort(assignment.due)} à {formatTime(assignment.due)}
                  {['a-rendre', 'en-retard'].includes(submission.status) && !formatRelativeDay(assignment.due).startsWith('Le ') && (
                    <> · {formatRelativeDay(assignment.due).toLowerCase()}</>
                  )}
                </p>

                {submission.status === 'corrige' && (
                  <div className="flex gap-4 rounded-lg bg-surface p-4">
                    <p className="text-h3 font-semibold text-blue-800 tabular">{formatGrade(submission.grade)}</p>
                    <p className="flex gap-2 border-l border-line pl-4 text-small text-text">
                      <MessageSquareQuote className="mt-0.5 size-4 shrink-0 text-orange-500" aria-hidden="true" />
                      {submission.feedback}
                    </p>
                  </div>
                )}
                {submission.status === 'rendu' && submission.link && (
                  <a
                    href={submission.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 self-start text-small font-semibold text-blue-600 hover:text-blue-800"
                  >
                    Voir mon dépôt
                    <ExternalLink className="size-3.5" aria-hidden="true" />
                  </a>
                )}
                {['a-rendre', 'en-retard'].includes(submission.status) && (
                  <Button
                    onClick={() => setSearchParams({ devoir: assignment.id })}
                    icon={Upload}
                    iconPosition="left"
                    className="self-start"
                  >
                    Déposer mon travail
                  </Button>
                )}
              </li>
            )
          })}
        </ul>
      )}

      <SubmitDialog key={target?.assignment.id ?? 'none'} assignment={target?.assignment} onClose={close} onSubmit={submit} />
    </div>
  )
}

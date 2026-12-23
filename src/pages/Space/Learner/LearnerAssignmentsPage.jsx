import { CalendarClock, ExternalLink, ListChecks, MessageSquareQuote, Paperclip, Upload } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Dialog } from '@/components/app/Dialog'
import { FilterTabs } from '@/components/app/FilterTabs'
import { formatGrade } from '@/components/app/format'
import { useNotify } from '@/components/app/notifyContext'
import { SpaceHeader } from '@/components/app/SpaceHeader'
import { StatusPill } from '@/components/app/StatusPill'
import { EmptyState } from '@/components/common/StateViews'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { TextAreaField, TextField } from '@/components/ui/form/Inputs'
import { env } from '@/config/env'
import { ASSIGNMENT_KINDS, labelOf, WORK_STATUSES } from '@/config/statusLabels'
import { ASSIGNMENT_TYPES, assignmentsOf, submissionStatus, SUBMISSION_STATES } from '@/demo/selectors'
import { formatDayShort, formatRelativeDay, formatTime } from '@/demo/time'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { getMyAssignments, submitAssignment } from '@/services/learnerService'
import { LearnerLoad } from './LearnerLoad'
import { LearnerQuizDialog } from './LearnerQuizDialog'
import { useLearnerQuery } from './useLearnerQuery'
import { useLearnerSpace } from './useLearnerSpace'

/** Onglets : `group` de chaque devoir (à rendre, en correction, corrigé). */
const FILTERS = [
  { id: 'todo', label: 'À rendre' },
  { id: 'sent', label: 'En correction' },
  { id: 'done', label: 'Corrigés' },
]
const DEMO_GROUPS = { 'a-rendre': 'todo', 'en-retard': 'todo', rendu: 'sent', corrige: 'done' }
const LIVE_GROUPS = { todo: 'todo', missing: 'todo', submitted: 'sent', graded: 'done' }

const LINK_PATTERN = /^https?:\/\/\S+\.\S+/
const formatNumber = (value) => String(Math.round(value * 100) / 100).replace('.', ',')

export default function LearnerAssignmentsPage() {
  useDocumentMeta({ title: 'Devoirs · Espace apprenant' })
  return env.liveSpaces ? <LiveAssignments /> : <DemoAssignments />
}

/** Prototype : dépôt enregistré en mémoire. */
function DemoAssignments() {
  const { state, dispatch, notify, learner, promotion } = useLearnerSpace()
  const items = assignmentsOf(state, promotion.id).map((assignment) => {
    const submission = submissionStatus(assignment, learner.id)
    return {
      id: assignment.id,
      title: assignment.title,
      instructions: assignment.instructions,
      kind: ASSIGNMENT_TYPES[assignment.type],
      due: assignment.due,
      group: DEMO_GROUPS[submission.status],
      status: SUBMISSION_STATES[submission.status],
      canSubmit: ['a-rendre', 'en-retard'].includes(submission.status),
      submissionMode: 'link',
      link: submission.status === 'rendu' ? submission.link : null,
      grade: submission.status === 'corrige' ? { display: formatGrade(submission.grade), feedback: submission.feedback } : null,
    }
  })
  const submit = async (item, { link, comment }) => {
    dispatch({ type: 'assignment/submit', assignmentId: item.id, learnerId: learner.id, link, comment })
    notify('Travail déposé : votre formateur est prévenu.')
  }
  return (
    <AssignmentsView
      items={items}
      onSubmit={submit}
      linkHint="Dépôt GitHub, document partagé ou fichier en ligne. L’envoi de fichiers sera proposé avec la plateforme."
    />
  )
}

function toItem(work) {
  const { assignment, submission, grade } = work
  return {
    id: assignment.id,
    title: assignment.title,
    instructions: assignment.instructions,
    kind: ASSIGNMENT_KINDS[assignment.kind] ?? assignment.kind,
    due: assignment.due,
    group: LIVE_GROUPS[work.status] ?? 'todo',
    status: labelOf(WORK_STATUSES, work.status),
    canSubmit: work.canSubmit,
    submissionMode: assignment.submissionMode,
    isQuiz: assignment.submissionMode === 'quiz',
    link: submission?.link || null,
    hasFile: Boolean(submission?.hasFile),
    isLate: Boolean(submission?.isLate),
    grade: grade ? { display: `${formatNumber(grade.score)}/${formatNumber(assignment.maxScore)}`, feedback: grade.feedback } : null,
  }
}

/** Espace réel : devoirs publiés de la session, états calculés par le serveur. */
function LiveAssignments() {
  const query = useLearnerQuery('assignments', async (enrollment) => ({ works: await getMyAssignments(enrollment) }))
  return <LearnerLoad query={query}>{({ works }) => <LiveAssignmentList works={works} />}</LearnerLoad>
}

function LiveAssignmentList({ works }) {
  const notify = useNotify()
  // Lignes mises à jour par un dépôt (réponse de l'API), sans recharger toute la liste.
  const [updated, setUpdated] = useState({})
  const items = works.map((work) => toItem(updated[work.assignment.id] ?? work))

  const submit = async (item, values) => {
    const work = await submitAssignment(item.id, values)
    setUpdated((previous) => ({ ...previous, [item.id]: work }))
    notify(work.submission?.isLate ? 'Travail déposé, après l’échéance.' : 'Travail déposé.')
  }
  return (
    <AssignmentsView
      items={items}
      onSubmit={submit}
      linkHint="Dépôt GitHub, document partagé ou fichier en ligne."
      onQuizAnswered={(item, work) => {
        setUpdated((previous) => ({ ...previous, [item.id]: work }))
        notify('Réponses envoyées : votre note est disponible.')
      }}
    />
  )
}

function SubmitDialog({ item, linkHint, onClose, onSubmit }) {
  const mode = item?.submissionMode ?? 'link'
  const acceptsLink = mode === 'link' || mode === 'link_or_file'
  const acceptsFile = mode === 'file' || mode === 'link_or_file'
  const [link, setLink] = useState('')
  const [file, setFile] = useState(null)
  const [comment, setComment] = useState('')
  const [errors, setErrors] = useState({})
  const [sending, setSending] = useState(false)

  const submit = async (event) => {
    event.preventDefault()
    const value = link.trim()
    const found = {}
    if (value && !LINK_PATTERN.test(value)) found.link = 'Indiquez un lien complet, par exemple https://github.com/…'
    if (!value && !file) {
      if (mode === 'file') found.file = 'Joignez le fichier de votre travail.'
      else if (mode === 'link') found.link = 'Indiquez un lien complet, par exemple https://github.com/…'
      else found.link = 'Indiquez un lien ou joignez un fichier.'
    }
    setErrors(found)
    if (Object.keys(found).length) return
    setSending(true)
    try {
      await onSubmit(item, { link: value, file, comment: comment.trim() })
      onClose()
    } catch (error) {
      const fields = error?.fieldErrors ?? {}
      setErrors({ ...fields, form: Object.keys(fields).length ? null : (error?.message ?? 'Le dépôt a échoué.') })
      setSending(false)
    }
  }

  return (
    <Dialog
      open={Boolean(item)}
      onClose={onClose}
      title={item?.link || item?.hasFile ? 'Remplacer mon dépôt' : 'Déposer mon travail'}
      description={item?.title}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Annuler
          </Button>
          <Button type="submit" form="submit-assignment" icon={Upload} iconPosition="left" loading={sending}>
            Déposer
          </Button>
        </>
      }
    >
      <form id="submit-assignment" noValidate onSubmit={submit} className="flex flex-col gap-5">
        {errors.form && <Alert tone="error">{errors.form}</Alert>}
        {item?.instructions && <p className="rounded-lg bg-surface p-4 text-small text-muted">{item.instructions}</p>}
        {acceptsLink && (
          <TextField
            label="Lien du travail"
            required={mode === 'link'}
            type="url"
            value={link}
            onChange={(event) => setLink(event.target.value)}
            error={errors.link}
            hint={linkHint}
            placeholder="https://"
          />
        )}
        {acceptsFile && (
          <div className="flex flex-col gap-2">
            <label htmlFor="submission-file" className="text-small font-semibold text-text">
              Fichier{mode === 'file' && <span className="text-danger"> *</span>}
            </label>
            <input
              id="submission-file"
              type="file"
              onChange={(event) => setFile(event.target.files?.[0] ?? null)}
              aria-invalid={Boolean(errors.file)}
              aria-describedby="submission-file-hint"
              className="block w-full rounded-md border border-line bg-white text-small text-text file:mr-3 file:border-0 file:border-r file:border-line file:bg-surface file:px-4 file:py-2.5 file:font-semibold file:text-blue-800"
            />
            <p id="submission-file-hint" className={errors.file ? 'text-caption text-danger' : 'text-caption text-muted'}>
              {errors.file ?? 'Le format et la taille du fichier sont vérifiés à l’envoi.'}
            </p>
          </div>
        )}
        <TextAreaField
          label="Message au formateur"
          rows={3}
          value={comment}
          onChange={(event) => setComment(event.target.value)}
          error={errors.comment}
          hint="Facultatif."
        />
      </form>
    </Dialog>
  )
}

function AssignmentsView({ items, onSubmit, linkHint, onQuizAnswered }) {
  const [searchParams, setSearchParams] = useSearchParams()
  const [filter, setFilter] = useState('todo')

  const sorted = [...items].sort((a, b) => a.due - b.due)
  const chosen = sorted.find((item) => String(item.id) === searchParams.get('devoir'))
  const target = chosen && !chosen.isQuiz && chosen.canSubmit ? chosen : undefined
  const visible = sorted.filter((item) => item.group === filter)
  const close = () => setSearchParams({}, { replace: true })

  return (
    <div className="flex flex-col gap-8">
      <SpaceHeader title="Devoirs" />

      <FilterTabs
        label="Filtrer les devoirs"
        value={filter}
        onChange={setFilter}
        options={FILTERS.map((item) => ({ ...item, count: items.filter((entry) => entry.group === item.id).length }))}
      />

      {visible.length === 0 ? (
        <EmptyState title="Rien dans cette liste" description="Les devoirs apparaissent ici dès leur publication par votre formateur." />
      ) : (
        <ul className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          {visible.map((item) => (
            <li key={item.id} className="flex flex-col gap-4 rounded-xl border border-line bg-white p-5 md:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-caption text-muted">{item.kind}</p>
                <StatusPill tone={item.status.tone}>{item.status.label}</StatusPill>
              </div>
              <div className="flex flex-col gap-1.5">
                <h2 className="text-h4 font-semibold text-blue-800">{item.title}</h2>
                {item.instructions && <p className="text-small text-muted">{item.instructions}</p>}
              </div>
              <p className="flex items-center gap-2 text-caption text-muted">
                <CalendarClock className="size-4 text-blue-600" aria-hidden="true" />
                Échéance : {formatDayShort(item.due)} à {formatTime(item.due)}
                {item.group === 'todo' && !formatRelativeDay(item.due).startsWith('Le ') && (
                  <> · {formatRelativeDay(item.due).toLowerCase()}</>
                )}
              </p>

              {item.grade && (
                <div className="flex gap-4 rounded-lg bg-surface p-4">
                  <p className="text-h3 font-semibold text-blue-800 tabular">{item.grade.display}</p>
                  {item.grade.feedback && (
                    <p className="flex gap-2 border-l border-line pl-4 text-small text-text">
                      <MessageSquareQuote className="mt-0.5 size-4 shrink-0 text-orange-500" aria-hidden="true" />
                      {item.grade.feedback}
                    </p>
                  )}
                </div>
              )}
              {item.group === 'sent' && (item.link || item.hasFile) && (
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                  {item.link && (
                    <a
                      href={item.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-small font-semibold text-blue-600 hover:text-blue-800"
                    >
                      Voir mon dépôt
                      <ExternalLink className="size-3.5" aria-hidden="true" />
                    </a>
                  )}
                  {item.hasFile && (
                    <span className="inline-flex items-center gap-1.5 text-small text-muted">
                      <Paperclip className="size-3.5" aria-hidden="true" />
                      Fichier déposé
                    </span>
                  )}
                  {item.isLate && <span className="text-caption text-muted">Déposé après l’échéance</span>}
                </div>
              )}
              {item.isQuiz && (item.canSubmit || item.grade) && (
                <Button
                  onClick={() => setSearchParams({ devoir: item.id })}
                  icon={ListChecks}
                  iconPosition="left"
                  variant={item.canSubmit ? 'primary' : 'secondary'}
                  size={item.canSubmit ? 'md' : 'sm'}
                  className="self-start"
                >
                  {item.canSubmit ? 'Répondre au quiz' : 'Voir mes réponses'}
                </Button>
              )}
              {!item.isQuiz && item.canSubmit && item.group === 'todo' && (
                <Button onClick={() => setSearchParams({ devoir: item.id })} icon={Upload} iconPosition="left" className="self-start">
                  Déposer mon travail
                </Button>
              )}
              {item.canSubmit && item.group === 'sent' && (
                <Button onClick={() => setSearchParams({ devoir: item.id })} variant="secondary" size="sm" className="self-start">
                  Remplacer mon dépôt
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}

      {chosen?.isQuiz && (
        <LearnerQuizDialog key={chosen.id} assignment={chosen} onClose={close} onAnswered={(work) => onQuizAnswered(chosen, work)} />
      )}
      <SubmitDialog key={target?.id ?? 'none'} item={target} linkHint={linkHint} onClose={close} onSubmit={onSubmit} />
    </div>
  )
}

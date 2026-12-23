import { CircleCheckBig, ExternalLink, MessageSquareQuote, Paperclip } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Avatar } from '@/components/app/Avatar'
import { DataList } from '@/components/app/DataList'
import { Dialog } from '@/components/app/Dialog'
import { formatGrade } from '@/components/app/format'
import { useNotify } from '@/components/app/notifyContext'
import { Panel, PanelEmpty } from '@/components/app/Panel'
import { SpaceHeader } from '@/components/app/SpaceHeader'
import { StatusPill } from '@/components/app/StatusPill'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { SelectField, TextAreaField, TextField } from '@/components/ui/form/Inputs'
import { env } from '@/config/env'
import { ASSIGNMENT_KINDS, RUBRIC_LEVELS } from '@/config/statusLabels'
import { ASSIGNMENT_TYPES, learnerById, promotionById, toGrade } from '@/demo/selectors'
import { formatDayShort, formatRelativeDay, formatTime } from '@/demo/time'
import { useAsync } from '@/hooks/useAsync'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { getAssignmentRubric, getGradingQueue, gradeSubmission } from '@/services/trainerService'
import { SpaceLoad } from '../SpaceLoad'
import { useTrainerSpace } from './useTrainerSpace'

const DEMO_LEVELS = [
  { value: 'insuffisant', label: 'Insuffisant' },
  { value: 'en-cours', label: 'En cours d’acquisition' },
  { value: 'acquis', label: 'Acquis' },
  { value: 'maitrise', label: 'Maîtrisé' },
]

const formatScore = (value) => String(value).replace('.', ',')

export default function TrainerGradingPage() {
  useDocumentMeta({ title: 'Corrections · Espace formateur' })
  return env.liveSpaces ? <LiveGrading /> : <DemoGrading />
}

/** Prototype : corrections enregistrées en mémoire. */
function DemoGrading() {
  const { state, dispatch, notify, activeIds } = useTrainerSpace()
  const pending = toGrade(state, activeIds)
  const recent = state.assignments
    .filter((assignment) => activeIds.includes(assignment.promotionId))
    .flatMap((assignment) =>
      Object.entries(assignment.submissions)
        .filter(([, submission]) => submission.status === 'corrige' && submission.gradedAt)
        .map(([id, submission]) => ({
          key: `${assignment.id}-${id}`,
          label: `${learnerById(id).name} · ${assignment.title}`,
          grade: formatGrade(submission.grade),
        })),
    )

  const items = pending.map(({ assignment, learnerId, submission }) => ({
    key: `${assignment.id}:${learnerId}`,
    name: learnerById(learnerId).name,
    title: assignment.title,
    meta: `${ASSIGNMENT_TYPES[assignment.type]} · ${promotionById(assignment.promotionId).short}`,
    submittedAt: submission.submittedAt,
    link: submission.link,
    comment: submission.comment,
    maxScore: 20,
    criteria: assignment.criteria ?? [],
    save: async ({ score, feedback, levels }) => {
      dispatch({ type: 'assignment/grade', assignmentId: assignment.id, learnerId, grade: score, feedback, criteria: levels })
      notify(`Correction publiée pour ${learnerById(learnerId).name}.`)
    },
  }))

  return (
    <GradingView
      items={items}
      recent={recent.length ? { title: 'Corrigés pendant cette démonstration', items: recent } : null}
      renderDialog={({ item, onClose }) => (
        <GradingDialog
          key={item?.key ?? 'none'}
          item={item}
          criteria={item?.criteria ?? []}
          levels={DEMO_LEVELS}
          onClose={onClose}
          onSave={async (values) => {
            await item.save(values)
            onClose()
          }}
        />
      )}
    />
  )
}

/** Espace réel : file de correction du serveur (rendus sans note publiée, brouillons compris). */
function LiveGrading() {
  const query = useAsync(getGradingQueue, 'trainer:grading')
  return <SpaceLoad query={query}>{(queue) => <LiveQueue initial={queue} />}</SpaceLoad>
}

function LiveQueue({ initial }) {
  const notify = useNotify()
  const [queue, setQueue] = useState(initial)

  const items = queue.map((submission) => ({
    key: String(submission.id),
    submission,
    name: submission.student.fullName,
    title: submission.assignment.title,
    meta: [ASSIGNMENT_KINDS[submission.assignment.kind] ?? submission.assignment.kind, submission.assignment.cohortLabel]
      .filter(Boolean)
      .join(' · '),
    submittedAt: submission.submittedAt,
    isLate: submission.isLate,
    draft: submission.draft,
    link: submission.link,
    fileHref: submission.fileHref,
    comment: submission.comment,
    maxScore: submission.assignment.maxScore ?? 20,
  }))

  const save = async (item, { score, feedback, levels, publish }) => {
    const updated = await gradeSubmission(item.submission.id, {
      score,
      feedback,
      publish,
      rubricLevels: Object.entries(levels)
        .filter(([, level]) => level)
        .map(([criterion, level]) => ({ criterion, level })),
    })
    if (publish) {
      setQueue((current) => current.filter((entry) => entry.id !== item.submission.id))
      notify(`Correction publiée : ${item.name} voit sa note et votre retour.`)
    } else {
      setQueue((current) => current.map((entry) => (entry.id === updated.id ? updated : entry)))
      notify('Brouillon enregistré : la note n’est pas encore visible de l’apprenant.')
    }
  }

  return (
    <GradingView
      items={items}
      renderDialog={({ item, onClose }) => (
        <LiveGradingDialog
          key={item?.key ?? 'none'}
          item={item}
          onClose={onClose}
          onSave={async (values) => {
            await save(item, values)
            onClose()
          }}
        />
      )}
    />
  )
}

/** Charge la grille d'évaluation du devoir avant d'afficher le formulaire. */
function LiveGradingDialog({ item, onClose, onSave }) {
  const assignmentId = item?.submission.assignment.id
  const rubric = useAsync(
    () => (assignmentId ? getAssignmentRubric(assignmentId) : Promise.resolve(null)),
    `trainer:rubric:${assignmentId ?? 'none'}`,
  )
  return (
    <GradingDialog
      item={item}
      criteria={rubric.data?.criteria ?? []}
      instructions={rubric.data?.instructions}
      loadingCriteria={rubric.isLoading}
      levels={RUBRIC_LEVELS}
      allowDraft
      onClose={onClose}
      onSave={onSave}
    />
  )
}

/**
 * Correction d'un rendu : grille de critères (PED-010) si le devoir en a une, note sur le barème du
 * devoir et retour écrit. `allowDraft` : enregistrement sans publication (note invisible de l'apprenant).
 */
function GradingDialog({
  item,
  criteria,
  instructions,
  loadingCriteria = false,
  levels: levelOptions,
  allowDraft = false,
  onClose,
  onSave,
}) {
  const draft = item?.draft
  const [levels, setLevels] = useState(() => Object.fromEntries((draft?.rubricLevels ?? []).map((entry) => [entry.criterion, entry.level])))
  const [score, setScore] = useState(draft ? formatScore(draft.score) : '')
  const [feedback, setFeedback] = useState(draft?.feedback ?? '')
  const [errors, setErrors] = useState({})
  const [status, setStatus] = useState({ saving: null, error: null })
  const max = item?.maxScore ?? 20

  const submit = async (publish) => {
    const value = Number(String(score).replace(',', '.'))
    const next = {}
    if (score === '' || Number.isNaN(value) || value < 0 || value > max) next.score = `Saisissez une note entre 0 et ${formatScore(max)}.`
    if (publish && feedback.trim().length < 10)
      next.feedback = 'Un retour écrit aide l’apprenant à progresser : quelques phrases suffisent.'
    setErrors(next)
    if (Object.keys(next).length) return
    setStatus({ saving: publish ? 'publish' : 'draft', error: null })
    try {
      await onSave({ score: value, feedback: feedback.trim(), levels, publish })
    } catch (error) {
      setErrors({ score: error.fieldErrors?.score, feedback: error.fieldErrors?.feedback })
      setStatus({ saving: null, error: error.fieldErrors?.score || error.fieldErrors?.feedback ? null : error })
    }
  }

  return (
    <Dialog
      side
      open={Boolean(item)}
      onClose={onClose}
      title="Corriger le rendu"
      description={item && `${item.name} · ${item.title}`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Annuler
          </Button>
          {allowDraft && (
            <Button variant="secondary" onClick={() => submit(false)} disabled={Boolean(status.saving)}>
              {status.saving === 'draft' ? 'Enregistrement…' : 'Enregistrer sans publier'}
            </Button>
          )}
          <Button type="submit" form="grading-form" disabled={Boolean(status.saving)}>
            {status.saving === 'publish' ? 'Publication…' : 'Publier la correction'}
          </Button>
        </>
      }
    >
      {item && (
        <form
          id="grading-form"
          noValidate
          onSubmit={(event) => {
            event.preventDefault()
            submit(true)
          }}
          className="flex flex-col gap-6"
        >
          <div className="flex flex-col gap-2.5 rounded-lg bg-surface p-4 text-small">
            <p className="flex flex-wrap items-center gap-2 text-muted">
              Rendu le {formatDayShort(item.submittedAt)} à {formatTime(item.submittedAt)}
              {item.isLate && <StatusPill tone="warning">Après l’échéance</StatusPill>}
            </p>
            <div className="flex flex-wrap gap-x-5 gap-y-2">
              {item.link && (
                <a
                  href={item.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-semibold text-blue-600 hover:text-blue-800"
                >
                  Ouvrir le travail
                  <ExternalLink className="size-3.5" aria-hidden="true" />
                </a>
              )}
              {item.fileHref && (
                <a href={item.fileHref} className="inline-flex items-center gap-1.5 font-semibold text-blue-600 hover:text-blue-800">
                  <Paperclip className="size-3.5" aria-hidden="true" />
                  Télécharger le fichier
                </a>
              )}
            </div>
            {item.comment && (
              <p className="flex gap-2 text-text">
                <MessageSquareQuote className="mt-0.5 size-4 shrink-0 text-orange-500" aria-hidden="true" />
                {item.comment}
              </p>
            )}
            {instructions && (
              <details className="text-muted">
                <summary className="cursor-pointer font-semibold text-blue-800">Consignes du devoir</summary>
                <p className="mt-2 whitespace-pre-line">{instructions}</p>
              </details>
            )}
          </div>

          {loadingCriteria && <div className="h-24 animate-pulse rounded-lg bg-sunken" aria-hidden="true" />}
          {!loadingCriteria && criteria.length > 0 && (
            <fieldset className="flex flex-col gap-4">
              <legend className="mb-3 text-small font-semibold text-text">Grille d’évaluation</legend>
              {criteria.map((criterion) => (
                <SelectField
                  key={criterion}
                  label={criterion}
                  options={levelOptions}
                  placeholder="Niveau atteint…"
                  value={levels[criterion] ?? ''}
                  onChange={(event) => setLevels((current) => ({ ...current, [criterion]: event.target.value }))}
                />
              ))}
            </fieldset>
          )}

          <TextField
            label={`Note sur ${formatScore(max)}`}
            required
            inputMode="decimal"
            value={score}
            onChange={(event) => setScore(event.target.value)}
            error={errors.score}
            className="max-w-40"
          />
          <TextAreaField
            label="Retour à l’apprenant"
            required
            rows={5}
            value={feedback}
            onChange={(event) => setFeedback(event.target.value)}
            error={errors.feedback}
            hint="Points forts, axes de progrès, ressources conseillées."
          />
          {allowDraft && (
            <p className="text-caption text-muted">
              Une note publiée devient visible de l’apprenant ; toute modification ultérieure demandera un motif et sera tracée.
            </p>
          )}
          {status.error && (
            <Alert tone="error" title="La correction n’a pas été enregistrée">
              {status.error.message}
            </Alert>
          )}
        </form>
      )}
    </Dialog>
  )
}

function GradingView({ items, recent = null, renderDialog }) {
  const [searchParams, setSearchParams] = useSearchParams()
  const current = items.find((item) => item.key === searchParams.get('rendu'))
  const close = () => setSearchParams({}, { replace: true })
  const drafts = items.filter((item) => item.draft).length

  return (
    <div className="flex flex-col gap-8">
      <SpaceHeader title="Rendus à corriger" />

      <Panel
        title={`En attente (${items.length})`}
        description={drafts ? `Dont ${drafts} brouillon${drafts > 1 ? 's' : ''} non publié${drafts > 1 ? 's' : ''}.` : undefined}
        id="pending"
      >
        <DataList
          caption="Rendus en attente de correction"
          rows={items}
          rowKey={(row) => row.key}
          empty={<PanelEmpty icon={CircleCheckBig}>Aucun rendu en attente : tout est corrigé.</PanelEmpty>}
          columns={[
            {
              key: 'learner',
              header: 'Apprenant',
              render: (row) => (
                <span className="flex items-center gap-3">
                  <Avatar name={row.name} size="sm" />
                  <span className="font-semibold text-text">{row.name}</span>
                </span>
              ),
            },
            {
              key: 'assignment',
              header: 'Devoir',
              render: (row) => (
                <span className="flex flex-col">
                  <span className="text-text">{row.title}</span>
                  <span className="text-caption text-muted">{row.meta}</span>
                </span>
              ),
            },
            {
              key: 'sent',
              header: 'Rendu',
              render: (row) => (
                <span className="flex flex-col">
                  <span className="text-muted tabular">{formatRelativeDay(row.submittedAt)}</span>
                  {row.isLate && <span className="text-caption text-warning">Après l’échéance</span>}
                </span>
              ),
            },
            {
              key: 'state',
              header: 'État',
              render: (row) =>
                row.draft ? (
                  <StatusPill tone="accent">Brouillon · {formatScore(row.draft.score)}</StatusPill>
                ) : (
                  <StatusPill tone="info">À corriger</StatusPill>
                ),
            },
            {
              key: 'action',
              header: <span className="sr-only">Action</span>,
              mobileLabel: 'Action',
              className: 'text-right',
              render: (row) => (
                <Button size="sm" variant={row.draft ? 'secondary' : 'primary'} onClick={() => setSearchParams({ rendu: row.key })}>
                  {row.draft ? 'Reprendre' : 'Corriger'}
                </Button>
              ),
            },
          ]}
        />
      </Panel>

      {recent && (
        <Panel title={recent.title} id="recent">
          <ul className="flex flex-col divide-y divide-line">
            {recent.items.map((row) => (
              <li key={row.key} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
                <span className="text-small text-text">{row.label}</span>
                <span className="text-small font-semibold text-blue-800 tabular">{row.grade}</span>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      {renderDialog({ item: current, onClose: close })}
    </div>
  )
}

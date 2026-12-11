import { ExternalLink, MessageSquareQuote } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Avatar } from '@/components/app/Avatar'
import { DataList } from '@/components/app/DataList'
import { Dialog } from '@/components/app/Dialog'
import { formatGrade } from '@/components/app/format'
import { Panel, PanelEmpty } from '@/components/app/Panel'
import { SpaceHeader } from '@/components/app/SpaceHeader'
import { Button } from '@/components/ui/Button'
import { SelectField, TextAreaField, TextField } from '@/components/ui/form/Inputs'
import { ASSIGNMENT_TYPES, learnerById, promotionById, toGrade } from '@/demo/selectors'
import { formatDayShort, formatRelativeDay } from '@/demo/time'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { useTrainerSpace } from './useTrainerSpace'

const LEVELS = [
  { value: 'insuffisant', label: 'Insuffisant' },
  { value: 'en-cours', label: 'En cours d’acquisition' },
  { value: 'acquis', label: 'Acquis' },
  { value: 'maitrise', label: 'Maîtrisé' },
]

/** Correction d'un rendu : grille de critères (PED-010) si définie, note sur 20 et retour écrit. */
function GradingDialog({ item, onClose, onSave }) {
  const criteria = item?.assignment.criteria ?? []
  const [levels, setLevels] = useState({})
  const [grade, setGrade] = useState('')
  const [feedback, setFeedback] = useState('')
  const [errors, setErrors] = useState({})

  const submit = (event) => {
    event.preventDefault()
    const value = Number(String(grade).replace(',', '.'))
    const next = {}
    if (grade === '' || Number.isNaN(value) || value < 0 || value > 20) next.grade = 'Saisissez une note entre 0 et 20.'
    if (feedback.trim().length < 10) next.feedback = 'Un retour écrit aide l’apprenant à progresser.'
    setErrors(next)
    if (Object.keys(next).length) return
    onSave({ grade: value, feedback: feedback.trim(), criteria: levels })
  }

  const learner = item && learnerById(item.learnerId)
  return (
    <Dialog
      side
      open={Boolean(item)}
      onClose={onClose}
      title="Corriger le rendu"
      description={item && `${learner.name} · ${item.assignment.title}`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Annuler
          </Button>
          <Button type="submit" form="grading-form">
            Publier la correction
          </Button>
        </>
      }
    >
      {item && (
        <form id="grading-form" noValidate onSubmit={submit} className="flex flex-col gap-6">
          <div className="flex flex-col gap-2 rounded-lg bg-surface p-4 text-small">
            <p className="text-muted">Rendu {formatRelativeDay(item.submission.submittedAt).toLowerCase()}</p>
            {item.submission.link && (
              <a
                href={item.submission.link}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-semibold text-blue-600 hover:text-blue-800"
              >
                Ouvrir le travail
                <ExternalLink className="size-3.5" aria-hidden="true" />
              </a>
            )}
            {item.submission.comment && (
              <p className="flex gap-2 text-text">
                <MessageSquareQuote className="mt-0.5 size-4 shrink-0 text-orange-500" aria-hidden="true" />
                {item.submission.comment}
              </p>
            )}
          </div>

          {criteria.length > 0 && (
            <fieldset className="flex flex-col gap-4">
              <legend className="mb-3 text-small font-semibold text-text">Grille d’évaluation</legend>
              {criteria.map((criterion) => (
                <SelectField
                  key={criterion}
                  label={criterion}
                  options={LEVELS}
                  placeholder="Niveau atteint…"
                  value={levels[criterion] ?? ''}
                  onChange={(event) => setLevels((current) => ({ ...current, [criterion]: event.target.value }))}
                />
              ))}
            </fieldset>
          )}

          <TextField
            label="Note sur 20"
            required
            inputMode="decimal"
            value={grade}
            onChange={(event) => setGrade(event.target.value)}
            error={errors.grade}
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
        </form>
      )}
    </Dialog>
  )
}

export default function TrainerGradingPage() {
  useDocumentMeta({ title: 'Corrections · Espace formateur' })
  const { state, dispatch, notify, activeIds } = useTrainerSpace()
  const [searchParams, setSearchParams] = useSearchParams()
  const pending = toGrade(state, activeIds)
  const [assignmentId, learnerId] = (searchParams.get('rendu') ?? '').split(':')
  const current = pending.find((item) => item.assignment.id === assignmentId && item.learnerId === learnerId)

  const recent = state.assignments
    .filter((assignment) => activeIds.includes(assignment.promotionId))
    .flatMap((assignment) =>
      Object.entries(assignment.submissions)
        .filter(([, submission]) => submission.status === 'corrige' && submission.gradedAt)
        .map(([id, submission]) => ({ assignment, learnerId: id, submission })),
    )

  const close = () => setSearchParams({}, { replace: true })
  const save = (result) => {
    dispatch({ type: 'assignment/grade', assignmentId: current.assignment.id, learnerId: current.learnerId, ...result })
    notify(`Correction publiée pour ${learnerById(current.learnerId).name}.`)
    close()
  }

  return (
    <div className="flex flex-col gap-8">
      <SpaceHeader
        eyebrow="Corrections"
        title="Rendus à corriger"
        description="Les apprenants reçoivent la note et votre retour dès la publication de la correction."
      />

      <Panel title={`En attente (${pending.length})`} id="pending">
        <DataList
          caption="Rendus en attente de correction"
          rows={pending}
          rowKey={(row) => `${row.assignment.id}-${row.learnerId}`}
          empty={<PanelEmpty>Aucun rendu en attente : tout est corrigé.</PanelEmpty>}
          columns={[
            {
              key: 'learner',
              header: 'Apprenant',
              render: (row) => (
                <span className="flex items-center gap-3">
                  <Avatar name={learnerById(row.learnerId).name} size="sm" />
                  <span className="font-semibold text-text">{learnerById(row.learnerId).name}</span>
                </span>
              ),
            },
            {
              key: 'assignment',
              header: 'Devoir',
              render: (row) => (
                <span className="flex flex-col">
                  <span className="text-text">{row.assignment.title}</span>
                  <span className="text-caption text-muted">
                    {ASSIGNMENT_TYPES[row.assignment.type]} · {promotionById(row.assignment.promotionId).short}
                  </span>
                </span>
              ),
            },
            {
              key: 'sent',
              header: 'Rendu le',
              render: (row) => <span className="text-muted tabular">{formatDayShort(row.submission.submittedAt)}</span>,
            },
            {
              key: 'action',
              header: <span className="sr-only">Action</span>,
              mobileLabel: 'Action',
              className: 'text-right',
              render: (row) => (
                <Button size="sm" onClick={() => setSearchParams({ rendu: `${row.assignment.id}:${row.learnerId}` })}>
                  Corriger
                </Button>
              ),
            },
          ]}
        />
      </Panel>

      {recent.length > 0 && (
        <Panel title="Corrigés pendant cette démonstration" id="recent">
          <ul className="flex flex-col divide-y divide-line">
            {recent.map((row) => (
              <li
                key={`${row.assignment.id}-${row.learnerId}`}
                className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0"
              >
                <span className="text-small text-text">
                  {learnerById(row.learnerId).name} · {row.assignment.title}
                </span>
                <span className="text-small font-semibold text-blue-800 tabular">{formatGrade(row.submission.grade)}</span>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      <GradingDialog
        key={current ? `${current.assignment.id}-${current.learnerId}` : 'none'}
        item={current}
        onClose={close}
        onSave={save}
      />
    </div>
  )
}

import { FilePlus2, Plus, Trash2, Upload } from 'lucide-react'
import { useRef, useState } from 'react'
import { Dialog } from '@/components/app/Dialog'
import { Button } from '@/components/ui/Button'
import { CheckboxField, SelectField, TextAreaField, TextField } from '@/components/ui/form/Inputs'
import { ASSIGNMENT_KINDS, RESOURCE_KINDS } from '@/config/statusLabels'
import { addDays, TODAY } from '@/demo/time'
import { isoDay } from '@/services/spaceFormat'
import { createAssignment, createResource } from '@/services/trainerService'
import { ActionError } from '../Team/teamLive'
import { QuizEditor } from './QuizEditor'
import { draftErrors, newQuestion, toQuestions } from './quizDraft'

/**
 * Création d'un devoir (PED-005, grille PED-010) et d'une ressource (PED-001) dans une session.
 * Le serveur vérifie le périmètre du formateur, les formats de fichier et notifie les apprenants
 * à la publication d'un devoir.
 */

const SUBMISSION_MODES = [
  { value: 'link_or_file', label: 'Lien ou fichier' },
  { value: 'link', label: 'Lien seulement' },
  { value: 'file', label: 'Fichier seulement' },
  { value: 'quiz', label: 'Quiz en ligne, corrigé automatiquement' },
  { value: 'none', label: 'Sans rendu (évaluation en séance)' },
]
const ACCEPTED = '.pdf,.png,.jpg,.jpeg,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.odt,.ods,.odp,.zip,.txt,.csv'

const moduleOptions = (modules) => modules.map((module) => ({ value: String(module.id), label: `${module.index + 1}. ${module.title}` }))
const kindOptions = (map) => Object.entries(map).map(([value, label]) => ({ value, label }))

function useSaving() {
  const [saving, setSaving] = useState(false)
  const [failure, setFailure] = useState(null)
  const run = async (task) => {
    setSaving(true)
    setFailure(null)
    try {
      await task()
    } catch (error) {
      setFailure(error)
    } finally {
      setSaving(false)
    }
  }
  return { saving, failure, run }
}

/* ---------- Devoir ---------- */

export function AssignmentDialog({ cohort, modules, onClose, onCreated }) {
  const [values, setValues] = useState({
    title: '',
    kind: 'homework',
    moduleId: '',
    instructions: '',
    day: isoDay(addDays(TODAY, 7)),
    time: '23:59',
    maxScore: '20',
    submissionMode: 'link_or_file',
    isMandatory: false,
    publish: true,
  })
  const [rubric, setRubric] = useState([])
  const [questions, setQuestions] = useState(() => [newQuestion()])
  const [questionErrors, setQuestionErrors] = useState({})
  const draftId = useRef(null)
  const isQuiz = values.submissionMode === 'quiz'
  const [errors, setErrors] = useState({})
  const { saving, failure, run } = useSaving()
  const set = (name) => (event) =>
    setValues((current) => ({ ...current, [name]: event.target.type === 'checkbox' ? event.target.checked : event.target.value }))
  const setCriterion = (index, name) => (event) =>
    setRubric((current) => current.map((item, position) => (position === index ? { ...item, [name]: event.target.value } : item)))

  const submit = (event) => {
    event.preventDefault()
    const next = {}
    if (values.title.trim().length < 3) next.title = 'Donnez un titre au devoir.'
    const dueAt = values.day && values.time ? new Date(`${values.day}T${values.time}`) : null
    if (!dueAt) next.day = 'Date et heure de l’échéance ?'
    else if (dueAt <= new Date()) next.day = 'L’échéance doit être à venir.'
    const maxScore = Number(values.maxScore)
    if (!Number.isFinite(maxScore) || maxScore < 1) next.maxScore = 'Au moins 1.'
    const criteria = rubric.filter((item) => item.label.trim() || item.points)
    criteria.forEach((item, index) => {
      if (!item.label.trim()) next[`criterion-${index}`] = 'Libellé du critère ?'
      if (item.points && !(Number(item.points) > 0)) next[`criterion-${index}`] = 'Barème positif attendu.'
    })
    const wrongQuestions = isQuiz ? draftErrors(questions) : {}
    setErrors(next)
    setQuestionErrors(wrongQuestions)
    if (Object.keys(next).length || Object.keys(wrongQuestions).length) return
    run(async () => {
      const assignment = await createAssignment({
        cohortId: cohort.id,
        moduleId: values.moduleId,
        title: values.title.trim(),
        instructions: values.instructions.trim(),
        kind: values.kind,
        dueAt,
        maxScore,
        submissionMode: values.submissionMode,
        isMandatory: values.isMandatory,
        questions: isQuiz ? toQuestions(questions) : null,
        draftId: draftId.current,
        onDraft: (id) => {
          draftId.current = id
        },
        rubric: (isQuiz ? [] : criteria).map((item) => ({
          label: item.label.trim(),
          ...(item.points ? { points: Number(item.points) } : {}),
        })),
        publish: values.publish,
      })
      onCreated(assignment)
    })
  }

  return (
    <Dialog
      open
      side
      onClose={onClose}
      title="Nouveau devoir"
      description={cohort.shortName}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Annuler
          </Button>
          <Button type="submit" form="assignment-form" icon={FilePlus2} iconPosition="left" loading={saving} disabled={saving}>
            {values.publish ? 'Créer et publier' : 'Enregistrer le brouillon'}
          </Button>
        </>
      }
    >
      <form id="assignment-form" noValidate onSubmit={submit} className="flex flex-col gap-5">
        <TextField label="Titre" required maxLength={200} value={values.title} onChange={set('title')} error={errors.title} />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <SelectField
            label="Type"
            required
            value={values.kind}
            onChange={(event) => {
              const kind = event.target.value
              // Un quiz se passe en ligne par défaut ; le mode de rendu reste modifiable.
              setValues((current) => ({
                ...current,
                kind,
                submissionMode: kind === 'quiz' ? 'quiz' : current.submissionMode === 'quiz' ? 'link_or_file' : current.submissionMode,
              }))
            }}
            options={kindOptions(ASSIGNMENT_KINDS)}
          />
          <SelectField
            label="Module"
            value={values.moduleId}
            onChange={set('moduleId')}
            placeholder="Aucun module en particulier"
            options={moduleOptions(modules)}
          />
        </div>
        <TextAreaField label="Consignes" rows={4} value={values.instructions} onChange={set('instructions')} />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1.4fr_1fr_1fr]">
          <TextField
            label="Échéance"
            type="date"
            required
            min={isoDay(TODAY)}
            value={values.day}
            onChange={set('day')}
            error={errors.day}
          />
          <TextField label="Heure" type="time" required value={values.time} onChange={set('time')} />
          <TextField
            label="Note sur"
            type="number"
            min={1}
            step="0.5"
            required
            value={values.maxScore}
            onChange={set('maxScore')}
            error={errors.maxScore}
          />
        </div>
        <SelectField
          label="Mode de rendu"
          required
          value={values.submissionMode}
          onChange={set('submissionMode')}
          options={SUBMISSION_MODES}
        />

        {isQuiz ? (
          <QuizEditor questions={questions} errors={questionErrors} onChange={setQuestions} courseId={cohort.course?.id ?? null} />
        ) : (
          <fieldset className="flex flex-col gap-3">
            <legend className="mb-1 text-small font-semibold text-text">Grille d’évaluation</legend>
            <p className="text-caption text-muted">Facultative : critères et barème indicatif, repris à la correction.</p>
            {rubric.map((item, index) => (
              <div key={item.key} className="grid grid-cols-[1fr_6rem_auto] items-start gap-2">
                <TextField
                  label={`Critère ${index + 1}`}
                  value={item.label}
                  onChange={setCriterion(index, 'label')}
                  maxLength={200}
                  error={errors[`criterion-${index}`]}
                />
                <TextField label="Points" type="number" min={0} step="0.5" value={item.points} onChange={setCriterion(index, 'points')} />
                <button
                  type="button"
                  onClick={() => setRubric((current) => current.filter((_, position) => position !== index))}
                  className="mt-8 grid size-10 place-items-center rounded-md text-muted hover:bg-sunken hover:text-danger"
                  aria-label={`Retirer le critère ${index + 1}`}
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                </button>
              </div>
            ))}
            <Button
              variant="ghost"
              size="sm"
              icon={Plus}
              iconPosition="left"
              className="self-start"
              onClick={() => setRubric((current) => [...current, { key: crypto.randomUUID(), label: '', points: '' }])}
            >
              Ajouter un critère
            </Button>
          </fieldset>
        )}

        <div className="flex flex-col gap-3 border-t border-line pt-4">
          <CheckboxField label="Obligatoire (compte pour l’attestation)" checked={values.isMandatory} onChange={set('isMandatory')} />
          <CheckboxField label="Publier maintenant : les apprenants sont notifiés" checked={values.publish} onChange={set('publish')} />
        </div>
        <ActionError error={failure} />
      </form>
    </Dialog>
  )
}

/* ---------- Ressource ---------- */

export function ResourceDialog({ cohort, modules, onClose, onCreated }) {
  const [values, setValues] = useState({ title: '', kind: 'document', moduleId: '', description: '', url: '', publish: true })
  const [file, setFile] = useState(null)
  const [errors, setErrors] = useState({})
  const { saving, failure, run } = useSaving()
  const withFile = values.kind !== 'link'
  const set = (name) => (event) =>
    setValues((current) => ({ ...current, [name]: event.target.type === 'checkbox' ? event.target.checked : event.target.value }))

  const submit = (event) => {
    event.preventDefault()
    const next = {}
    if (values.title.trim().length < 3) next.title = 'Donnez un titre à la ressource.'
    const url = values.url.trim()
    if (url && !/^https?:\/\//.test(url)) next.url = 'Adresse complète attendue (https://…).'
    if (values.kind === 'link' && !url) next.url = 'Indiquez l’adresse du lien.'
    if (withFile && !file && !url) next.file = 'Joignez un fichier ou indiquez un lien.'
    if (file && url) next.url = 'Un fichier ou un lien, pas les deux.'
    setErrors(next)
    if (Object.keys(next).length) return
    run(async () => {
      onCreated(
        await createResource({
          cohortId: cohort.id,
          moduleId: values.moduleId,
          title: values.title.trim(),
          description: values.description.trim(),
          kind: values.kind,
          file,
          url,
          publish: values.publish,
        }),
      )
    })
  }

  return (
    <Dialog
      open
      side
      onClose={onClose}
      title="Ajouter une ressource"
      description={cohort.shortName}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Annuler
          </Button>
          <Button type="submit" form="resource-form" icon={Upload} iconPosition="left" loading={saving} disabled={saving}>
            {values.publish ? 'Ajouter et publier' : 'Ajouter sans publier'}
          </Button>
        </>
      }
    >
      <form id="resource-form" noValidate onSubmit={submit} className="flex flex-col gap-5">
        <TextField label="Titre" required maxLength={200} value={values.title} onChange={set('title')} error={errors.title} />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <SelectField label="Type" required value={values.kind} onChange={set('kind')} options={kindOptions(RESOURCE_KINDS)} />
          <SelectField
            label="Module"
            value={values.moduleId}
            onChange={set('moduleId')}
            placeholder="Hors module"
            options={moduleOptions(modules)}
          />
        </div>
        <TextAreaField label="Description" rows={3} value={values.description} onChange={set('description')} />
        {withFile && (
          <TextField
            label="Fichier"
            type="file"
            accept={ACCEPTED}
            onChange={(event) => setFile(event.target.files?.[0] ?? null)}
            error={errors.file}
            hint="PDF, images, documents Office ou OpenDocument, ZIP, TXT, CSV. Taille limitée par l’académie."
          />
        )}
        <TextField
          label={withFile ? 'Ou lien' : 'Lien'}
          type="url"
          required={!withFile}
          value={values.url}
          onChange={set('url')}
          error={errors.url}
          hint={withFile ? 'À la place d’un fichier : vidéo, dépôt, document en ligne.' : undefined}
        />
        <CheckboxField
          label="Publier maintenant : visible des apprenants dans « Ma formation »"
          checked={values.publish}
          onChange={set('publish')}
        />
        <ActionError error={failure} />
      </form>
    </Dialog>
  )
}

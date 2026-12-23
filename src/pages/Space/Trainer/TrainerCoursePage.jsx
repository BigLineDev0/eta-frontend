import { FilePen, Plus, Send, Trash2, Undo2 } from 'lucide-react'
import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { Dialog } from '@/components/app/Dialog'
import { useNotify } from '@/components/app/notifyContext'
import { Panel, PanelEmpty } from '@/components/app/Panel'
import { ProposalChanges } from '@/components/app/ProposalChanges'
import { PROPOSAL_FIELDS } from '@/components/app/proposalFields'
import { SpaceHeader } from '@/components/app/SpaceHeader'
import { StatusPill } from '@/components/app/StatusPill'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { TextAreaField, TextField } from '@/components/ui/form/Inputs'
import { env } from '@/config/env'
import { COURSE_STATUSES, labelOf, PROPOSAL_STATUSES } from '@/config/statusLabels'
import { formatDateShort } from '@/demo/time'
import { useAsync } from '@/hooks/useAsync'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { getCourse, listProposals, proposalAction, saveProposal } from '@/services/organizationService'
import PendingScreen from '../PendingScreen'
import { SpaceLoad } from '../SpaceLoad'

const LIST_KEYS = new Set(['objectives', 'skills', 'audience', 'prerequisites', 'outcomes'])
const toLines = (items) => (items ?? []).join('\n')
const fromLines = (text) =>
  text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)

/**
 * Contenu d'une formation enseignée par le formateur : fiche et programme officiels, en lecture, et ses
 * propositions de modification (décision du 17/12/2026 : le formateur propose, il ne publie pas).
 */
export default function TrainerCoursePage() {
  useDocumentMeta({ title: 'Contenu de la formation · Espace formateur' })
  if (!env.liveSpaces) return <PendingScreen space="trainer" title="Contenu de la formation" />
  return <LiveCourse />
}

function LiveCourse() {
  const { id } = useParams()
  const [version, setVersion] = useState(0)
  const query = useAsync(() => Promise.all([getCourse(id), listProposals({ course: id })]), `trainer:course:${id}:${version}`)
  return (
    <SpaceLoad query={query}>
      {([course, proposals]) =>
        course ? (
          <CourseView course={course} proposals={proposals} onChanged={() => setVersion((value) => value + 1)} />
        ) : (
          <>
            <SpaceHeader title="Formation introuvable" />
            <Panel>
              <PanelEmpty>Cette formation n’existe pas ou ne fait pas partie de vos sessions.</PanelEmpty>
            </Panel>
          </>
        )
      }
    </SpaceLoad>
  )
}

function CourseView({ course, proposals, onChanged }) {
  const notify = useNotify()
  const [editing, setEditing] = useState(null)
  const [withdrawing, setWithdrawing] = useState(null)
  const pending = proposals.find((item) => item.status === 'pending')
  const status = labelOf(COURSE_STATUSES, course.status)
  const archived = course.status === 'archived'

  return (
    <div className="flex flex-col gap-6">
      <SpaceHeader
        title={course.title}
        actions={
          !archived &&
          (pending ? (
            <Button icon={FilePen} iconPosition="left" variant="secondary" onClick={() => setEditing(pending)}>
              Modifier ma proposition
            </Button>
          ) : (
            <Button icon={FilePen} iconPosition="left" onClick={() => setEditing('new')}>
              Proposer une modification
            </Button>
          ))
        }
      />
      <div className="-mt-2 flex flex-wrap items-center gap-3 text-small text-muted">
        <StatusPill tone={status.tone}>{status.label}</StatusPill>
        <span>Code {course.code}</span>
        <span>
          {course.modules.length} module{course.modules.length > 1 ? 's' : ''}
        </span>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-6">
          <Panel title="Fiche de la formation" id="sheet">
            <dl className="flex flex-col gap-5">
              {PROPOSAL_FIELDS.map(([key, label]) => (
                <div key={key} className="flex flex-col gap-1.5">
                  <dt className="text-small font-semibold text-text">{label}</dt>
                  <dd className="text-small text-muted">
                    {LIST_KEYS.has(key) ? (
                      course[key]?.length ? (
                        <ul className="flex list-disc flex-col gap-1 pl-5">
                          {course[key].map((item) => (
                            <li key={item}>{item}</li>
                          ))}
                        </ul>
                      ) : (
                        'Non renseigné'
                      )
                    ) : (
                      <span className="whitespace-pre-line">{course[key] || 'Non renseigné'}</span>
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          </Panel>
          <Panel title="Programme" id="program">
            {course.modules.length === 0 ? (
              <PanelEmpty>Aucun module pour le moment.</PanelEmpty>
            ) : (
              <ol className="flex flex-col divide-y divide-line">
                {course.modules.map((module, index) => (
                  <li key={module.id} className="flex flex-col gap-1.5 py-4 first:pt-0 last:pb-0">
                    <p className="text-body font-semibold text-text">
                      {index + 1}. {module.title}
                      {module.durationLabel && <span className="ml-2 text-small font-normal text-muted">{module.durationLabel}</span>}
                    </p>
                    {module.summary && <p className="text-small text-muted">{module.summary}</p>}
                    {module.topics?.length > 0 && (
                      <ul className="flex list-disc flex-col gap-0.5 pl-5 text-small text-muted">
                        {module.topics.map((topic) => (
                          <li key={topic}>{topic}</li>
                        ))}
                      </ul>
                    )}
                  </li>
                ))}
              </ol>
            )}
          </Panel>
        </div>

        <Panel title="Mes propositions" id="proposals">
          {proposals.length === 0 ? (
            <PanelEmpty>Aucune proposition pour cette formation.</PanelEmpty>
          ) : (
            <ul className="flex flex-col divide-y divide-line">
              {proposals.map((proposal) => {
                const state = labelOf(PROPOSAL_STATUSES, proposal.status)
                return (
                  <li key={proposal.id} className="flex flex-col gap-2 py-4 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusPill tone={state.tone}>{state.label}</StatusPill>
                      <span className="text-caption text-muted">Envoyée le {formatDateShort(proposal.createdAt)}</span>
                    </div>
                    {proposal.message && <p className="text-small text-text">{proposal.message}</p>}
                    {proposal.reviewNote && (
                      <p className="rounded-md bg-surface p-3 text-small text-muted">
                        <span className="font-semibold text-text">Réponse de {proposal.reviewedBy} : </span>
                        {proposal.reviewNote}
                      </p>
                    )}
                    {proposal.status === 'pending' && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        <Button size="sm" variant="secondary" icon={FilePen} iconPosition="left" onClick={() => setEditing(proposal)}>
                          Modifier
                        </Button>
                        <Button size="sm" variant="ghost" icon={Undo2} iconPosition="left" onClick={() => setWithdrawing(proposal)}>
                          Retirer
                        </Button>
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </Panel>
      </div>

      {pending && (
        <Panel title="Proposition en attente de relecture" id="pending">
          <ProposalChanges proposal={pending} />
        </Panel>
      )}

      {editing && (
        <ProposalEditor
          course={course}
          proposal={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null)
            onChanged()
            notify('Proposition envoyée : le responsable pédagogique en est averti.')
          }}
        />
      )}
      {withdrawing && (
        <Dialog
          open
          onClose={() => setWithdrawing(null)}
          title="Retirer la proposition"
          description="Elle ne sera pas relue. Vous pourrez en envoyer une autre."
          footer={
            <>
              <Button variant="ghost" onClick={() => setWithdrawing(null)}>
                Annuler
              </Button>
              <Button
                icon={Undo2}
                iconPosition="left"
                onClick={async () => {
                  try {
                    await proposalAction(withdrawing.id, 'withdraw')
                    notify('Proposition retirée.')
                    onChanged()
                  } catch (error) {
                    notify(`Retrait impossible : ${error.message}`)
                  }
                  setWithdrawing(null)
                }}
              >
                Retirer
              </Button>
            </>
          }
        />
      )}
    </div>
  )
}

/** Valeurs de départ : la proposition en cours appliquée au contenu actuel. */
function initialValues(course, proposal) {
  const fields = proposal?.changes?.fields ?? {}
  const proposedModules = proposal?.changes?.modules ?? []
  const values = { message: proposal?.message ?? '' }
  for (const [key] of PROPOSAL_FIELDS) {
    const value = key in fields ? fields[key] : course[key]
    values[key] = LIST_KEYS.has(key) ? toLines(value) : (value ?? '')
  }
  const modules = course.modules.map((module) => {
    const proposed = proposedModules.find((item) => item.id === module.id) ?? module
    return {
      id: module.id,
      title: proposed.title,
      summary: proposed.summary ?? '',
      durationLabel: proposed.durationLabel ?? '',
      topics: toLines(proposed.topics),
    }
  })
  for (const added of proposedModules.filter((item) => !item.id)) {
    modules.push({
      id: null,
      title: added.title,
      summary: added.summary ?? '',
      durationLabel: added.durationLabel ?? '',
      topics: toLines(added.topics),
    })
  }
  return { ...values, modules }
}

/** Saisie d'une proposition : fiche et programme. Seules les différences sont envoyées (le serveur les recalcule). */
function ProposalEditor({ course, proposal, onClose, onSaved }) {
  const [values, setValues] = useState(() => initialValues(course, proposal))
  const [saving, setSaving] = useState(false)
  const [failure, setFailure] = useState(null)
  const set = (name) => (event) => setValues((current) => ({ ...current, [name]: event.target.value }))
  const setModule = (index, name) => (event) =>
    setValues((current) => ({
      ...current,
      modules: current.modules.map((module, position) => (position === index ? { ...module, [name]: event.target.value } : module)),
    }))

  const submit = async (event) => {
    event.preventDefault()
    setSaving(true)
    setFailure(null)
    const fields = Object.fromEntries(
      PROPOSAL_FIELDS.map(([key]) => [key, LIST_KEYS.has(key) ? fromLines(values[key]) : values[key].trim()]),
    )
    const modules = values.modules
      .filter((module) => module.id || module.title.trim())
      .map((module) => ({
        id: module.id,
        title: module.title.trim(),
        summary: module.summary.trim(),
        durationLabel: module.durationLabel.trim(),
        topics: fromLines(module.topics),
      }))
    try {
      await saveProposal(proposal?.id, { courseId: course.id, message: values.message.trim(), fields, modules })
      onSaved()
    } catch (error) {
      setFailure(error)
      setSaving(false)
    }
  }

  return (
    <Dialog
      open
      side
      onClose={onClose}
      title={proposal ? 'Modifier ma proposition' : 'Proposer une modification'}
      description="Modifiez ce qui doit changer. Rien n’est publié avant la relecture du responsable pédagogique."
      className="md:max-w-2xl"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Annuler
          </Button>
          <Button type="submit" form="proposal-form" icon={Send} iconPosition="left" loading={saving} disabled={saving}>
            Envoyer pour relecture
          </Button>
        </>
      }
    >
      <form id="proposal-form" noValidate onSubmit={submit} className="flex flex-col gap-6">
        <TextAreaField
          label="Message pour la relecture"
          hint="Facultatif : pourquoi ces changements (retours des apprenants, nouvelle version d’un outil…)."
          rows={3}
          maxLength={2000}
          value={values.message}
          onChange={set('message')}
        />
        <fieldset className="flex flex-col gap-5">
          <legend className="pb-3 text-h4 font-semibold text-blue-800">Fiche</legend>
          {PROPOSAL_FIELDS.map(([key, label]) => (
            <TextAreaField
              key={key}
              label={label}
              hint={LIST_KEYS.has(key) ? 'Un élément par ligne.' : undefined}
              rows={key === 'description' ? 6 : 4}
              value={values[key]}
              onChange={set(key)}
            />
          ))}
        </fieldset>
        <fieldset className="flex flex-col gap-4">
          <legend className="pb-3 text-h4 font-semibold text-blue-800">Programme</legend>
          {values.modules.map((module, index) => (
            <div key={module.id ?? `new-${index}`} className="flex flex-col gap-4 rounded-lg border border-line p-4">
              <div className="flex items-center justify-between gap-3">
                <p className="text-small font-semibold text-text">{module.id ? `Module ${index + 1}` : 'Nouveau module'}</p>
                {!module.id && (
                  <Button
                    size="sm"
                    variant="ghost"
                    icon={Trash2}
                    iconPosition="left"
                    onClick={() =>
                      setValues((current) => ({ ...current, modules: current.modules.filter((_, position) => position !== index) }))
                    }
                  >
                    Retirer
                  </Button>
                )}
              </div>
              <TextField label="Intitulé" required maxLength={160} value={module.title} onChange={setModule(index, 'title')} />
              <TextField label="Durée" maxLength={80} value={module.durationLabel} onChange={setModule(index, 'durationLabel')} />
              <TextAreaField label="Résumé" rows={2} value={module.summary} onChange={setModule(index, 'summary')} />
              <TextAreaField
                label="Leçons"
                hint="Une leçon par ligne."
                rows={4}
                value={module.topics}
                onChange={setModule(index, 'topics')}
              />
            </div>
          ))}
          <Button
            variant="secondary"
            icon={Plus}
            iconPosition="left"
            className="self-start"
            onClick={() =>
              setValues((current) => ({
                ...current,
                modules: [...current.modules, { id: null, title: '', summary: '', durationLabel: '', topics: '' }],
              }))
            }
          >
            Ajouter un module
          </Button>
        </fieldset>
        {failure && (
          <Alert tone="error" title="La proposition n’a pas été envoyée">
            {Object.values(failure.fieldErrors ?? {}).flat()[0] ?? failure.message}
          </Alert>
        )}
      </form>
    </Dialog>
  )
}

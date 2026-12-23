import {
  Archive,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  CalendarPlus,
  Check,
  CirclePause,
  Copy,
  ImagePlus,
  Pencil,
  Plus,
  Save,
  Send,
  Trash2,
  Upload,
  X,
} from 'lucide-react'
import { useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Dialog } from '@/components/app/Dialog'
import { useNotify } from '@/components/app/notifyContext'
import { Panel } from '@/components/app/Panel'
import { ProposalChanges } from '@/components/app/ProposalChanges'
import { ReadOnlyNote } from '@/components/app/ReadOnlyNote'
import { SpaceHeader } from '@/components/app/SpaceHeader'
import { StatusPill } from '@/components/app/StatusPill'
import { DynamicIcon, ICON_NAMES } from '@/components/common/icons'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { CheckboxField, SelectField, TextAreaField, TextField } from '@/components/ui/form/Inputs'
import { env } from '@/config/env'
import { SPACE_ROUTES } from '@/config/routes'
import {
  COURSE_CODE,
  COURSE_FORMATS,
  COURSE_LEVELS,
  COURSE_STATUSES,
  DELIVERY_MODES,
  labelOf,
  SESSION_STATUSES,
} from '@/config/statusLabels'
import { formatDateShort } from '@/demo/time'
import { useAsync } from '@/hooks/useAsync'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { useSubmit } from '@/hooks/useSubmit'
import {
  addModule,
  courseTransition,
  deleteDraftCourse,
  deleteModule,
  duplicateCourse,
  getCategories,
  getCourse,
  getCriteria,
  listCourseSessions,
  listProposals,
  proposalAction,
  reorderModules,
  updateCourse,
  updateCourseImage,
  updateCriteria,
  updateModule,
} from '@/services/organizationService'
import PendingScreen from '../PendingScreen'
import { SpaceLoad } from '../SpaceLoad'
import { ConfirmDialog, DialogFooter, SessionDialog } from './organizationDialogs'
import { ReasonDialog } from './TeamPaymentActions'
import { useStaffAccess } from './teamHooks'
import { QuestionBankPanel } from './QuestionBankPanel'
import { ActionError } from './teamLive'

/**
 * Fiche d'une formation (espace réel) : contenu public, programme, critères d'attestation et
 * sessions. Les transitions de publication et leurs conditions sont appliquées par le serveur.
 */
export default function TeamCoursePage() {
  useDocumentMeta({ title: 'Fiche formation · Espace équipe' })
  if (!env.liveSpaces) return <PendingScreen space="team" title="Formations" />
  return <LiveCourse />
}

const ICON_LABELS = {
  award: 'Distinction',
  book: 'Livre',
  chart: 'Graphique',
  code: 'Code',
  compass: 'Boussole',
  graduation: 'Toque',
  handHeart: 'Main et cœur',
  laptop: 'Ordinateur portable',
  layers: 'Couches',
  lightbulb: 'Ampoule',
  monitor: 'Écran',
  monitorSmartphone: 'Écran et mobile',
  pen: 'Plume',
  shield: 'Bouclier',
  smartphone: 'Mobile',
  target: 'Cible',
  users: 'Groupe',
}

const LIST_FIELDS = [
  ['objectives', 'Objectifs'],
  ['skills', 'Compétences visées'],
  ['audience', 'Public visé'],
  ['prerequisites', 'Prérequis'],
  ['outcomes', 'Débouchés'],
]

const toLines = (items) => (items ?? []).join('\n')
const fromLines = (text) =>
  text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)

function LiveCourse() {
  const { id } = useParams()
  const [version, setVersion] = useState(0)
  const query = useAsync(
    () => Promise.all([getCourse(id), getCategories(), getCriteria(id).catch(() => null), listCourseSessions(id)]),
    `course:${id}:${version}`,
  )
  const reload = () => setVersion((value) => value + 1)
  return (
    <div className="flex flex-col gap-6">
      <Link
        to={SPACE_ROUTES.team.courses}
        className="inline-flex items-center gap-1.5 self-start rounded-sm text-small font-semibold text-blue-600 hover:text-blue-800"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Formations
      </Link>
      <SpaceLoad query={query}>
        {([course, categories, criteria, sessions]) =>
          course ? (
            <CourseView course={course} categories={categories} criteria={criteria} sessions={sessions} onChanged={reload} />
          ) : (
            <Panel>
              <p className="text-small text-muted">Cette formation n’existe pas ou n’est plus accessible.</p>
            </Panel>
          )
        }
      </SpaceLoad>
    </div>
  )
}

function CourseView({ course, categories, criteria, sessions, onChanged }) {
  const { can } = useStaffAccess()
  const notify = useNotify()
  const navigate = useNavigate()
  const [action, setAction] = useState(null)
  const status = labelOf(COURSE_STATUSES, course.status)
  const archived = course.status === 'archived'
  const editable = can('catalog.edit') && !archived
  const done = (message) => {
    setAction(null)
    onChanged()
    notify(message)
  }

  return (
    <>
      <SpaceHeader
        title={course.title}
        meta={course.status === 'published' ? 'Publiée : visible sur le site' : `${status.label} : invisible sur le site`}
        actions={<CourseActions course={course} hasSessions={sessions.length > 0} can={can} onAction={setAction} />}
      />
      <div className="-mt-2 flex flex-wrap items-center gap-3 text-small text-muted">
        <StatusPill tone={status.tone}>{status.label}</StatusPill>
        <span>Code {course.code}</span>
        {course.publishedAt && <span>Publiée le {formatDateShort(course.publishedAt)}</span>}
        <span>
          {course.modules.length} module{course.modules.length > 1 ? 's' : ''} · {sessions.length} session
          {sessions.length > 1 ? 's' : ''}
        </span>
      </div>
      {archived && (
        <ReadOnlyNote>
          {sessions.length > 0
            ? 'Formation archivée : sa fiche, son programme et ses sessions restent consultables. Elle ne peut pas être supprimée, pour conserver l’historique des inscriptions.'
            : 'Formation archivée sans session : elle peut être supprimée définitivement si aucune demande ne la cite.'}
        </ReadOnlyNote>
      )}
      <ProposalsPanel course={course} canReview={can('catalog.publish')} onApplied={done} />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-6">
          <ImagePanel course={course} editable={editable} onSaved={done} />
          <CourseForm key={course.updatedAt?.getTime()} course={course} categories={categories} editable={editable} onSaved={done} />
          <ProgramPanel course={course} editable={editable} onChanged={done} />
        </div>
        <div className="flex flex-col gap-6">
          <SessionsPanel course={course} sessions={sessions} canCreate={can('session.edit') && !archived} onCreated={done} />
          {criteria && (
            <CriteriaPanel
              key={criteria.updatedAt}
              course={course}
              criteria={criteria}
              editable={can('certificate.validate') && !archived}
              onSaved={done}
            />
          )}
          {can('learning.view') && <QuestionBankPanel course={course} canEdit={can('learning.edit')} />}
        </div>
      </div>

      {action === 'submit' && (
        <ConfirmDialog
          title="Soumettre en relecture"
          description={course.title}
          intro="La formation reste invisible sur le site ; un responsable la relit puis la publie."
          confirmLabel="Soumettre"
          icon={Send}
          onClose={() => setAction(null)}
          onConfirm={async () => {
            await courseTransition(course.id, 'submit')
            done('Formation soumise en relecture.')
          }}
        />
      )}
      {action === 'publish' && (
        <ConfirmDialog
          title={course.status === 'suspended' ? 'Republier la formation' : 'Publier la formation'}
          description={course.title}
          intro="Elle paraîtra sur le site public. Il faut un résumé, un format et une durée ; le programme peut être ajouté ensuite."
          confirmLabel="Publier"
          icon={Upload}
          onClose={() => setAction(null)}
          onConfirm={async () => {
            await courseTransition(course.id, 'publish')
            done('Formation publiée : elle paraît sur le site.')
          }}
        />
      )}
      {action === 'suspend' && (
        <ReasonDialog
          title="Suspendre la formation"
          description={course.title}
          intro="Elle disparaît du site. Les sessions et inscriptions en cours ne sont pas modifiées."
          confirmLabel="Suspendre"
          icon={CirclePause}
          onClose={() => setAction(null)}
          onConfirm={async (reason) => {
            await courseTransition(course.id, 'suspend', reason)
            done('Formation suspendue : elle n’est plus visible sur le site.')
          }}
        />
      )}
      {action === 'archive' && (
        <ReasonDialog
          title="Archiver la formation"
          description={course.title}
          intro="Elle disparaît du site et ne peut plus être modifiée. Son historique reste consultable. Cette décision est définitive."
          confirmLabel="Archiver"
          icon={Archive}
          onClose={() => setAction(null)}
          onConfirm={async (reason) => {
            await courseTransition(course.id, 'archive', reason)
            done('Formation archivée.')
          }}
        />
      )}
      {action === 'duplicate' && (
        <DuplicateDialog
          course={course}
          onClose={() => setAction(null)}
          onDuplicated={(copy) => {
            setAction(null)
            notify(`Formation « ${copy.title} » créée en brouillon.`)
            navigate(SPACE_ROUTES.team.course(copy.id))
          }}
        />
      )}
      {action === 'delete' && (
        <ConfirmDialog
          title={archived ? 'Supprimer la formation archivée' : 'Supprimer le brouillon'}
          description={course.title}
          intro={
            archived
              ? 'Suppression définitive de la fiche et du programme. Refusée si la formation est liée à une demande, une proposition ou une ressource. L’opération est journalisée.'
              : 'Seul un brouillon sans session peut être supprimé ; l’opération est journalisée.'
          }
          confirmLabel="Supprimer"
          icon={Trash2}
          onClose={() => setAction(null)}
          onConfirm={async () => {
            await deleteDraftCourse(course.id)
            notify(archived ? 'Formation archivée supprimée.' : 'Brouillon supprimé.')
            navigate(SPACE_ROUTES.team.courses)
          }}
        />
      )}
    </>
  )
}

function CourseActions({ course, hasSessions, can, onAction }) {
  const edit = can('catalog.edit')
  const publish = can('catalog.publish')
  const { status } = course
  const buttons = [
    edit && status === 'draft' && ['submit', 'Soumettre en relecture', Send, 'secondary'],
    publish &&
      ['draft', 'in_review', 'suspended'].includes(status) && [
        'publish',
        status === 'suspended' ? 'Republier' : 'Publier',
        Upload,
        'primary',
      ],
    publish && status === 'published' && ['suspend', 'Suspendre', CirclePause, 'secondary'],
    publish && status !== 'archived' && ['archive', 'Archiver', Archive, 'ghost'],
    edit && ['duplicate', 'Dupliquer', Copy, 'ghost'],
    edit && !hasSessions && ['draft', 'archived'].includes(status) && ['delete', 'Supprimer', Trash2, 'ghost'],
  ].filter(Boolean)
  if (buttons.length === 0) return null
  return (
    <span className="flex flex-wrap gap-2">
      {buttons.map(([id, label, icon, variant]) => (
        <Button key={id} variant={variant} icon={icon} iconPosition="left" onClick={() => onAction(id)}>
          {label}
        </Button>
      ))}
    </span>
  )
}

function DuplicateDialog({ course, onClose, onDuplicated }) {
  const [values, setValues] = useState({ title: `${course.title} (copie)`, code: '' })
  const [errors, setErrors] = useState({})
  const { saving, failure, run } = useSubmit()
  const submit = (event) => {
    event.preventDefault()
    const code = values.code.trim().toUpperCase()
    const next = {}
    if (!values.title.trim()) next.title = 'Indiquez l’intitulé.'
    if (!COURSE_CODE.test(code)) next.code = 'Lettres, chiffres et tirets, différent des codes existants.'
    setErrors(next)
    if (Object.keys(next).length) return
    run(async () => onDuplicated(await duplicateCourse(course.id, { title: values.title.trim(), code })))
  }
  return (
    <Dialog
      open
      onClose={onClose}
      title="Dupliquer la formation"
      description={course.title}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Annuler
          </Button>
          <Button type="submit" form="duplicate-form" icon={Copy} iconPosition="left" loading={saving} disabled={saving}>
            Créer la copie
          </Button>
        </>
      }
    >
      <form id="duplicate-form" noValidate onSubmit={submit} className="flex flex-col gap-5">
        <p className="text-small text-muted">
          La fiche, le programme et les critères d’attestation sont copiés dans un brouillon. Les sessions et les inscrits ne le sont pas.
        </p>
        <TextField
          label="Intitulé"
          required
          value={values.title}
          onChange={(event) => setValues((current) => ({ ...current, title: event.target.value }))}
          error={errors.title}
        />
        <TextField
          label="Code"
          required
          maxLength={6}
          value={values.code}
          onChange={(event) => setValues((current) => ({ ...current, code: event.target.value }))}
          error={errors.code}
          hint="Utilisé dans les numéros d’attestation."
        />
        <ActionError error={failure} />
      </form>
    </Dialog>
  )
}

/* ---------- Visuel ---------- */

function ImagePanel({ course, editable, onSaved }) {
  const inputRef = useRef(null)
  const { saving, failure, run } = useSubmit()
  const save = (file) =>
    run(async () => {
      await updateCourseImage(course.id, file)
      onSaved(file ? 'Visuel enregistré.' : 'Visuel retiré.')
    })
  if (!editable && !course.image) return null
  return (
    <Panel id="course-image" title="Visuel">
      <div className="flex flex-wrap items-center gap-5">
        {course.image ? (
          <img src={course.image} alt={course.imageAlt} className="aspect-[16/10] w-56 rounded-lg border border-line object-cover" />
        ) : (
          <p className="grid aspect-[16/10] w-56 place-items-center rounded-lg border border-dashed border-line-strong bg-surface px-4 text-center text-caption text-muted">
            Aucun visuel
          </p>
        )}
        {editable && (
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="secondary"
                icon={ImagePlus}
                iconPosition="left"
                loading={saving}
                disabled={saving}
                onClick={() => inputRef.current?.click()}
              >
                {course.image ? 'Changer le visuel' : 'Ajouter un visuel'}
              </Button>
              {course.image && (
                <Button size="sm" variant="ghost" icon={Trash2} iconPosition="left" disabled={saving} onClick={() => save(null)}>
                  Retirer
                </Button>
              )}
            </div>
            <p className="text-caption text-muted">JPEG, PNG ou WebP, au format paysage.</p>
            <input
              ref={inputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              aria-label="Visuel de la formation"
              className="hidden"
              onChange={(event) => {
                const [file] = event.target.files
                event.target.value = ''
                if (file) save(file)
              }}
            />
          </div>
        )}
      </div>
      <ActionError error={failure} />
    </Panel>
  )
}

/* ---------- Fiche publique ---------- */

function CourseForm({ course, categories, editable, onSaved }) {
  const [values, setValues] = useState(() => ({
    title: course.title,
    code: course.code,
    slug: course.slug,
    category: course.category,
    format: course.format ?? '',
    level: course.level ?? '',
    durationLabel: course.durationLabel,
    hours: course.hours ? String(course.hours) : '',
    icon: course.icon,
    modes: course.deliveryModes,
    summary: course.summary,
    description: course.description,
    ...Object.fromEntries(LIST_FIELDS.map(([name]) => [name, toLines(course[name])])),
    imageAlt: course.imageAlt,
    featured: course.featured,
    order: String(course.order ?? 0),
    referenceRegistrationFee: course.referenceRegistrationFee === null ? '' : String(course.referenceRegistrationFee),
    referenceMonthlyFee: course.referenceMonthlyFee === null ? '' : String(course.referenceMonthlyFee),
  }))
  const [errors, setErrors] = useState({})
  const { saving, failure, run } = useSubmit()
  const set = (name) => (event) => setValues((current) => ({ ...current, [name]: event.target.value }))
  const toggleMode = (mode) =>
    setValues((current) => ({
      ...current,
      modes: current.modes.includes(mode) ? current.modes.filter((item) => item !== mode) : [...current.modes, mode],
    }))

  const submit = (event) => {
    event.preventDefault()
    const next = {}
    if (!values.title.trim()) next.title = 'Indiquez l’intitulé.'
    if (!COURSE_CODE.test(values.code.trim().toUpperCase())) next.code = 'Lettres, chiffres et tirets, par exemple ETA-WEB-I01.'
    if (values.hours && !(Number(values.hours) >= 1 && Number(values.hours) <= 2000)) next.hours = 'Entre 1 et 2000 heures.'
    if (!values.slug.trim()) next.slug = 'Indiquez l’adresse publique.'
    if (values.modes.length === 0) next.modes = 'Cochez au moins une modalité.'
    if ((values.referenceRegistrationFee === '') !== (values.referenceMonthlyFee === '')) {
      next[values.referenceMonthlyFee === '' ? 'referenceMonthlyFee' : 'referenceRegistrationFee'] = 'Renseignez les deux tarifs, ou aucun.'
    }
    setErrors(next)
    if (Object.keys(next).length) return
    run(async () => {
      await updateCourse(course.id, {
        title: values.title.trim(),
        code: values.code.trim().toUpperCase(),
        slug: values.slug.trim(),
        category: values.category,
        format: values.format,
        level: values.level,
        durationLabel: values.durationLabel.trim(),
        hours: values.hours ? Number(values.hours) : null,
        icon: values.icon,
        deliveryModes: values.modes,
        summary: values.summary.trim(),
        description: values.description.trim(),
        ...Object.fromEntries(LIST_FIELDS.map(([name]) => [name, fromLines(values[name])])),
        imageAlt: values.imageAlt.trim(),
        featured: values.featured,
        order: Number(values.order) || 0,
        referenceRegistrationFee: values.referenceRegistrationFee,
        referenceMonthlyFee: values.referenceMonthlyFee,
      })
      onSaved('Fiche enregistrée.')
    })
  }

  return (
    <Panel id="course-sheet" title="Fiche publique">
      <form id="course-form" noValidate onSubmit={submit} className="flex flex-col gap-5">
        <fieldset disabled={!editable} className="flex flex-col gap-5">
          <TextField label="Intitulé" required value={values.title} onChange={set('title')} error={errors.title} />
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
            <TextField label="Code" required value={values.code} onChange={set('code')} error={errors.code} maxLength={16} />
            <TextField
              label="Adresse publique"
              required
              value={values.slug}
              onChange={set('slug')}
              error={errors.slug}
              hint={course.status === 'published' ? 'La changer casse les liens déjà partagés.' : undefined}
            />
          </div>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <SelectField
              label="Filière"
              required
              value={values.category}
              onChange={set('category')}
              options={categories}
              placeholder={null}
            />
            <div className="flex items-end gap-3">
              <SelectField
                label="Pictogramme"
                value={values.icon}
                onChange={set('icon')}
                options={ICON_NAMES.map((name) => ({ value: name, label: ICON_LABELS[name] ?? name }))}
                placeholder="Par défaut"
                className="flex-1"
              />
              <span className="mb-2.5 grid size-10 shrink-0 place-items-center rounded-md bg-blue-100 text-blue-800">
                <DynamicIcon name={values.icon} className="size-5" />
              </span>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <SelectField
              label="Format"
              value={values.format}
              onChange={set('format')}
              options={Object.entries(COURSE_FORMATS).map(([value, label]) => ({ value, label }))}
              placeholder="À choisir"
              hint="Requis pour publier."
            />
            <SelectField
              label="Niveau d’entrée"
              value={values.level}
              onChange={set('level')}
              options={Object.entries(COURSE_LEVELS).map(([value, label]) => ({ value, label }))}
              placeholder="Non précisé"
            />
          </div>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <TextField
              label="Durée"
              value={values.durationLabel}
              onChange={set('durationLabel')}
              hint="Requise pour publier, par exemple « 3 mois »."
            />
            <TextField
              label="Volume horaire indicatif"
              type="number"
              inputMode="numeric"
              min={1}
              max={2000}
              value={values.hours}
              onChange={set('hours')}
              error={errors.hours}
              hint="En heures, par exemple 108."
            />
          </div>
          <fieldset className="flex flex-col gap-1">
            <legend className="mb-1 text-small font-semibold text-text">Modalités proposées</legend>
            <div className="flex flex-wrap gap-x-6">
              {Object.entries(DELIVERY_MODES).map(([mode, label]) => (
                <CheckboxField key={mode} label={label} checked={values.modes.includes(mode)} onChange={() => toggleMode(mode)} />
              ))}
            </div>
            {errors.modes && <p className="text-caption text-danger">{errors.modes}</p>}
          </fieldset>
          <TextAreaField label="Résumé" rows={3} value={values.summary} onChange={set('summary')} hint="Requis pour publier." />
          <TextAreaField
            label="Description"
            rows={6}
            value={values.description}
            onChange={set('description')}
            hint="Facultative : sans description, la page n’affiche que le résumé."
          />
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            {LIST_FIELDS.map(([name, label]) => (
              <TextAreaField key={name} label={label} rows={4} value={values[name]} onChange={set(name)} hint="Un élément par ligne." />
            ))}
          </div>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <TextField
              label="Frais d’inscription de référence (FCFA)"
              type="number"
              min="0"
              value={values.referenceRegistrationFee}
              onChange={set('referenceRegistrationFee')}
              error={errors.referenceRegistrationFee}
              hint="Deux tarifs vides : « sur demande ». Chaque session fixe ses conditions."
            />
            <TextField
              label="Mensualité de référence (FCFA)"
              type="number"
              min="0"
              value={values.referenceMonthlyFee}
              onChange={set('referenceMonthlyFee')}
              error={errors.referenceMonthlyFee}
              hint="Toute modification est journalisée."
            />
          </div>
          <TextField
            label="Texte alternatif du visuel"
            value={values.imageAlt}
            onChange={set('imageAlt')}
            hint="Décrit l’image de la formation pour les lecteurs d’écran."
          />
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <TextField label="Ordre d’affichage" type="number" min="0" value={values.order} onChange={set('order')} />
            <CheckboxField
              label="Mise en avant sur l’accueil"
              checked={values.featured}
              onChange={(event) => setValues((current) => ({ ...current, featured: event.target.checked }))}
              className="sm:self-end"
            />
          </div>
        </fieldset>
        <ActionError error={failure} />
        {editable && (
          <Button type="submit" icon={Save} iconPosition="left" loading={saving} disabled={saving} className="self-start">
            Enregistrer la fiche
          </Button>
        )}
      </form>
    </Panel>
  )
}

/* ---------- Programme ---------- */

/** Action d'une ligne du programme : bouton carré 36 px, nom accessible obligatoire. */
function IconAction({ icon: Icon, label, onClick, disabled = false }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className="grid size-9 place-items-center rounded-md text-blue-600 transition-colors hover:bg-blue-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:pointer-events-none disabled:opacity-40"
    >
      <Icon className="size-4" aria-hidden="true" />
    </button>
  )
}

function ProgramPanel({ course, editable, onChanged }) {
  const [editing, setEditing] = useState(null)
  const [removing, setRemoving] = useState(null)
  const { saving, failure, run } = useSubmit()
  const modules = course.modules

  const move = (index, delta) => {
    const ids = modules.map((module) => module.id)
    ;[ids[index], ids[index + delta]] = [ids[index + delta], ids[index]]
    run(async () => {
      await reorderModules(course.id, ids)
      onChanged('Ordre du programme enregistré.')
    })
  }

  return (
    <Panel
      id="course-program"
      title="Programme"

      headerExtra={
        editable && (
          <Button size="sm" variant="secondary" icon={Plus} iconPosition="left" onClick={() => setEditing({})}>
            Ajouter un module
          </Button>
        )
      }
    >
      {modules.length === 0 ? (
        <p className="text-small text-muted">
          Aucun module pour l’instant. Sans programme, la page publique indique « Programme détaillé communiqué sur demande ».
        </p>
      ) : (
        <ol className="flex flex-col divide-y divide-line">
          {modules.map((module, index) => (
            <li key={module.id} className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex min-w-0 gap-3">
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-blue-100 text-caption font-semibold text-blue-800 tabular">
                  {index + 1}
                </span>
                <div className="flex min-w-0 flex-col gap-0.5">
                  <p className="font-semibold text-text">{module.title}</p>
                  {module.summary && <p className="text-small text-muted">{module.summary}</p>}
                  {(module.durationLabel || module.topics.length > 0) && (
                    <p className="text-caption text-muted">
                      {[
                        module.durationLabel,
                        module.topics.length && `${module.topics.length} notion${module.topics.length > 1 ? 's' : ''}`,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  )}
                </div>
              </div>
              {editable && (
                <span className="flex shrink-0 gap-1 self-end sm:self-start">
                  <IconAction
                    icon={ArrowUp}
                    label={`Monter « ${module.title} »`}
                    disabled={saving || index === 0}
                    onClick={() => move(index, -1)}
                  />
                  <IconAction
                    icon={ArrowDown}
                    label={`Descendre « ${module.title} »`}
                    disabled={saving || index === modules.length - 1}
                    onClick={() => move(index, 1)}
                  />
                  <IconAction icon={Pencil} label={`Modifier « ${module.title} »`} onClick={() => setEditing(module)} />
                  <IconAction icon={Trash2} label={`Supprimer « ${module.title} »`} onClick={() => setRemoving(module)} />
                </span>
              )}
            </li>
          ))}
        </ol>
      )}
      <ActionError error={failure} />
      {editing && (
        <ModuleDialog
          course={course}
          module={editing.id ? editing : null}
          onClose={() => setEditing(null)}
          onSaved={(message) => {
            setEditing(null)
            onChanged(message)
          }}
        />
      )}
      {removing && (
        <ConfirmDialog
          title="Supprimer le module"
          description={removing.title}
          intro="Impossible si une session a déjà commencé ce module."
          confirmLabel="Supprimer"
          icon={Trash2}
          onClose={() => setRemoving(null)}
          onConfirm={async () => {
            await deleteModule(course.id, removing.id)
            setRemoving(null)
            onChanged('Module supprimé.')
          }}
        />
      )}
    </Panel>
  )
}

function ModuleDialog({ course, module, onClose, onSaved }) {
  const [values, setValues] = useState({
    title: module?.title ?? '',
    summary: module?.summary ?? '',
    durationLabel: module?.durationLabel ?? '',
    topics: toLines(module?.topics),
  })
  const [error, setError] = useState(null)
  const { saving, failure, run } = useSubmit()
  const set = (name) => (event) => setValues((current) => ({ ...current, [name]: event.target.value }))
  const submit = (event) => {
    event.preventDefault()
    if (!values.title.trim()) {
      setError('Indiquez le titre du module.')
      return
    }
    setError(null)
    const payload = {
      title: values.title.trim(),
      summary: values.summary.trim(),
      durationLabel: values.durationLabel.trim(),
      topics: fromLines(values.topics),
    }
    run(async () => {
      if (module) await updateModule(course.id, module.id, payload)
      else await addModule(course.id, payload)
      onSaved(module ? 'Module modifié.' : 'Module ajouté au programme.')
    })
  }
  return (
    <Dialog
      open
      side
      onClose={onClose}
      title={module ? 'Modifier le module' : 'Ajouter un module'}
      description={course.title}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Annuler
          </Button>
          <Button type="submit" form="module-form" icon={Save} iconPosition="left" loading={saving} disabled={saving}>
            Enregistrer
          </Button>
        </>
      }
    >
      <form id="module-form" noValidate onSubmit={submit} className="flex flex-col gap-5">
        <TextField label="Titre" required value={values.title} onChange={set('title')} error={error} />
        <TextAreaField label="Résumé" rows={3} value={values.summary} onChange={set('summary')} />
        <TextField label="Durée" value={values.durationLabel} onChange={set('durationLabel')} hint="Par exemple « 3 semaines »." />
        <TextAreaField label="Notions abordées" rows={5} value={values.topics} onChange={set('topics')} hint="Une notion par ligne." />
        {!module && <p className="text-caption text-muted">Le module s’ajoute en fin de programme.</p>}
        <ActionError error={failure} />
      </form>
    </Dialog>
  )
}

/* ---------- Sessions de la formation ---------- */

function SessionsPanel({ course, sessions, canCreate, onCreated }) {
  const [creating, setCreating] = useState(false)
  return (
    <Panel
      id="course-sessions"
      title="Sessions"

      headerExtra={
        canCreate && (
          <Button size="sm" variant="secondary" icon={CalendarPlus} iconPosition="left" onClick={() => setCreating(true)}>
            Programmer
          </Button>
        )
      }
    >
      {sessions.length === 0 ? (
        <p className="text-small text-muted">Aucune session programmée.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-line">
          {sessions.map((session) => {
            const state = labelOf(SESSION_STATUSES, session.status)
            return (
              <li key={session.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0 text-small">
                <span className="flex flex-col">
                  <span className="font-semibold text-text">{session.label}</span>
                  <span className="text-caption text-muted tabular">
                    {formatDateShort(session.start)} → {formatDateShort(session.end)} · {DELIVERY_MODES[session.mode]}
                    {session.status === 'published' &&
                      (session.registrationOpen ? ' · préinscriptions ouvertes' : ' · préinscriptions fermées')}
                  </span>
                </span>
                <StatusPill tone={state.tone}>{state.label}</StatusPill>
              </li>
            )
          })}
        </ul>
      )}
      <Link
        to={SPACE_ROUTES.team.sessions}
        className="mt-4 self-start rounded-sm text-small font-semibold text-blue-600 hover:text-blue-800"
      >
        Gérer les sessions
      </Link>
      {creating && (
        <SessionDialog
          course={course}
          onClose={() => setCreating(false)}
          onSaved={(session) => {
            setCreating(false)
            onCreated(`Session « ${session.label} » créée en brouillon.`)
          }}
        />
      )}
    </Panel>
  )
}

/* ---------- Critères d'attestation ---------- */

const rateText = (rate) => (rate === null ? '' : String(Math.round(rate * 100)))

function CriteriaPanel({ course, criteria, editable, onSaved }) {
  const [values, setValues] = useState({
    rate: rateText(criteria.minAttendanceRate),
    average: criteria.minAverage === null ? '' : String(criteria.minAverage),
    assignments: criteria.requireMandatoryAssignments,
    program: criteria.requireProgramCompletion,
    label: criteria.documentLabel,
  })
  const [errors, setErrors] = useState({})
  const { saving, failure, run } = useSubmit()
  const set = (name) => (event) => setValues((current) => ({ ...current, [name]: event.target.value }))
  const check = (name) => (event) => setValues((current) => ({ ...current, [name]: event.target.checked }))

  const submit = (event) => {
    event.preventDefault()
    const next = {}
    const rate = values.rate === '' ? null : Number(values.rate)
    const average = values.average === '' ? null : Number(values.average)
    if (rate !== null && !(rate >= 0 && rate <= 100)) next.rate = 'Entre 0 et 100 %.'
    if (average !== null && !(average >= 0 && average <= 20)) next.average = 'Entre 0 et 20.'
    if (!values.label.trim()) next.label = 'Indiquez l’intitulé du document.'
    setErrors(next)
    if (Object.keys(next).length) return
    run(async () => {
      await updateCriteria(course.id, {
        minAttendanceRate: rate === null ? null : (rate / 100).toFixed(2),
        minAverage: average === null ? null : average.toFixed(2),
        requireMandatoryAssignments: values.assignments,
        requireProgramCompletion: values.program,
        documentLabel: values.label.trim(),
      })
      onSaved('Critères d’attestation enregistrés.')
    })
  }

  return (
    <Panel id="course-criteria" title="Critères d’attestation">
      <form id="criteria-form" noValidate onSubmit={submit} className="flex flex-col gap-5">
        <fieldset disabled={!editable} className="flex flex-col gap-5">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            <TextField
              label="Assiduité minimale (%)"
              type="number"
              min="0"
              max="100"
              value={values.rate}
              onChange={set('rate')}
              error={errors.rate}
              hint="Vide : pas de seuil."
            />
            <TextField
              label="Moyenne minimale (/20)"
              type="number"
              min="0"
              max="20"
              step="0.5"
              value={values.average}
              onChange={set('average')}
              error={errors.average}
              hint="Vide : pas de seuil."
            />
          </div>
          <CheckboxField label="Devoirs obligatoires rendus" checked={values.assignments} onChange={check('assignments')} />
          <CheckboxField label="Programme terminé" checked={values.program} onChange={check('program')} />
          <TextField
            label="Intitulé de l’attestation de réussite"
            required
            value={values.label}
            onChange={set('label')}
            error={errors.label}
            hint="L’attestation de participation ne retient que l’assiduité et le programme. Ni « diplôme » ni « certification »."
          />
        </fieldset>
        <ActionError error={failure} />
        {editable ? (
          <Button
            type="submit"
            variant="secondary"
            icon={Save}
            iconPosition="left"
            loading={saving}
            disabled={saving}
            className="self-start"
          >
            Enregistrer les critères
          </Button>
        ) : (
          <Alert tone="info">Consultation seule.</Alert>
        )}
      </form>
    </Panel>
  )
}

/* ---------- Propositions des formateurs ---------- */

/** Propositions à relire : comparaison, puis acceptation (appliquée aussitôt) ou refus motivé. */
function ProposalsPanel({ course, canReview, onApplied }) {
  const notify = useNotify()
  const [version, setVersion] = useState(0)
  const [deciding, setDeciding] = useState(null)
  const query = useAsync(() => listProposals({ course: course.id, status: 'pending' }), `course:${course.id}:proposals:${version}`)
  if (!query.isSuccess || query.data.length === 0) return null
  return (
    <Panel
      title={`Propositions des formateurs (${query.data.length})`}

      id="proposals"
    >
      <ul className="flex flex-col divide-y divide-line">
        {query.data.map((proposal) => (
          <li key={proposal.id} className="flex flex-col gap-4 py-5 first:pt-0 last:pb-0">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-small text-muted">
                <span className="font-semibold text-text">{proposal.author}</span> · envoyée le {formatDateShort(proposal.createdAt)}
              </p>
              {canReview && (
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" icon={Check} iconPosition="left" onClick={() => setDeciding({ proposal, action: 'accept' })}>
                    Accepter
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={X}
                    iconPosition="left"
                    onClick={() => setDeciding({ proposal, action: 'reject' })}
                  >
                    Refuser
                  </Button>
                </div>
              )}
            </div>
            {proposal.message && <p className="rounded-md bg-surface p-3 text-small text-text">{proposal.message}</p>}
            <ProposalChanges proposal={proposal} />
          </li>
        ))}
      </ul>
      {deciding && (
        <ProposalDecisionDialog
          {...deciding}
          onClose={() => setDeciding(null)}
          onDone={(action) => {
            setDeciding(null)
            setVersion((value) => value + 1)
            if (action === 'accept') onApplied('Proposition acceptée : la fiche et le programme sont à jour. Le formateur est averti.')
            else notify('Proposition refusée : le formateur reçoit votre réponse.')
          }}
        />
      )}
    </Panel>
  )
}

function ProposalDecisionDialog({ proposal, action, onClose, onDone }) {
  const accept = action === 'accept'
  const [note, setNote] = useState('')
  const [error, setError] = useState(null)
  const { saving, failure, run } = useSubmit()
  const submit = (event) => {
    event.preventDefault()
    if (!accept && note.trim().length < 3) {
      setError('Expliquez au formateur pourquoi la proposition est refusée.')
      return
    }
    setError(null)
    run(async () => {
      await proposalAction(proposal.id, action, note.trim())
      onDone(action)
    })
  }
  return (
    <Dialog
      open
      onClose={onClose}
      title={accept ? 'Accepter la proposition' : 'Refuser la proposition'}
      description={
        accept
          ? `Les modifications de ${proposal.author} s’appliquent aussitôt${proposal.course ? ` à « ${proposal.course.title} »` : ''}. L’opération est inscrite au journal.`
          : `${proposal.author} recevra votre réponse.`
      }
      footer={
        <DialogFooter
          form="proposal-decision"
          saving={saving}
          label={accept ? 'Accepter et appliquer' : 'Refuser'}
          icon={accept ? Check : X}
          onClose={onClose}
        />
      }
    >
      <form id="proposal-decision" noValidate onSubmit={submit} className="flex flex-col gap-5">
        <TextAreaField
          label={accept ? 'Message au formateur' : 'Motif du refus'}
          required={!accept}
          rows={4}
          maxLength={2000}
          value={note}
          onChange={(event) => setNote(event.target.value)}
          error={error}
        />
        <ActionError error={failure} />
      </form>
    </Dialog>
  )
}

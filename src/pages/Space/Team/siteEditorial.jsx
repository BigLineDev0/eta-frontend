import { Eye, EyeOff, Megaphone, Pencil, Plus, Trash2, Upload } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { DataList } from '@/components/app/DataList'
import { Dialog } from '@/components/app/Dialog'
import { FilterTabs } from '@/components/app/FilterTabs'
import { useNotify } from '@/components/app/notifyContext'
import { Pagination } from '@/components/app/Pagination'
import { Panel } from '@/components/app/Panel'
import { StatusPill } from '@/components/app/StatusPill'
import { Button } from '@/components/ui/Button'
import { CheckboxField, SelectField, TextAreaField, TextField } from '@/components/ui/form/Inputs'
import { formatDateShort } from '@/demo/time'
import { useAsync } from '@/hooks/useAsync'
import { useSubmit } from '@/hooks/useSubmit'
import { contentAction, deleteContent, listContent, saveContent } from '@/services/contentAdminService'
import { listCourses } from '@/services/organizationService'
import { DEFAULT_SITE_CONTENT } from '@/services/siteContentService'
import { ConfirmDialog, DialogFooter } from './organizationDialogs'
import { ActionError, ListLoad } from './teamLive'

const PAGE_SIZE = 25
const STATUS_FILTERS = [
  { id: '', label: 'Tous' },
  { id: 'published', label: 'Publiés' },
  { id: 'draft', label: 'Brouillons' },
]
const FAQ_CATEGORIES = DEFAULT_SITE_CONTENT.faqCategories.map(({ id, label }) => ({ value: id, label }))

/** Date et heure ISO → valeur d'un champ `datetime-local` (heure locale). */
function toLocalInput(value) {
  if (!value) return ''
  const date = new Date(value)
  const pad = (number) => String(number).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

const fieldError = (failure, name) => failure?.fieldErrors?.[name]

/**
 * Configuration d'un type de contenu : libellés, colonne principale et formulaire.
 * `noun` au singulier sert aux titres, `plural` à la pagination.
 */
const EDITORIAL_KINDS = {
  slides: {
    title: 'Diaporama de l’accueil',
    description:
      'Diapositives du haut de l’accueil, dans l’ordre choisi. Sans diapositive publiée, le site affiche celles par défaut. Une diapositive « Candidatures » affiche seule son bouton et l’état des sessions ouvertes.',
    noun: 'une diapositive',
    plural: 'diapositives',
    primary: (item) => item.title,
    meta: (item) =>
      [`n° ${item.position}`, SLIDE_KINDS.find((kind) => kind.value === item.kind)?.label, !item.image && 'photo par défaut']
        .filter(Boolean)
        .join(' · '),
    Editor: SlideEditor,
  },
  faq: {
    title: 'Questions fréquentes',
    description: 'Rubrique, ordre d’affichage, et présence sur l’accueil ou la page Admissions.',
    noun: 'une question',
    plural: 'questions',
    primary: (item) => item.question,
    meta: (item) =>
      [
        FAQ_CATEGORIES.find((category) => category.value === item.category)?.label,
        item.onHome && 'accueil',
        item.onAdmissions && 'admissions',
      ]
        .filter(Boolean)
        .join(' · '),
    Editor: FaqEditor,
  },
  news: {
    title: 'Actualités et événements',
    description: 'Publiées sur la page « Actualités et événements » ; le lien apparaît dans le pied de page dès la première publication.',
    noun: 'une publication',
    plural: 'publications',
    primary: (item) => item.title,
    meta: (item) =>
      item.kind === 'event' ? `Événement · ${item.eventStart ? formatDateShort(new Date(item.eventStart)) : 'date à fixer'}` : 'Actualité',
    Editor: NewsEditor,
  },
  testimonials: {
    title: 'Témoignages',
    description: 'Publiés sur l’accueil avec l’accord de la personne : la date de cet accord est obligatoire pour publier.',
    noun: 'un témoignage',
    plural: 'témoignages',
    primary: (item) => item.name,
    meta: (item) =>
      [item.courseTitle, item.consentDate ? `accord du ${formatDateShort(new Date(item.consentDate))}` : 'accord à recueillir']
        .filter(Boolean)
        .join(' · '),
    Editor: TestimonialEditor,
  },
}

/** Liste d'un type de contenu : filtre par statut, pagination serveur, actions de publication. */
export function EditorialTab({ kind }) {
  const config = EDITORIAL_KINDS[kind]
  const notify = useNotify()
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [version, setVersion] = useState(0)
  const [editing, setEditing] = useState(null)
  const [confirm, setConfirm] = useState(null)
  const [busyId, setBusyId] = useState(null)
  const query = useAsync(() => listContent(kind, { status, page, pageSize: PAGE_SIZE }), `content:${kind}:${status}:${page}:${version}`)
  const reload = () => setVersion((value) => value + 1)

  const toggle = async (item) => {
    setBusyId(item.id)
    try {
      await contentAction(kind, item.id, item.status === 'published' ? 'unpublish' : 'publish')
      notify(item.status === 'published' ? 'Retiré du site : le contenu redevient un brouillon.' : 'Publié sur le site.')
      reload()
    } catch (error) {
      notify(`Action impossible : ${Object.values(error.fieldErrors ?? {})[0] ?? error.message}`)
    } finally {
      setBusyId(null)
    }
  }

  const columns = [
    {
      key: 'title',
      header: config.title,
      render: (item) => (
        <span className="flex min-w-0 flex-col">
          <span className="font-semibold text-text">{config.primary(item)}</span>
          <span className="text-caption text-muted">{config.meta(item)}</span>
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Statut',
      render: (item) =>
        item.status === 'published' ? <StatusPill tone="success">Publié</StatusPill> : <StatusPill tone="warning">Brouillon</StatusPill>,
    },
    {
      key: 'updated',
      header: 'Modifié le',
      hideOnMobile: true,
      render: (item) => <span className="text-muted tabular">{formatDateShort(new Date(item.updatedAt))}</span>,
    },
    {
      key: 'actions',
      header: <span className="sr-only">Actions</span>,
      className: 'text-right',
      render: (item) => (
        <span className="flex flex-wrap justify-end gap-1.5">
          <Button size="sm" variant="ghost" icon={Pencil} iconPosition="left" onClick={() => setEditing(item)}>
            Modifier
          </Button>
          <Button
            size="sm"
            variant={item.status === 'published' ? 'ghost' : 'secondary'}
            icon={item.status === 'published' ? EyeOff : Megaphone}
            iconPosition="left"
            loading={busyId === item.id}
            disabled={busyId === item.id}
            onClick={() => toggle(item)}
          >
            {item.status === 'published' ? 'Retirer' : 'Publier'}
          </Button>
          {item.status === 'draft' && (
            <Button size="sm" variant="ghost" icon={Trash2} iconPosition="left" onClick={() => setConfirm(item)}>
              Supprimer
            </Button>
          )}
        </span>
      ),
    },
  ]

  return (
    <Panel
      title={config.title}
      description={config.description}
      headerExtra={
        <Button icon={Plus} iconPosition="left" onClick={() => setEditing('new')}>
          Ajouter {config.noun}
        </Button>
      }
    >
      <div className="flex flex-col gap-5">
        <FilterTabs
          label="Statut"
          value={status}
          onChange={(value) => {
            setStatus(value)
            setPage(1)
          }}
          options={STATUS_FILTERS}
        />
        <ListLoad query={query}>
          {(data) => (
            <div className="flex flex-col gap-4">
              <DataList
                columns={columns}
                rows={data.results}
                caption={config.title}
                pageSize={PAGE_SIZE}
                empty={<p className="text-small text-muted">Aucun contenu pour ce filtre.</p>}
              />
              <Pagination
                page={page}
                pageCount={Math.max(1, Math.ceil(data.count / PAGE_SIZE))}
                count={data.count}
                pageSize={PAGE_SIZE}
                onPage={setPage}
                noun={config.plural}
              />
            </div>
          )}
        </ListLoad>
      </div>
      {editing && (
        <config.Editor
          item={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={(published) => {
            setEditing(null)
            reload()
            notify(
              published
                ? 'Modification enregistrée : elle est visible sur le site.'
                : 'Brouillon enregistré : invisible du public jusqu’à sa publication.',
            )
          }}
        />
      )}
      {confirm && (
        <ConfirmDialog
          title="Supprimer ce brouillon ?"
          intro={`« ${config.primary(confirm)} » n’a jamais été publié ou a été retiré du site. La suppression est inscrite au journal.`}
          confirmLabel="Supprimer"
          icon={Trash2}
          onClose={() => setConfirm(null)}
          onConfirm={async () => {
            await deleteContent(kind, confirm.id)
            setConfirm(null)
            reload()
            notify('Brouillon supprimé.')
          }}
        />
      )}
    </Panel>
  )
}

/** Fenêtre de saisie commune : enregistre, puis signale si le contenu était déjà en ligne. */
function EditorDialog({ title, item, onClose, onSaved, submit, children }) {
  const { saving, failure, run } = useSubmit()
  return (
    <Dialog
      open
      side
      onClose={onClose}
      title={title}
      description={
        item?.status === 'published'
          ? 'Ce contenu est en ligne : la modification sera visible aussitôt.'
          : 'Enregistré en brouillon. Publiez-le depuis la liste quand il est prêt.'
      }
      className="md:max-w-2xl"
      footer={<DialogFooter form="content-form" saving={saving} label="Enregistrer" onClose={onClose} />}
    >
      <form
        id="content-form"
        noValidate
        className="flex flex-col gap-5"
        onSubmit={(event) => {
          event.preventDefault()
          run(async () => {
            await submit()
            onSaved(item?.status === 'published')
          })
        }}
      >
        {children(failure)}
        <ActionError error={failure} />
      </form>
    </Dialog>
  )
}

function useValues(initial) {
  const [values, setValues] = useState(initial)
  const set = (name) => (event) => {
    const value = event.target.type === 'checkbox' ? event.target.checked : event.target.value
    setValues((current) => ({ ...current, [name]: value }))
  }
  return [values, set, setValues]
}

function FaqEditor({ item, onClose, onSaved }) {
  const [values, set] = useValues({
    category: item?.category ?? '',
    question: item?.question ?? '',
    answer: item?.answer ?? '',
    position: String(item?.position ?? 0),
    onHome: item?.onHome ?? false,
    onAdmissions: item?.onAdmissions ?? false,
  })
  return (
    <EditorDialog
      title={item ? 'Modifier la question' : 'Nouvelle question'}
      item={item}
      onClose={onClose}
      onSaved={onSaved}
      submit={() => saveContent('faq', item?.id, { ...values, position: Number(values.position) || 0 })}
    >
      {(failure) => (
        <>
          <SelectField
            label="Rubrique"
            required
            value={values.category}
            onChange={set('category')}
            options={FAQ_CATEGORIES}
            error={fieldError(failure, 'category')}
          />
          <TextField
            label="Question"
            required
            maxLength={200}
            value={values.question}
            onChange={set('question')}
            error={fieldError(failure, 'question')}
          />
          <TextAreaField
            label="Réponse"
            required
            rows={6}
            maxLength={2000}
            value={values.answer}
            onChange={set('answer')}
            error={fieldError(failure, 'answer')}
          />
          <TextField
            label="Ordre d’affichage"
            type="number"
            min={0}
            hint="Les plus petits nombres d’abord."
            value={values.position}
            onChange={set('position')}
            error={fieldError(failure, 'position')}
          />
          <CheckboxField label="Afficher aussi sur la page d’accueil" checked={values.onHome} onChange={set('onHome')} />
          <CheckboxField label="Afficher aussi sur la page Admissions" checked={values.onAdmissions} onChange={set('onAdmissions')} />
        </>
      )}
    </EditorDialog>
  )
}

/** Choix d'une image : aperçu du fichier choisi, retrait de l'image actuelle. */
function ImagePicker({ label, current, file, onChange, error }) {
  const inputRef = useRef(null)
  const objectUrl = useMemo(() => (file ? URL.createObjectURL(file) : null), [file])
  useEffect(() => () => objectUrl && URL.revokeObjectURL(objectUrl), [objectUrl])
  const preview = file ? objectUrl : file === null ? null : current
  return (
    <div className="flex flex-col gap-2">
      <p className="text-small font-medium text-text">{label}</p>
      {preview && <img src={preview} alt="" className="max-h-40 w-auto self-start rounded-md border border-line object-cover" />}
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" variant="secondary" icon={Upload} iconPosition="left" onClick={() => inputRef.current?.click()}>
          {preview ? 'Changer' : 'Ajouter'}
        </Button>
        {preview && (
          <Button type="button" size="sm" variant="ghost" icon={Trash2} iconPosition="left" onClick={() => onChange(null)}>
            Retirer
          </Button>
        )}
      </div>
      <p className="text-caption text-muted">JPEG, PNG ou WebP.</p>
      {error && <p className="text-caption text-danger">{error}</p>}
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        aria-label={label}
        className="hidden"
        onChange={(event) => {
          const [chosen] = event.target.files
          event.target.value = ''
          if (chosen) onChange(chosen)
        }}
      />
    </div>
  )
}

const SLIDE_KINDS = [
  { value: 'standard', label: 'Présentation' },
  { value: 'applications', label: 'Candidatures (bouton automatique)' },
]
const SLIDE_FOCUS = [
  { value: 'center', label: 'Centre' },
  { value: 'top', label: 'Haut' },
  { value: 'bottom', label: 'Bas' },
  { value: 'left', label: 'Gauche' },
  { value: 'right', label: 'Droite' },
]

function SlideEditor({ item, onClose, onSaved }) {
  const [values, set] = useValues({
    kind: item?.kind ?? 'standard',
    position: String(item?.position ?? 0),
    eyebrow: item?.eyebrow ?? '',
    title: item?.title ?? '',
    text: item?.text ?? '',
    imageAlt: item?.imageAlt ?? '',
    imageFocus: item?.imageFocus ?? 'center',
    primaryLabel: item?.primaryLabel ?? '',
    primaryLink: item?.primaryLink ?? '',
    secondaryLabel: item?.secondaryLabel ?? '',
    secondaryLink: item?.secondaryLink ?? '',
    cardEyebrow: item?.cardEyebrow ?? '',
    cardTitle: item?.cardTitle ?? '',
  })
  const [image, setImage] = useState(undefined)
  const applications = values.kind === 'applications'
  const submit = () =>
    saveContent(
      'slides',
      item?.id,
      { ...values, position: Number(values.position) || 0 },
      image === undefined ? undefined : { field: 'image', value: image },
    )
  const linkHint = 'Une page du site (/formations, /admissions…) ou #formations pour descendre vers les formations.'
  return (
    <EditorDialog
      title={item ? 'Modifier la diapositive' : 'Nouvelle diapositive'}
      item={item}
      onClose={onClose}
      onSaved={onSaved}
      submit={submit}
    >
      {(failure) => (
        <>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <SelectField label="Type" required value={values.kind} onChange={set('kind')} options={SLIDE_KINDS} placeholder={null} />
            <TextField
              label="Ordre"
              type="number"
              min={0}
              value={values.position}
              onChange={set('position')}
              error={fieldError(failure, 'position')}
            />
          </div>
          {applications && (
            <p className="rounded-md bg-blue-100 p-3 text-small text-blue-800">
              Le bouton est automatique : « Se préinscrire » si une session est ouverte à la préinscription, sinon « Candidatures fermées ».
              La prochaine date de rentrée s’affiche sous le texte.
            </p>
          )}
          <TextField
            label="Surtitre"
            maxLength={60}
            hint="Quelques mots, au-dessus du titre."
            value={values.eyebrow}
            onChange={set('eyebrow')}
            error={fieldError(failure, 'eyebrow')}
          />
          <TextField
            label="Titre"
            required
            maxLength={120}
            value={values.title}
            onChange={set('title')}
            error={fieldError(failure, 'title')}
          />
          <TextAreaField
            label="Texte"
            rows={3}
            maxLength={300}
            value={values.text}
            onChange={set('text')}
            error={fieldError(failure, 'text')}
          />
          {!applications && (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <TextField
                label="Bouton principal"
                required
                maxLength={40}
                value={values.primaryLabel}
                onChange={set('primaryLabel')}
                error={fieldError(failure, 'primaryLabel')}
              />
              <TextField
                label="Page du bouton"
                required
                maxLength={200}
                placeholder="/formations"
                hint={linkHint}
                value={values.primaryLink}
                onChange={set('primaryLink')}
                error={fieldError(failure, 'primaryLink')}
              />
            </div>
          )}
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <TextField
              label="Lien secondaire"
              maxLength={40}
              hint="Facultatif, souligné à côté du bouton."
              value={values.secondaryLabel}
              onChange={set('secondaryLabel')}
              error={fieldError(failure, 'secondaryLabel')}
            />
            <TextField
              label="Adresse du lien secondaire"
              maxLength={200}
              placeholder="#formations"
              hint={linkHint}
              value={values.secondaryLink}
              onChange={set('secondaryLink')}
              error={fieldError(failure, 'secondaryLink')}
            />
          </div>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <TextField
              label="Carte : surtitre"
              maxLength={40}
              hint="Carte sombre en bas à droite (grand écran)."
              value={values.cardEyebrow}
              onChange={set('cardEyebrow')}
              error={fieldError(failure, 'cardEyebrow')}
            />
            <TextField
              label="Carte : phrase"
              maxLength={60}
              hint="Sans phrase, pas de carte."
              value={values.cardTitle}
              onChange={set('cardTitle')}
              error={fieldError(failure, 'cardTitle')}
            />
          </div>
          <ImagePicker
            label="Photo (format paysage)"
            current={item?.image}
            file={image}
            onChange={setImage}
            error={fieldError(failure, 'image')}
          />
          {!(image || (item?.image && image !== null)) && (
            <p className="-mt-3 text-caption text-muted">Sans photo envoyée, le site utilise une photo de l’académie.</p>
          )}
          {(image || (item?.image && image !== null)) && (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
              <TextField
                label="Description de la photo"
                required
                maxLength={160}
                hint="Lue par les lecteurs d’écran."
                value={values.imageAlt}
                onChange={set('imageAlt')}
                error={fieldError(failure, 'imageAlt')}
              />
              <SelectField
                label="Cadrage"
                value={values.imageFocus}
                onChange={set('imageFocus')}
                options={SLIDE_FOCUS}
                placeholder={null}
              />
            </div>
          )}
        </>
      )}
    </EditorDialog>
  )
}

const NEWS_KINDS = [
  { value: 'news', label: 'Actualité' },
  { value: 'event', label: 'Événement' },
]

function NewsEditor({ item, onClose, onSaved }) {
  const [values, set] = useValues({
    kind: item?.kind ?? 'news',
    title: item?.title ?? '',
    summary: item?.summary ?? '',
    body: item?.body ?? '',
    imageAlt: item?.imageAlt ?? '',
    eventStart: toLocalInput(item?.eventStart),
    eventEnd: toLocalInput(item?.eventEnd),
    location: item?.location ?? '',
  })
  const [image, setImage] = useState(undefined)
  const event = values.kind === 'event'
  const submit = () => {
    const data = {
      ...values,
      eventStart: event ? values.eventStart || null : null,
      eventEnd: event ? values.eventEnd || null : null,
      location: event ? values.location : '',
    }
    return saveContent('news', item?.id, data, image === undefined ? undefined : { field: 'image', value: image })
  }
  return (
    <EditorDialog
      title={item ? 'Modifier la publication' : 'Nouvelle publication'}
      item={item}
      onClose={onClose}
      onSaved={onSaved}
      submit={submit}
    >
      {(failure) => (
        <>
          <SelectField label="Type" required value={values.kind} onChange={set('kind')} options={NEWS_KINDS} placeholder={null} />
          <TextField
            label="Titre"
            required
            maxLength={160}
            value={values.title}
            onChange={set('title')}
            hint={item?.status === 'published' ? `Adresse conservée : /actualites/${item.slug}` : undefined}
            error={fieldError(failure, 'title')}
          />
          <TextAreaField
            label="Chapeau"
            required
            rows={2}
            maxLength={300}
            hint="Une ou deux phrases, reprises sur la carte et pour le partage."
            value={values.summary}
            onChange={set('summary')}
            error={fieldError(failure, 'summary')}
          />
          <TextAreaField
            label="Texte"
            required
            rows={9}
            maxLength={10000}
            hint="Séparez les paragraphes par une ligne vide."
            value={values.body}
            onChange={set('body')}
            error={fieldError(failure, 'body')}
          />
          {event && (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <TextField
                label="Début"
                type="datetime-local"
                required
                value={values.eventStart}
                onChange={set('eventStart')}
                error={fieldError(failure, 'eventStart')}
              />
              <TextField
                label="Fin"
                type="datetime-local"
                value={values.eventEnd}
                onChange={set('eventEnd')}
                error={fieldError(failure, 'eventEnd')}
              />
              <TextField
                label="Lieu"
                className="sm:col-span-2"
                maxLength={200}
                value={values.location}
                onChange={set('location')}
                error={fieldError(failure, 'location')}
              />
            </div>
          )}
          <ImagePicker label="Visuel" current={item?.image} file={image} onChange={setImage} error={fieldError(failure, 'image')} />
          {(image || (item?.image && image !== null)) && (
            <TextField
              label="Description du visuel"
              required
              maxLength={160}
              hint="Lue par les lecteurs d’écran."
              value={values.imageAlt}
              onChange={set('imageAlt')}
              error={fieldError(failure, 'imageAlt')}
            />
          )}
        </>
      )}
    </EditorDialog>
  )
}

function TestimonialEditor({ item, onClose, onSaved }) {
  const courses = useAsync(() => listCourses({ status: 'published' }), 'content:courses')
  const [values, set] = useValues({
    name: item?.name ?? '',
    course: item?.course ? String(item.course) : '',
    quote: item?.quote ?? '',
    consentDate: item?.consentDate ?? '',
    position: String(item?.position ?? 0),
  })
  const [photo, setPhoto] = useState(undefined)
  const submit = () =>
    saveContent(
      'testimonials',
      item?.id,
      {
        ...values,
        course: values.course ? Number(values.course) : null,
        consentDate: values.consentDate || null,
        position: Number(values.position) || 0,
      },
      photo === undefined ? undefined : { field: 'photo', value: photo },
    )
  return (
    <EditorDialog
      title={item ? 'Modifier le témoignage' : 'Nouveau témoignage'}
      item={item}
      onClose={onClose}
      onSaved={onSaved}
      submit={submit}
    >
      {(failure) => (
        <>
          <TextField
            label="Nom affiché"
            required
            maxLength={120}
            hint="Tel que la personne accepte qu’il soit publié (par exemple « Awa N. »)."
            value={values.name}
            onChange={set('name')}
            error={fieldError(failure, 'name')}
          />
          <SelectField
            label="Formation suivie"
            value={values.course}
            onChange={set('course')}
            placeholder="Non précisée"
            options={(courses.data ?? []).map((course) => ({ value: String(course.id), label: course.title }))}
            error={fieldError(failure, 'course')}
          />
          <TextAreaField
            label="Témoignage"
            required
            rows={5}
            maxLength={600}
            hint="Le texte validé par la personne, sans retouche."
            value={values.quote}
            onChange={set('quote')}
            error={fieldError(failure, 'quote')}
          />
          <TextField
            label="Accord de publication recueilli le"
            type="date"
            hint="Obligatoire pour publier."
            value={values.consentDate}
            onChange={set('consentDate')}
            error={fieldError(failure, 'consentDate')}
          />
          <TextField
            label="Ordre d’affichage"
            type="number"
            min={0}
            value={values.position}
            onChange={set('position')}
            error={fieldError(failure, 'position')}
          />
          <ImagePicker
            label="Photo (facultative)"
            current={item?.photo}
            file={photo}
            onChange={setPhoto}
            error={fieldError(failure, 'photo')}
          />
          <p className="flex items-start gap-2 text-caption text-muted">
            <Eye className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            Sur le site : le nom, la formation, le texte et la photo. La date de l’accord reste interne.
          </p>
        </>
      )}
    </EditorDialog>
  )
}

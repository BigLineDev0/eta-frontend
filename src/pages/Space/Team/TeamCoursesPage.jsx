import { BookPlus } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { DataList } from '@/components/app/DataList'
import { Dialog } from '@/components/app/Dialog'
import { FilterTabs } from '@/components/app/FilterTabs'
import { useNotify } from '@/components/app/notifyContext'
import { Panel } from '@/components/app/Panel'
import { SpaceHeader } from '@/components/app/SpaceHeader'
import { StatusPill } from '@/components/app/StatusPill'
import { Button } from '@/components/ui/Button'
import { CheckboxField, SelectField, TextField } from '@/components/ui/form/Inputs'
import { env } from '@/config/env'
import { SPACE_ROUTES } from '@/config/routes'
import { COURSE_CODE, COURSE_STATUSES, DELIVERY_MODES, labelOf } from '@/config/statusLabels'
import { formatRelativeDay } from '@/demo/time'
import { useAsync } from '@/hooks/useAsync'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { useSubmit } from '@/hooks/useSubmit'
import { createCourse, getCategories, listCourses } from '@/services/organizationService'
import { formatFcfa } from '@/utils/format'
import PendingScreen from '../PendingScreen'
import { useStaffAccess } from './teamHooks'
import { ActionError, FilterSelect, ListLoad, SearchBox } from './teamLive'

/**
 * Formations (catalogue interne) : fiches, programme et critères d'attestation, avec leur cycle de
 * publication (brouillon → relecture → publiée ⇄ suspendue → archivée). Seule une formation publiée
 * paraît sur le site public. Écran de l'espace réel seulement.
 */
export default function TeamCoursesPage() {
  useDocumentMeta({ title: 'Formations · Espace équipe' })
  if (!env.liveSpaces) return <PendingScreen space="team" title="Formations" />
  return <LiveCourses />
}

// « Actives » (par défaut) : tout sauf les archivées, rangées dans leur propre onglet.
const STATUS_FILTERS = [
  { id: 'all', label: 'Actives' },
  ...Object.entries(COURSE_STATUSES).map(([id, status]) => ({ id, label: id === 'archived' ? 'Archivées' : status.label })),
]

/** Tarifs de référence affichés sur le site ; vides, le site indique « sur demande ». */
function referenceFees(course) {
  if (course.referenceRegistrationFee === null && course.referenceMonthlyFee === null) return 'Sur demande'
  return [
    course.referenceRegistrationFee !== null && `Inscription ${formatFcfa(course.referenceRegistrationFee)}`,
    course.referenceMonthlyFee !== null && `Mensualité ${formatFcfa(course.referenceMonthlyFee)}`,
  ]
    .filter(Boolean)
    .join(' · ')
}

function LiveCourses() {
  const { can } = useStaffAccess()
  const navigate = useNavigate()
  const notify = useNotify()
  const [status, setStatus] = useState('all')
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const filieres = useAsync(getCategories, 'catalog:categories')
  const [creating, setCreating] = useState(false)
  const needle = useDebouncedValue(search.trim(), 300)
  const query = useAsync(
    () => Promise.all([listCourses({ status, search: needle, category, excludeArchived: status === 'all' }), getCategories()]),
    `courses:${status}:${needle}:${category}`,
  )

  return (
    <div className="flex flex-col gap-6">
      <SpaceHeader
        title="Formations"
        actions={
          can('catalog.edit') && (
            <Button icon={BookPlus} iconPosition="left" onClick={() => setCreating(true)}>
              Nouvelle formation
            </Button>
          )
        }
      />
      <FilterTabs label="Publication" value={status} onChange={setStatus} options={STATUS_FILTERS} />
      <div className="flex flex-col gap-3 sm:flex-row">
        <FilterSelect
          id="courses-filiere"
          label="Filière"
          value={category}
          onChange={setCategory}
          options={[{ value: '', label: 'Toutes les filières' }, ...(filieres.data ?? [])]}
          className="sm:w-72"
        />
        <SearchBox
          id="courses-search"
          label="Rechercher une formation"
          value={search}
          onChange={setSearch}
          placeholder="Intitulé, code ou résumé"
          className="sm:max-w-sm sm:flex-1"
        />
      </div>
      <ListLoad query={query}>{([courses, categories]) => <CourseList courses={courses} categories={categories} />}</ListLoad>
      {creating && (
        <CreateCourseDialog
          onClose={() => setCreating(false)}
          onCreated={(course) => {
            notify(`Formation « ${course.title} » créée en brouillon.`)
            navigate(SPACE_ROUTES.team.course(course.id))
          }}
        />
      )}
    </div>
  )
}

function CourseList({ courses, categories }) {
  const categoryLabel = (slug) => categories.find((item) => item.value === slug)?.label ?? slug
  return (
    <Panel flush id="courses">
      <DataList
        inset
        caption="Formations"
        rows={courses}
        empty={<p className="p-5 text-small text-muted md:p-6">Aucune formation ne correspond à ces critères.</p>}
        columns={[
          {
            key: 'course',
            header: 'Formation',
            className: 'w-[38%]',
            render: (row) => (
              <span className="flex min-w-0 flex-col">
                <Link
                  to={SPACE_ROUTES.team.course(row.id)}
                  className="rounded-sm font-semibold text-blue-800 hover:text-blue-600 hover:underline"
                >
                  {row.title}
                </Link>
                <span className="text-caption text-muted">
                  {row.code} · {categoryLabel(row.category)}
                  {row.featured && ' · Mise en avant'}
                </span>
              </span>
            ),
          },
          {
            key: 'modes',
            header: 'Modalités',
            mobileLabel: 'Modalités',
            render: (row) => <span className="text-muted">{row.deliveryModes.map((mode) => DELIVERY_MODES[mode]).join(', ')}</span>,
          },
          {
            key: 'fees',
            header: 'Tarifs de référence',
            mobileLabel: 'Tarifs',
            render: (row) => <span className="text-muted tabular">{referenceFees(row)}</span>,
          },
          {
            key: 'status',
            header: 'Publication',
            render: (row) => {
              const state = labelOf(COURSE_STATUSES, row.status)
              return <StatusPill tone={state.tone}>{state.label}</StatusPill>
            },
          },
          {
            key: 'updated',
            header: 'Modifiée',
            mobileLabel: 'Modifiée',
            render: (row) => <span className="text-muted">{row.updatedAt ? formatRelativeDay(row.updatedAt) : '—'}</span>,
          },
        ]}
      />
    </Panel>
  )
}

/** Adresse publique proposée depuis l'intitulé : minuscules, sans accents, mots séparés par des tirets. */
const slugify = (text) =>
  text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120)

function CreateCourseDialog({ onClose, onCreated }) {
  const categories = useAsync(getCategories, 'catalog:categories')
  const [values, setValues] = useState({ title: '', code: '', slug: '', category: '', modes: ['presentiel'] })
  const [slugEdited, setSlugEdited] = useState(false)
  const [errors, setErrors] = useState({})
  const { saving, failure, run } = useSubmit()
  const set = (name) => (event) => setValues((current) => ({ ...current, [name]: event.target.value }))
  const setTitle = (event) => {
    const title = event.target.value
    setValues((current) => ({ ...current, title, slug: slugEdited ? current.slug : slugify(title) }))
  }
  const toggleMode = (mode) =>
    setValues((current) => ({
      ...current,
      modes: current.modes.includes(mode) ? current.modes.filter((item) => item !== mode) : [...current.modes, mode],
    }))

  const submit = (event) => {
    event.preventDefault()
    const code = values.code.trim().toUpperCase()
    const next = {}
    if (!values.title.trim()) next.title = 'Indiquez l’intitulé.'
    if (!COURSE_CODE.test(code)) next.code = 'Lettres, chiffres et tirets, par exemple ETA-WEB-I10.'
    if (!values.slug.trim()) next.slug = 'Indiquez l’adresse publique.'
    if (!values.category) next.category = 'Choisissez une filière.'
    if (values.modes.length === 0) next.modes = 'Cochez au moins une modalité.'
    setErrors(next)
    if (Object.keys(next).length) return
    run(async () =>
      onCreated(
        await createCourse({
          title: values.title.trim(),
          code,
          slug: values.slug.trim(),
          category: values.category,
          deliveryModes: values.modes,
        }),
      ),
    )
  }

  return (
    <Dialog
      open
      side
      onClose={onClose}
      title="Nouvelle formation"
      description="Elle est créée en brouillon, invisible sur le site. Vous compléterez ensuite sa fiche et son programme."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Annuler
          </Button>
          <Button type="submit" form="course-create" icon={BookPlus} iconPosition="left" loading={saving} disabled={saving}>
            Créer le brouillon
          </Button>
        </>
      }
    >
      <form id="course-create" noValidate onSubmit={submit} className="flex flex-col gap-5">
        <TextField label="Intitulé" required value={values.title} onChange={setTitle} error={errors.title} />
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
          <TextField
            label="Code"
            required
            value={values.code}
            onChange={set('code')}
            error={errors.code}
            hint="Référence de la brochure, par exemple ETA-WEB-I10."
            maxLength={16}
            autoComplete="off"
          />
          <TextField
            label="Adresse publique"
            required
            value={values.slug}
            onChange={(event) => {
              setSlugEdited(true)
              set('slug')(event)
            }}
            error={errors.slug}
            hint="Fin de l’adresse de la page sur le site."
            autoComplete="off"
          />
        </div>
        <SelectField
          label="Filière"
          required
          value={values.category}
          onChange={set('category')}
          options={categories.data ?? []}
          error={errors.category}
          disabled={!categories.data}
        />
        <fieldset className="flex flex-col gap-1">
          <legend className="mb-1 text-small font-semibold text-text">Modalités proposées</legend>
          {Object.entries(DELIVERY_MODES).map(([mode, label]) => (
            <CheckboxField key={mode} label={label} checked={values.modes.includes(mode)} onChange={() => toggleMode(mode)} />
          ))}
          {errors.modes && <p className="text-caption text-danger">{errors.modes}</p>}
        </fieldset>
        <ActionError error={failure} />
      </form>
    </Dialog>
  )
}

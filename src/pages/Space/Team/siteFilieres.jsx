import { ExternalLink, Plus, Save, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useNotify } from '@/components/app/notifyContext'
import { Panel } from '@/components/app/Panel'
import { DynamicIcon } from '@/components/common/icons'
import { Button } from '@/components/ui/Button'
import { TextAreaField, TextField } from '@/components/ui/form/Inputs'
import { ROUTES } from '@/config/routes'
import { useAsync } from '@/hooks/useAsync'
import { useSubmit } from '@/hooks/useSubmit'
import { listFilieres, saveFiliere } from '@/services/contentAdminService'
import { ActionError, ListLoad } from './teamLive'

const LISTS = [
  ['audience', 'Pour qui ?'],
  ['admission', 'Conditions d’admission'],
  ['outcomes', 'Débouchés visés'],
  ['tools', 'Outils et technologies'],
]
const toLines = (items) => (items ?? []).join('\n')
const fromLines = (text) =>
  text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)

/**
 * Onglet « Filières » de Contenus du site : textes des pages /formations/filiere/… (décision du 21/12/2026).
 * Le code de la filière (numérotation des attestations) et son adresse ne se modifient pas ici.
 */
export function FilieresTab() {
  const query = useAsync(listFilieres, 'content:filieres')
  return (
    <ListLoad query={query}>
      {(filieres) => (
        <div className="flex flex-col gap-6">
          {filieres.map((filiere) => (
            <FilierePanel key={filiere.id} filiere={filiere} />
          ))}
        </div>
      )}
    </ListLoad>
  )
}

function FilierePanel({ filiere }) {
  const notify = useNotify()
  const [values, setValues] = useState(() => ({
    label: filiere.label,
    objective: filiere.objective,
    intro: filiere.intro,
    note: filiere.note,
    ...Object.fromEntries(LISTS.map(([name]) => [name, toLines(filiere[name])])),
    paths: filiere.paths.map((path) => ({ title: path.title, steps: toLines(path.steps) })),
  }))
  const { saving, failure, run } = useSubmit()
  const set = (name) => (event) => setValues((current) => ({ ...current, [name]: event.target.value }))
  const setPath = (index, name) => (event) =>
    setValues((current) => ({
      ...current,
      paths: current.paths.map((path, position) => (position === index ? { ...path, [name]: event.target.value } : path)),
    }))
  const errors = failure?.fieldErrors ?? {}
  const pathError = (index) => {
    const entry = Array.isArray(errors.paths) ? errors.paths[index] : null
    return entry && typeof entry === 'object' ? entry : {}
  }

  const submit = (event) => {
    event.preventDefault()
    run(async () => {
      await saveFiliere(filiere.id, {
        label: values.label.trim(),
        objective: values.objective.trim(),
        intro: values.intro.trim(),
        note: values.note.trim(),
        ...Object.fromEntries(LISTS.map(([name]) => [name, fromLines(values[name])])),
        paths: values.paths.map((path) => ({ title: path.title.trim(), steps: fromLines(path.steps) })),
      })
      notify(`Filière « ${values.label.trim()} » enregistrée : visible aussitôt sur le site.`)
    })
  }

  return (
    <Panel
      id={`filiere-${filiere.id}`}
      title={
        <span className="flex items-center gap-3">
          <span className="grid size-9 place-items-center rounded-md bg-blue-100 text-blue-800">
            <DynamicIcon name={filiere.icon} className="size-5" />
          </span>
          {filiere.label}
        </span>
      }
      description={`Code ${filiere.code || '—'} · ${filiere.coursesCount} formation${filiere.coursesCount > 1 ? 's' : ''} publiée${filiere.coursesCount > 1 ? 's' : ''}`}
      headerExtra={
        filiere.coursesCount > 0 ? (
          <Button
            href={ROUTES.filiere(filiere.id)}
            target="_blank"
            rel="noopener noreferrer"
            variant="ghost"
            size="sm"
            icon={ExternalLink}
            iconPosition="left"
          >
            Voir la page
          </Button>
        ) : null
      }
    >
      <form noValidate onSubmit={submit} className="flex flex-col gap-5">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <TextField label="Nom" required maxLength={80} value={values.label} onChange={set('label')} error={errors.label} />
          <TextField
            label="Objectif"
            maxLength={300}
            value={values.objective}
            onChange={set('objective')}
            error={errors.objective}
            hint="Une phrase, reprise sous le titre et sur l’accueil."
          />
        </div>
        <TextAreaField label="Présentation" rows={4} maxLength={1500} value={values.intro} onChange={set('intro')} error={errors.intro} />
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {LISTS.map(([name, label]) => (
            <TextAreaField
              key={name}
              label={label}
              rows={4}
              value={values[name]}
              onChange={set(name)}
              error={errors[name]}
              hint="Un élément par ligne."
            />
          ))}
        </div>

        <fieldset className="flex flex-col gap-4">
          <legend className="mb-1 text-small font-semibold text-text">Parcours conseillés</legend>
          {values.paths.map((path, index) => (
            <div
              key={index}
              className="grid grid-cols-1 gap-4 rounded-lg border border-line p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_auto]"
            >
              <TextField
                label={`Parcours ${index + 1}`}
                required
                maxLength={120}
                value={path.title}
                onChange={setPath(index, 'title')}
                error={pathError(index).title}
              />
              <TextAreaField
                label="Étapes"
                rows={3}
                value={path.steps}
                onChange={setPath(index, 'steps')}
                error={pathError(index).steps}
                hint="Une formation par ligne, dans l’ordre (8 au plus). Le titre exact crée le lien."
              />
              <Button
                variant="ghost"
                size="sm"
                icon={Trash2}
                iconPosition="left"
                aria-label={`Retirer le parcours ${index + 1}`}
                className="self-start lg:mt-7"
                onClick={() => setValues((current) => ({ ...current, paths: current.paths.filter((_, position) => position !== index) }))}
              >
                Retirer
              </Button>
            </div>
          ))}
          <Button
            variant="secondary"
            size="sm"
            icon={Plus}
            iconPosition="left"
            className="self-start"
            onClick={() => setValues((current) => ({ ...current, paths: [...current.paths, { title: '', steps: '' }] }))}
          >
            Ajouter un parcours
          </Button>
        </fieldset>

        <TextAreaField
          label="Note"
          rows={2}
          maxLength={300}
          value={values.note}
          onChange={set('note')}
          error={errors.note}
          hint="Facultative : affichée en encadré, par exemple une règle d’usage des laboratoires."
        />
        <ActionError error={failure} />
        <Button type="submit" size="sm" icon={Save} iconPosition="left" loading={saving} disabled={saving} className="self-start">
          Enregistrer
        </Button>
      </form>
    </Panel>
  )
}

import { ExternalLink, Save } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { FilterTabs } from '@/components/app/FilterTabs'
import { useNotify } from '@/components/app/notifyContext'
import { Panel } from '@/components/app/Panel'
import { SpaceHeader } from '@/components/app/SpaceHeader'
import { Button } from '@/components/ui/Button'
import { TextAreaField, TextField } from '@/components/ui/form/Inputs'
import { env } from '@/config/env'
import { PAGE_META } from '@/config/pageMeta'
import { ROUTES } from '@/config/routes'
import { SITE } from '@/config/site'
import { useAsync } from '@/hooks/useAsync'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { useSubmit } from '@/hooks/useSubmit'
import { getAcademySettings, updateAcademySettings } from '@/services/administrationService'
import { listPageSeo, listSiteTexts, savePageSeo, saveSiteText } from '@/services/contentAdminService'
import { loadSiteContent } from '@/services/siteContentService'
import PendingScreen from '../PendingScreen'
import { EditorialTab } from './siteEditorial'
import { FilieresTab } from './siteFilieres'
import { ActionError, ListLoad } from './teamLive'

const TABS = [
  { id: 'textes', label: 'Textes de l’académie' },
  { id: 'accueil', label: 'Accueil (diaporama)' },
  { id: 'filieres', label: 'Filières' },
  { id: 'faq', label: 'Questions fréquentes' },
  { id: 'actualites', label: 'Actualités et événements' },
  { id: 'temoignages', label: 'Témoignages' },
  { id: 'coordonnees', label: 'Coordonnées et réseaux' },
  { id: 'referencement', label: 'Référencement' },
]
const EDITORIAL = { accueil: 'slides', faq: 'faq', actualites: 'news', temoignages: 'testimonials' }

/**
 * Contenus du site public (administrateur, WEB-001, WEB-005, WEB-006). Questions, actualités et
 * témoignages passent par un brouillon ; les textes et le référencement s'enregistrent directement.
 * Tout est inscrit au journal par le serveur.
 */
export default function TeamSitePage() {
  useDocumentMeta({ title: 'Contenus du site · Espace équipe' })
  if (!env.liveSpaces) return <PendingScreen space="team" title="Contenus du site" />
  return <LiveSite />
}

function LiveSite() {
  const [params, setParams] = useSearchParams()
  const tab = TABS.some((item) => item.id === params.get('onglet')) ? params.get('onglet') : 'textes'
  return (
    <div className="flex flex-col gap-6">
      <SpaceHeader
        title="Contenus du site"
        actions={
          <Button href={ROUTES.home} target="_blank" rel="noopener noreferrer" variant="secondary" icon={ExternalLink} iconPosition="left">
            Voir le site
          </Button>
        }
      />
      <FilterTabs label="Contenus" value={tab} onChange={(value) => setParams({ onglet: value }, { replace: true })} options={TABS} />
      {EDITORIAL[tab] && <EditorialTab key={tab} kind={EDITORIAL[tab]} />}
      {tab === 'textes' && <TextsTab />}
      {tab === 'filieres' && <FilieresTab />}
      {tab === 'coordonnees' && <ContactTab />}
      {tab === 'referencement' && <SeoTab />}
    </div>
  )
}

function TextsTab() {
  const query = useAsync(listSiteTexts, 'content:texts')
  return (
    <ListLoad query={query}>
      {(texts) => (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
          {texts.map((text) => (
            <TextPanel key={text.key} text={text} />
          ))}
        </div>
      )}
    </ListLoad>
  )
}

function TextPanel({ text }) {
  const notify = useNotify()
  const [values, setValues] = useState({ title: text.title, body: text.body })
  const { saving, failure, run } = useSubmit()
  const set = (name) => (event) => setValues((current) => ({ ...current, [name]: event.target.value }))
  return (
    <Panel title={text.label} id={`texte-${text.key}`}>
      <form
        noValidate
        className="flex flex-col gap-5"
        onSubmit={(event) => {
          event.preventDefault()
          run(async () => {
            await saveSiteText(text.key, values)
            notify(`« ${text.label} » enregistré : visible aussitôt sur le site.`)
          })
        }}
      >
        <TextField
          label="Titre"
          required
          maxLength={200}
          value={values.title}
          onChange={set('title')}
          error={failure?.fieldErrors?.title}
        />
        <TextAreaField
          label="Texte"
          required
          rows={5}
          maxLength={3000}
          hint="Séparez les paragraphes par une ligne vide."
          value={values.body}
          onChange={set('body')}
          error={failure?.fieldErrors?.body}
        />
        <ActionError error={failure} />
        <Button type="submit" size="sm" icon={Save} iconPosition="left" loading={saving} disabled={saving} className="self-start">
          Enregistrer
        </Button>
      </form>
    </Panel>
  )
}

const CONTACT_FIELDS = [
  { name: 'officialPhone', label: 'Téléphone', type: 'tel' },
  { name: 'secondaryPhone', label: 'Autre numéro', type: 'tel', hint: 'Facultatif. Affiché sous le premier.' },
  { name: 'officialEmail', label: 'E-mail', type: 'email' },
  { name: 'openingHours', label: 'Horaires d’accueil', hint: 'Par exemple « 16h - 19h ».' },
]
const SOCIAL_FIELDS = [
  { name: 'facebookUrl', label: 'Page Facebook' },
  { name: 'instagramUrl', label: 'Compte Instagram' },
  { name: 'whatsappUrl', label: 'Lien WhatsApp', hint: 'Par exemple https://wa.me/221…' },
  { name: 'youtubeUrl', label: 'Chaîne YouTube' },
]

function ContactTab() {
  const query = useAsync(getAcademySettings, 'content:settings')
  return <ListLoad query={query}>{(settings) => <ContactForm settings={settings} />}</ListLoad>
}

function ContactForm({ settings }) {
  const notify = useNotify()
  const names = [...CONTACT_FIELDS, ...SOCIAL_FIELDS].map((field) => field.name)
  const [values, setValues] = useState(() =>
    Object.fromEntries([...names, 'address', 'presentationVideoId'].map((name) => [name, settings[name] ?? ''])),
  )
  const { saving, failure, run } = useSubmit()
  const set = (name) => (event) => setValues((current) => ({ ...current, [name]: event.target.value }))
  const field = ({ name, label, type = 'url', hint }) => (
    <TextField
      key={name}
      label={label}
      type={type}
      hint={hint}
      value={values[name]}
      onChange={set(name)}
      error={failure?.fieldErrors?.[name]}
    />
  )
  return (
    <form
      noValidate
      className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2"
      onSubmit={(event) => {
        event.preventDefault()
        run(async () => {
          await updateAcademySettings(Object.fromEntries(Object.entries(values).map(([key, value]) => [key, value.trim()])))
          loadSiteContent({ force: true })
          notify('Coordonnées et réseaux enregistrés.')
        })
      }}
    >
      <Panel title="Coordonnées" description="Site public, reçus et attestations. Un champ vide n’est pas affiché.">
        <div className="flex flex-col gap-5">
          <TextAreaField label="Adresse" rows={2} value={values.address} onChange={set('address')} error={failure?.fieldErrors?.address} />
          {CONTACT_FIELDS.map(field)}
        </div>
      </Panel>
      <Panel title="Réseaux sociaux et vidéo">
        <div className="flex flex-col gap-5">
          {SOCIAL_FIELDS.map(field)}
          <TextField
            label="Vidéo de présentation (identifiant YouTube)"
            hint={`Les 11 caractères après « v= » dans l’adresse de la vidéo. Affichée sur l’accueil de ${SITE.name}.`}
            maxLength={11}
            value={values.presentationVideoId}
            onChange={set('presentationVideoId')}
            error={failure?.fieldErrors?.presentationVideoId}
          />
        </div>
      </Panel>
      <div className="flex flex-col gap-3 lg:col-span-2">
        <ActionError error={failure} />
        <Button type="submit" icon={Save} iconPosition="left" loading={saving} disabled={saving} className="self-start">
          Enregistrer
        </Button>
      </div>
    </form>
  )
}

/** Clé de l'API (`pre_registration`) → clé de PAGE_META (`preRegistration`). */
const metaKey = (page) => page.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase())

function SeoTab() {
  const query = useAsync(listPageSeo, 'content:seo')
  return (
    <Panel title="Référencement des pages" description="Laissé vide, le texte par défaut (en grisé) est utilisé.">
      <ListLoad query={query}>
        {(rows) => (
          <ul className="flex flex-col divide-y divide-line">
            {rows.map((row) => (
              <SeoRow key={row.page} row={row} />
            ))}
          </ul>
        )}
      </ListLoad>
    </Panel>
  )
}

function SeoRow({ row }) {
  const notify = useNotify()
  const defaults = PAGE_META[metaKey(row.page)] ?? {}
  const [values, setValues] = useState({ title: row.title, description: row.description })
  const { saving, failure, run } = useSubmit()
  return (
    <li className="py-5 first:pt-0 last:pb-0">
      <form
        noValidate
        className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[12rem_minmax(0,1fr)_minmax(0,1.4fr)_auto]"
        onSubmit={(event) => {
          event.preventDefault()
          run(async () => {
            await savePageSeo(row.page, values)
            notify(`Référencement de « ${row.label} » enregistré.`)
          })
        }}
      >
        <p className="pt-2 text-small font-semibold text-text lg:pt-9">{row.label}</p>
        <TextField
          label="Titre"
          maxLength={70}
          placeholder={defaults.title || SITE.tagline}
          hint={`${values.title.length}/70`}
          value={values.title}
          onChange={(event) => setValues((current) => ({ ...current, title: event.target.value }))}
          error={failure?.fieldErrors?.title}
        />
        <TextAreaField
          label="Description"
          rows={2}
          maxLength={170}
          placeholder={defaults.description}
          hint={`${values.description.length}/170`}
          value={values.description}
          onChange={(event) => setValues((current) => ({ ...current, description: event.target.value }))}
          error={failure?.fieldErrors?.description}
        />
        <Button
          type="submit"
          size="sm"
          variant="secondary"
          icon={Save}
          iconPosition="left"
          loading={saving}
          disabled={saving}
          className="lg:mt-8"
        >
          Enregistrer
        </Button>
        {failure && !failure.fieldErrors?.title && !failure.fieldErrors?.description && (
          <div className="lg:col-span-4">
            <ActionError error={failure} />
          </div>
        )}
      </form>
    </li>
  )
}

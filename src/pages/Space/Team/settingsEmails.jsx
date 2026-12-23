import { Save } from 'lucide-react'
import { useState } from 'react'
import { DataList } from '@/components/app/DataList'
import { Panel } from '@/components/app/Panel'
import { StatusPill } from '@/components/app/StatusPill'
import { Button } from '@/components/ui/Button'
import { CheckboxField, TextField } from '@/components/ui/form/Inputs'
import { formatDateShort, formatTime } from '@/demo/time'
import { useAsync } from '@/hooks/useAsync'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useSubmit } from '@/hooks/useSubmit'
import { listEmailLog } from '@/services/administrationService'
import { usePagedItems } from './teamHooks'
import { ActionError, FilterSelect, ListLoad, ListPager, SearchBox } from './teamLive'

/**
 * E-mails automatiques (COM-005) : l'administrateur choisit ce qui part par e-mail, et consulte le
 * résultat de chaque envoi. Le serveur d'envoi (SMTP) se règle dans la configuration du serveur.
 */
export function AutoEmailsPanel({ settings, onSave }) {
  const [values, setValues] = useState({
    emailLeadAcknowledgment: settings.emailLeadAcknowledgment,
    leadAlertEmail: settings.leadAlertEmail,
    emailAdmissionDecisions: settings.emailAdmissionDecisions,
    emailEnrollmentUpdates: settings.emailEnrollmentUpdates,
    emailNotificationKinds: settings.emailNotificationKinds,
  })
  const { saving, failure, run } = useSubmit()
  const toggle = (name) => (event) => setValues((current) => ({ ...current, [name]: event.target.checked }))
  const toggleKind = (kind) => (event) =>
    setValues((current) => ({
      ...current,
      emailNotificationKinds: event.target.checked
        ? [...current.emailNotificationKinds, kind]
        : current.emailNotificationKinds.filter((item) => item !== kind),
    }))

  return (
    <Panel
      title="E-mails automatiques"

      id="auto-emails"
    >
      <form
        noValidate
        className="flex flex-col gap-6"
        onSubmit={(event) => {
          event.preventDefault()
          run(() => onSave({ ...values, leadAlertEmail: values.leadAlertEmail.trim() }, 'Réglages des e-mails enregistrés.'))
        }}
      >
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-small font-semibold text-blue-800">Admissions et inscriptions</legend>
          <CheckboxField
            label="Accusé de réception au candidat après une préinscription (numéro de demande, sans valeur d’admission)"
            checked={values.emailLeadAcknowledgment}
            onChange={toggle('emailLeadAcknowledgment')}
          />
          <CheckboxField
            label="Décision d’admission au candidat : acceptée, en liste d’attente ou non retenue (le commentaire interne n’est jamais repris)"
            checked={values.emailAdmissionDecisions}
            onChange={toggle('emailAdmissionDecisions')}
          />
          <CheckboxField
            label="Inscription enregistrée, puis confirmée, à l’apprenant"
            checked={values.emailEnrollmentUpdates}
            onChange={toggle('emailEnrollmentUpdates')}
          />
        </fieldset>
        <TextField
          label="Adresse de l’équipe prévenue des nouvelles préinscriptions"
          type="email"
          hint="Facultatif. Vide : aucune alerte par e-mail, la demande reste visible dans « Demandes »."
          value={values.leadAlertEmail}
          onChange={(event) => setValues((current) => ({ ...current, leadAlertEmail: event.target.value }))}
          error={failure?.fieldErrors?.leadAlertEmail}
        />
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-small font-semibold text-blue-800">Notifications aussi envoyées par e-mail</legend>
          <p className="mb-2 text-caption text-muted">
            Elles restent dans la plateforme. Cochez seulement l’utile : chaque case peut représenter beaucoup d’e-mails.
          </p>
          <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
            {settings.notificationKinds.map((kind) => (
              <CheckboxField
                key={kind.id}
                label={kind.label}
                checked={values.emailNotificationKinds.includes(kind.id)}
                onChange={toggleKind(kind.id)}
              />
            ))}
          </div>
        </fieldset>
        <ActionError error={failure} />
        <Button type="submit" icon={Save} iconPosition="left" loading={saving} disabled={saving} className="self-start">
          Enregistrer les réglages
        </Button>
      </form>
    </Panel>
  )
}

const DELIVERY = {
  sent: { tone: 'success', label: 'Envoyé' },
  not_configured: { tone: 'warning', label: 'Non envoyé' },
  failed: { tone: 'danger', label: 'Échec' },
}
const DELIVERY_FILTER = [
  { value: '', label: 'Tous les résultats' },
  { value: 'sent', label: 'Envoyés' },
  { value: 'not_configured', label: 'Non envoyés (serveur absent)' },
  { value: 'failed', label: 'Échecs' },
]

export function EmailLogPanel() {
  const [delivery, setDelivery] = useState('')
  const [search, setSearch] = useState('')
  const needle = useDebouncedValue(search.trim(), 300)
  const key = `emails:${delivery}:${needle}`
  const query = useAsync(() => listEmailLog({ delivery, search: needle }), key)
  return (
    <Panel title="Journal des e-mails" description="Le contenu des messages n’est pas conservé." id="email-log" className="lg:col-span-2">
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,1fr)_240px]">
          <SearchBox
            id="email-search"
            label="Rechercher un destinataire"
            value={search}
            onChange={setSearch}
            placeholder="Adresse ou objet"
          />
          <FilterSelect id="email-delivery" label="Résultat" value={delivery} onChange={setDelivery} options={DELIVERY_FILTER} />
        </div>
        <ListLoad query={query}>{(first) => <EmailRows key={key} first={first} delivery={delivery} search={needle} />}</ListLoad>
      </div>
    </Panel>
  )
}

function EmailRows({ first, delivery, search }) {
  const list = usePagedItems(first, (pageNumber) => listEmailLog({ delivery, search, pageNumber }))
  return (
    <div className="flex flex-col gap-4">
      <DataList
        caption="Journal des e-mails"
        rows={list.items}
        empty={<p className="text-small text-muted">Aucun e-mail ne correspond à ces critères.</p>}
        columns={[
          {
            key: 'kind',
            header: 'E-mail',
            className: 'w-[38%]',
            render: (row) => (
              <span className="flex flex-col">
                <span className="font-semibold text-text">{row.kindLabel}</span>
                <span className="line-clamp-1 text-caption text-muted">{row.subject}</span>
              </span>
            ),
          },
          { key: 'to', header: 'Destinataire', render: (row) => <span className="break-all text-text">{row.to}</span> },
          {
            key: 'at',
            header: 'Date',
            render: (row) => (
              <span className="whitespace-nowrap text-muted tabular">
                {formatDateShort(row.at)} à {formatTime(row.at)}
              </span>
            ),
          },
          {
            key: 'delivery',
            header: 'Résultat',
            render: (row) => {
              const state = DELIVERY[row.delivery] ?? DELIVERY.failed
              return (
                <span className="flex flex-col items-start gap-1">
                  <StatusPill tone={state.tone}>{state.label}</StatusPill>
                  {row.error && <span className="line-clamp-2 text-caption text-muted">{row.error}</span>}
                </span>
              )
            },
          },
        ]}
      />
      <ListPager list={list} noun="e-mails" />
    </div>
  )
}

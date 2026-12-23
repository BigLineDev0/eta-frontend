import { Mail, Save } from 'lucide-react'
import { useState } from 'react'
import { useNotify } from '@/components/app/notifyContext'
import { Panel } from '@/components/app/Panel'
import { SpaceHeader } from '@/components/app/SpaceHeader'
import { StatusPill } from '@/components/app/StatusPill'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { CheckboxField, TextAreaField, TextField } from '@/components/ui/form/Inputs'
import { env } from '@/config/env'
import { formatDateShort } from '@/demo/time'
import { useAsync } from '@/hooks/useAsync'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { useSubmit } from '@/hooks/useSubmit'
import { getAcademySettings, sendTestEmail, updateAcademySettings } from '@/services/administrationService'
import PendingScreen from '../PendingScreen'
import { AutoEmailsPanel, EmailLogPanel } from './settingsEmails'
import { ActionError, ListLoad } from './teamLive'

/**
 * Paramètres de l'académie (administrateur) : coordonnées imprimées sur les documents, règles de gestion
 * et état de l'envoi des e-mails. Chaque modification est inscrite au journal par le serveur.
 */
export default function TeamSettingsPage() {
  useDocumentMeta({ title: 'Paramètres · Espace équipe' })
  if (!env.liveSpaces) return <PendingScreen space="team" title="Paramètres" />
  return <LiveSettings />
}

function LiveSettings() {
  const query = useAsync(getAcademySettings, 'academy:settings')
  return (
    <div className="flex flex-col gap-6">
      <SpaceHeader title="Paramètres" />
      <ListLoad query={query}>{(settings) => <SettingsPanels initial={settings} />}</ListLoad>
    </div>
  )
}

function SettingsPanels({ initial }) {
  const notify = useNotify()
  const [settings, setSettings] = useState(initial)
  const save = async (changes, message) => {
    setSettings(await updateAcademySettings(changes))
    notify(message)
  }
  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
      <div className="flex flex-col gap-6">
        <ContactPanel settings={settings} onSave={save} />
        <RulesPanel settings={settings} onSave={save} />
        <AutomationPanel settings={settings} onSave={save} />
      </div>
      <div className="flex flex-col gap-6">
        <EmailPanel configured={settings.emailConfigured} />
        <AutoEmailsPanel settings={settings} onSave={save} />
      </div>
      <EmailLogPanel />
      <p className="text-caption text-muted lg:col-span-2">Dernière modification le {formatDateShort(settings.updatedAt)}.</p>
    </div>
  )
}

function ContactPanel({ settings, onSave }) {
  const [values, setValues] = useState({
    officialEmail: settings.officialEmail,
    officialPhone: settings.officialPhone,
    secondaryPhone: settings.secondaryPhone,
    address: settings.address,
  })
  const { saving, failure, run } = useSubmit()
  const set = (name) => (event) => setValues((current) => ({ ...current, [name]: event.target.value }))
  const empty = !settings.officialEmail && !settings.officialPhone && !settings.address
  return (
    <Panel title="Coordonnées de l’académie" description="Site public, reçus et attestations" id="contact">
      <form
        noValidate
        className="flex flex-col gap-5"
        onSubmit={(event) => {
          event.preventDefault()
          run(() => onSave(values, 'Coordonnées enregistrées.'))
        }}
      >
        {empty && <p className="text-small text-muted">Non renseignées : les documents sont émis sans coordonnées.</p>}
        <TextField
          label="E-mail officiel"
          type="email"
          value={values.officialEmail}
          onChange={set('officialEmail')}
          error={failure?.fieldErrors?.officialEmail}
        />
        <TextField
          label="Téléphone officiel"
          type="tel"
          value={values.officialPhone}
          onChange={set('officialPhone')}
          error={failure?.fieldErrors?.officialPhone}
        />
        <TextField
          label="Autre numéro"
          type="tel"
          hint="Facultatif. Affiché sur le site sous le premier numéro."
          value={values.secondaryPhone}
          onChange={set('secondaryPhone')}
          error={failure?.fieldErrors?.secondaryPhone}
        />
        <TextAreaField label="Adresse" rows={3} value={values.address} onChange={set('address')} error={failure?.fieldErrors?.address} />
        <ActionError error={failure} />
        <Button type="submit" icon={Save} iconPosition="left" loading={saving} disabled={saving} className="self-start">
          Enregistrer les coordonnées
        </Button>
      </form>
    </Panel>
  )
}

function RulesPanel({ settings, onSave }) {
  const [values, setValues] = useState({
    dueSoonDays: String(settings.dueSoonDays),
    maxUploadMb: String(settings.maxUploadMb),
    paymentVerificationRequired: settings.paymentVerificationRequired,
  })
  const { saving, failure, run } = useSubmit()
  return (
    <Panel title="Règles de gestion" id="rules">
      <form
        noValidate
        className="flex flex-col gap-5"
        onSubmit={(event) => {
          event.preventDefault()
          run(() =>
            onSave(
              { ...values, dueSoonDays: Number(values.dueSoonDays), maxUploadMb: Number(values.maxUploadMb) },
              'Règles de gestion enregistrées.',
            ),
          )
        }}
      >
        <TextField
          label="Échéance « à régler bientôt » (jours avant la date)"
          type="number"
          min={1}
          max={60}
          value={values.dueSoonDays}
          onChange={(event) => setValues((current) => ({ ...current, dueSoonDays: event.target.value }))}
          error={failure?.fieldErrors?.dueSoonDays}
        />
        <TextField
          label="Taille maximale d’un fichier déposé (Mo)"
          type="number"
          min={1}
          max={50}
          value={values.maxUploadMb}
          onChange={(event) => setValues((current) => ({ ...current, maxUploadMb: event.target.value }))}
          error={failure?.fieldErrors?.maxUploadMb}
        />
        <CheckboxField
          label="Faire vérifier chaque paiement saisi par une seconde personne avant d’émettre le reçu"
          checked={values.paymentVerificationRequired}
          onChange={(event) => setValues((current) => ({ ...current, paymentVerificationRequired: event.target.checked }))}
        />
        <ActionError error={failure} />
        <Button type="submit" icon={Save} iconPosition="left" loading={saving} disabled={saving} className="self-start">
          Enregistrer les règles
        </Button>
      </form>
    </Panel>
  )
}

/**
 * Rappels de paiement et documents envoyés automatiquement (décision du 23/12/2026). La tâche quotidienne
 * `send_payment_reminders` est lancée par le serveur ; son dernier passage est affiché pour repérer un oubli.
 */
function AutomationPanel({ settings, onSave }) {
  const [values, setValues] = useState({
    paymentRemindersEnabled: settings.paymentRemindersEnabled,
    reminderDaysBefore: String(settings.reminderDaysBefore),
    overdueReminderDays: String(settings.overdueReminderDays),
    emailReceipts: settings.emailReceipts,
    emailCertificates: settings.emailCertificates,
  })
  const { saving, failure, run } = useSubmit()
  const check = (name) => (event) => setValues((current) => ({ ...current, [name]: event.target.checked }))
  const type = (name) => (event) => setValues((current) => ({ ...current, [name]: event.target.value }))
  return (
    <Panel title="Rappels et envois automatiques" id="automation">
      <form
        noValidate
        className="flex flex-col gap-5"
        onSubmit={(event) => {
          event.preventDefault()
          run(() =>
            onSave(
              {
                ...values,
                reminderDaysBefore: Number(values.reminderDaysBefore),
                overdueReminderDays: Number(values.overdueReminderDays),
              },
              'Envois automatiques enregistrés.',
            ),
          )
        }}
      >
        <CheckboxField
          label="Envoyer les rappels de paiement automatiquement (e-mail et espace apprenant)"
          checked={values.paymentRemindersEnabled}
          onChange={check('paymentRemindersEnabled')}
        />
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <TextField
            label="Premier rappel : jours avant l’échéance"
            type="number"
            min={1}
            max={30}
            disabled={!values.paymentRemindersEnabled}
            value={values.reminderDaysBefore}
            onChange={type('reminderDaysBefore')}
            error={failure?.fieldErrors?.reminderDaysBefore}
          />
          <TextField
            label="Second rappel : jours de retard"
            type="number"
            min={1}
            max={60}
            disabled={!values.paymentRemindersEnabled}
            value={values.overdueReminderDays}
            onChange={type('overdueReminderDays')}
            error={failure?.fieldErrors?.overdueReminderDays}
          />
        </div>
        <p className="text-caption text-muted">
          Chaque rappel part une seule fois par échéance non soldée et s’inscrit dans les relances de l’apprenant.{' '}
          {settings.remindersLastRunAt
            ? `Dernier passage : ${formatDateShort(settings.remindersLastRunAt)}.`
            : 'Aucun passage pour l’instant : la tâche quotidienne doit être planifiée sur le serveur.'}
        </p>
        <CheckboxField
          label="Envoyer le reçu (PDF) par e-mail dès qu’un paiement est validé"
          checked={values.emailReceipts}
          onChange={check('emailReceipts')}
        />
        <CheckboxField
          label="Envoyer l’attestation (PDF) par e-mail dès sa délivrance"
          checked={values.emailCertificates}
          onChange={check('emailCertificates')}
        />
        <ActionError error={failure} />
        <Button type="submit" icon={Save} iconPosition="left" loading={saving} disabled={saving} className="self-start">
          Enregistrer les envois automatiques
        </Button>
      </form>
    </Panel>
  )
}

const TEST_RESULTS = {
  sent: { tone: 'success', title: 'Message envoyé', text: (to) => `Vérifiez la boîte de réception de ${to}.` },
  not_configured: {
    tone: 'warning',
    title: 'Aucun envoi',
    text: () => 'Aucun serveur d’envoi n’est configuré : le message est resté sur le serveur.',
  },
  failed: {
    tone: 'error',
    title: 'Échec de l’envoi',
    text: () => 'Le serveur d’envoi a refusé le message ou n’a pas répondu. Vérifiez l’adresse du serveur et l’identifiant.',
  },
}

function EmailPanel({ configured }) {
  const [result, setResult] = useState(null)
  const { saving, failure, run } = useSubmit()
  const outcome = result && TEST_RESULTS[result.delivery]
  return (
    <Panel
      title="Envoi des e-mails"

      headerExtra={<StatusPill tone={configured ? 'success' : 'warning'}>{configured ? 'Configuré' : 'Non configuré'}</StatusPill>}
      id="email"
    >
      <div className="flex flex-col gap-4">
        {!configured && (
          <p className="text-small text-muted">
            Les e-mails ne partent pas encore. L’adresse du serveur d’envoi (SMTP) et son mot de passe se renseignent dans la configuration
            du serveur, jamais dans cette page. En attendant, transmettez les liens d’activation depuis « Comptes et accès » : les e-mails
            tentés apparaissent dans le journal comme « Non envoyé ».
          </p>
        )}
        <Button
          variant="secondary"
          size="sm"
          icon={Mail}
          iconPosition="left"
          loading={saving}
          disabled={saving}
          className="self-start"
          onClick={() => run(async () => setResult(await sendTestEmail()))}
        >
          Envoyer un message de contrôle
        </Button>
        {outcome && (
          <Alert tone={outcome.tone} title={outcome.title}>
            {outcome.text(result.to)}
          </Alert>
        )}
        <ActionError error={failure} />
      </div>
    </Panel>
  )
}

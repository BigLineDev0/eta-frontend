import { Camera, FileDown, KeyRound, Phone, Save, Trash2, UserPen } from 'lucide-react'
import { useMemo, useRef } from 'react'
import { useAuth } from '@/auth/authContext'
import { profileOf } from '@/auth/spaces'
import { Avatar } from '@/components/app/Avatar'
import { Panel } from '@/components/app/Panel'
import { SpaceHeader } from '@/components/app/SpaceHeader'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { PasswordField, TextField } from '@/components/ui/form/Inputs'
import { env } from '@/config/env'
import { DOCUMENT_KINDS } from '@/config/statusLabels'
import { useAsync } from '@/hooks/useAsync'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { useDownload } from '@/hooks/useDownload'
import { useForm } from '@/hooks/useForm'
import { useSubmit } from '@/hooks/useSubmit'
import { changePassword, updateMyName, updateMyPhone, updateMyPhoto } from '@/services/authService'
import { downloadDocument, getMyDocuments } from '@/services/documentsService'
import { maxLength, minLength, phone, required } from '@/utils/validators'
import PendingScreen from './PendingScreen'
import { ActionError } from './Team/teamLive'

const sameAs = (other, message) => (value, values) => (value === values[other] ? null : message)

const PHONE_SCHEMA = { phone: [phone()] }
const NAME_SCHEMA = {
  firstName: [required('Saisissez votre prénom.'), maxLength(60, '60 caractères maximum.')],
  lastName: [required('Saisissez votre nom.'), maxLength(60, '60 caractères maximum.')],
}
const tidy = (value) => value.trim().replace(/\s+/g, ' ')
const PASSWORD_SCHEMA = {
  currentPassword: [required('Saisissez votre mot de passe actuel.')],
  newPassword: [required('Choisissez un nouveau mot de passe.'), minLength(10, '10 caractères minimum.')],
  confirmation: [required('Confirmez le nouveau mot de passe.'), sameAs('newPassword', 'Les deux mots de passe ne correspondent pas.')],
}
const PASSWORD_VALUES = { currentPassword: '', newPassword: '', confirmation: '' }

/**
 * Mon profil (APP-003), commun aux trois espaces : nom, prénom et téléphone modifiables,
 * changement de mot de passe. L'adresse e-mail se corrige auprès de l'administration.
 */
export default function ProfilePage({ space }) {
  useDocumentMeta({ title: 'Mon profil' })
  if (!env.liveSpaces) return <PendingScreen space={space} title="Mon profil" />
  return <LiveProfile />
}

/** Photo affichée dans la barre supérieure et la barre latérale ; les initiales la remplacent si elle est absente. */
function PhotoForm({ profile, onSaved }) {
  const inputRef = useRef(null)
  const { saving, failure, run } = useSubmit()
  const save = (file) =>
    run(async () => {
      await updateMyPhoto(file)
      await onSaved()
    })
  return (
    <div className="mb-6 flex flex-col gap-3 border-b border-line pb-6">
      <div className="flex flex-wrap items-center gap-4">
        <Avatar name={profile.name} photo={profile.photo} size="lg" />
        <div className="flex flex-col gap-1.5">
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="secondary"
              icon={Camera}
              iconPosition="left"
              loading={saving}
              disabled={saving}
              onClick={() => inputRef.current?.click()}
            >
              {profile.photo ? 'Changer la photo' : 'Ajouter une photo'}
            </Button>
            {profile.photo && (
              <Button size="sm" variant="ghost" icon={Trash2} iconPosition="left" disabled={saving} onClick={() => save(null)}>
                Retirer
              </Button>
            )}
          </div>
          <p className="text-caption text-muted">JPEG, PNG ou WebP.</p>
        </div>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        aria-label="Photo de profil"
        className="hidden"
        onChange={(event) => {
          const [file] = event.target.files
          event.target.value = ''
          if (file) save(file)
        }}
      />
      <ActionError error={failure} />
    </div>
  )
}

function LiveProfile() {
  const { user, reload } = useAuth()
  const profile = profileOf(user)
  return (
    <div className="flex flex-col gap-8">
      <SpaceHeader title="Mon profil" />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Panel title="Mes informations" description="L’adresse e-mail se corrige auprès de l’administration de l’académie.">
          <PhotoForm profile={profile} onSaved={reload} />
          <NameForm firstName={user.firstName ?? ''} lastName={user.lastName ?? ''} onSaved={reload} />
          <dl className="my-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Info label="Profil">{profile.title}</Info>
            <Info label="Adresse e-mail" wide>
              {user.email}
            </Info>
          </dl>
          <PhoneForm current={user.phone ?? ''} onSaved={reload} />
        </Panel>
        <Panel title="Mot de passe" description="Vos autres sessions ouvertes seront fermées après le changement.">
          <PasswordForm />
        </Panel>
        {user.kind === 'student' && <MyDocuments />}
      </div>
    </div>
  )
}

/** Documents que l'académie a partagés avec l'apprenant ; rien ne s'affiche tant qu'il n'y en a pas. */
function MyDocuments() {
  const documents = useAsync(getMyDocuments, 'profile:documents')
  const { download, pending } = useDownload()
  if (!documents.data?.length) return null
  return (
    <Panel
      title="Mes documents"

      className="lg:col-span-2"
      id="my-documents"
    >
      <ul className="flex flex-col divide-y divide-line">
        {documents.data.map((document) => (
          <li key={document.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
            <span className="flex min-w-0 flex-col">
              <span className="text-small font-semibold text-text">{document.title}</span>
              <span className="text-caption text-muted">
                {DOCUMENT_KINDS[document.kind]} · {document.fileType}
              </span>
            </span>
            <Button
              size="sm"
              variant="secondary"
              icon={FileDown}
              iconPosition="left"
              loading={pending === document.id}
              disabled={pending === document.id}
              onClick={() => download(document.id, () => downloadDocument(document))}
            >
              Télécharger
            </Button>
          </li>
        ))}
      </ul>
    </Panel>
  )
}

function Info({ label, wide = false, children }) {
  return (
    <div className={wide ? 'flex flex-col gap-0.5 sm:col-span-2' : 'flex flex-col gap-0.5'}>
      <dt className="text-caption text-muted">{label}</dt>
      <dd className="text-small font-semibold break-words text-text">{children}</dd>
    </div>
  )
}

/** Nom et prénom : le changement est journalisé ; une attestation déjà délivrée garde le nom imprimé. */
function NameForm({ firstName, lastName, onSaved }) {
  const initialValues = useMemo(() => ({ firstName, lastName }), [firstName, lastName])
  const { field, values, handleSubmit, status, submitError } = useForm({
    initialValues,
    schema: NAME_SCHEMA,
    onSubmit: async (submitted) => {
      await updateMyName({ firstName: tidy(submitted.firstName), lastName: tidy(submitted.lastName) })
      await onSaved()
    },
  })
  const unchanged = tidy(values.firstName) === firstName && tidy(values.lastName) === lastName

  return (
    <form noValidate onSubmit={handleSubmit} aria-label="Mon nom" className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <TextField label="Prénom" autoComplete="given-name" required {...field('firstName')} />
        <TextField label="Nom" autoComplete="family-name" required {...field('lastName')} />
      </div>
      <p className="text-caption text-muted">Une attestation déjà délivrée conserve le nom imprimé à sa délivrance.</p>
      {status === 'success' && unchanged && (
        <p role="status" className="text-small font-semibold text-success">
          Nom enregistré.
        </p>
      )}
      {status === 'error' && submitError && (
        <Alert tone="error" title="Enregistrement impossible">
          {submitError}
        </Alert>
      )}
      <Button
        type="submit"
        variant="secondary"
        icon={status === 'submitting' ? undefined : UserPen}
        iconPosition="left"
        loading={status === 'submitting'}
        disabled={status === 'submitting' || unchanged}
        className="self-start"
      >
        Enregistrer le nom
      </Button>
    </form>
  )
}

function PhoneForm({ current, onSaved }) {
  const initialValues = useMemo(() => ({ phone: current }), [current])
  const { field, values, handleSubmit, status, submitError } = useForm({
    initialValues,
    schema: PHONE_SCHEMA,
    onSubmit: async ({ phone: value }) => {
      await updateMyPhone(value.trim())
      await onSaved()
    },
  })
  const unchanged = values.phone.trim() === current

  return (
    <form noValidate onSubmit={handleSubmit} aria-label="Mon téléphone" className="flex flex-col gap-4 border-t border-line pt-5">
      <TextField
        label="Téléphone"
        type="tel"
        autoComplete="tel"
        inputMode="tel"
        hint="Utilisé par l’académie pour vous joindre. Laissez vide pour le retirer."
        {...field('phone')}
      />
      {status === 'success' && unchanged && (
        <p role="status" className="text-small font-semibold text-success">
          Téléphone enregistré.
        </p>
      )}
      {status === 'error' && submitError && (
        <Alert tone="error" title="Enregistrement impossible">
          {submitError}
        </Alert>
      )}
      <Button
        type="submit"
        variant="secondary"
        icon={status === 'submitting' ? undefined : Phone}
        iconPosition="left"
        loading={status === 'submitting'}
        disabled={status === 'submitting' || unchanged}
        className="self-start"
      >
        Enregistrer le téléphone
      </Button>
    </form>
  )
}

function PasswordForm() {
  const { field, handleSubmit, status, submitError, reset } = useForm({
    initialValues: PASSWORD_VALUES,
    schema: PASSWORD_SCHEMA,
    onSubmit: ({ currentPassword, newPassword }) => changePassword({ currentPassword, newPassword }),
  })

  if (status === 'success') {
    return (
      <div role="status" className="flex flex-col items-start gap-4">
        <Alert tone="success" title="Mot de passe modifié">
          Votre session reste ouverte sur cet appareil ; les autres ont été fermées.
        </Alert>
        <Button variant="ghost" icon={KeyRound} iconPosition="left" onClick={reset}>
          Changer de nouveau
        </Button>
      </div>
    )
  }

  return (
    <form noValidate onSubmit={handleSubmit} aria-label="Changer mon mot de passe" className="flex flex-col gap-4">
      <PasswordField label="Mot de passe actuel" required autoComplete="current-password" {...field('currentPassword')} />
      <PasswordField
        label="Nouveau mot de passe"
        required
        autoComplete="new-password"
        hint="Au moins 10 caractères, ni trop courant ni trop proche de votre nom ou de votre e-mail."
        {...field('newPassword')}
      />
      <PasswordField label="Confirmation" required autoComplete="new-password" {...field('confirmation')} />
      {status === 'error' && submitError && (
        <Alert tone="error" title="Changement impossible">
          {submitError}
        </Alert>
      )}
      <Button
        type="submit"
        icon={Save}
        iconPosition="left"
        loading={status === 'submitting'}
        disabled={status === 'submitting'}
        className="self-start"
      >
        Changer le mot de passe
      </Button>
    </form>
  )
}

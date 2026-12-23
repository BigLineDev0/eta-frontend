import { Mail, Power, RotateCcw, UserCog, UserPlus } from 'lucide-react'
import { useState } from 'react'
import { Avatar } from '@/components/app/Avatar'
import { DataList } from '@/components/app/DataList'
import { Dialog } from '@/components/app/Dialog'
import { FilterTabs } from '@/components/app/FilterTabs'
import { useNotify } from '@/components/app/notifyContext'
import { Panel } from '@/components/app/Panel'
import { SpaceHeader } from '@/components/app/SpaceHeader'
import { StatusPill } from '@/components/app/StatusPill'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { SelectField, TextAreaField, TextField } from '@/components/ui/form/Inputs'
import { env } from '@/config/env'
import { formatRelativeDay } from '@/demo/time'
import { useAsync } from '@/hooks/useAsync'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { useSubmit } from '@/hooks/useSubmit'
import { CHANGEABLE_ROLES, CREATABLE_ROLES, changeRole, createAccount, listAccounts, setAccountActive } from '@/services/accountsService'
import PendingScreen from '../PendingScreen'
import { ActivationLinkDialog } from './ActivationLinkDialog'
import { ReasonDialog } from './TeamPaymentActions'
import { usePagedItems, useStaffAccess } from './teamHooks'
import { ActionError, FilterSelect, ListLoad, ListPager, SearchBox } from './teamLive'

/**
 * Comptes et accès (administrateur) : création des comptes de l'équipe et des formateurs, rôle, lien
 * d'activation, désactivation. Aucun compte n'est supprimé. Les apprenants reçoivent leur compte à
 * l'inscription. Écran de l'espace réel seulement (absent du prototype).
 */
export default function TeamAccountsPage() {
  useDocumentMeta({ title: 'Comptes et accès · Espace équipe' })
  if (!env.liveSpaces) return <PendingScreen space="team" title="Comptes et accès" />
  return <LiveAccounts />
}

const ROLE_FILTERS = [
  { id: 'all', label: 'Tous' },
  { id: 'admin', label: 'Administrateurs' },
  { id: 'manager', label: 'Responsables' },
  { id: 'trainer', label: 'Formateurs' },
  { id: 'student', label: 'Apprenants' },
]

const STATUS_FILTERS = [
  { value: 'all', label: 'Tous les états' },
  { value: 'active', label: 'Actifs' },
  { value: 'pending', label: 'À activer' },
  { value: 'inactive', label: 'Désactivés' },
]

const ROLE_TONES = { admin: 'info', manager: 'accent', trainer: 'neutral', student: 'neutral' }

function accountState(account) {
  if (!account.isActive) return { tone: 'danger', label: 'Désactivé' }
  if (account.invitationPending) return { tone: 'warning', label: 'À activer' }
  return { tone: 'success', label: 'Actif' }
}

function LiveAccounts() {
  const notify = useNotify()
  const [role, setRole] = useState('all')
  const [status, setStatus] = useState('all')
  const [search, setSearch] = useState('')
  const [version, setVersion] = useState(0)
  const [creating, setCreating] = useState(false)
  const [action, setAction] = useState(null)
  const needle = useDebouncedValue(search.trim(), 300)
  const filters = { role, status, search: needle }
  const key = `accounts:${role}:${status}:${needle}:${version}`
  const query = useAsync(() => listAccounts(filters), key)
  const done = (message) => {
    setAction(null)
    setVersion((value) => value + 1)
    notify(message)
  }

  return (
    <div className="flex flex-col gap-6">
      <SpaceHeader
        title="Comptes et accès"
        actions={
          <Button icon={UserPlus} iconPosition="left" onClick={() => setCreating(true)}>
            Créer un compte
          </Button>
        }
      />

      <FilterTabs label="Rôle affiché" value={role} onChange={setRole} options={ROLE_FILTERS} />
      <div className="flex flex-col gap-3 sm:flex-row">
        <SearchBox
          id="accounts-search"
          label="Rechercher un compte"
          value={search}
          onChange={setSearch}
          placeholder="Nom, e-mail ou téléphone"
          className="sm:max-w-sm sm:flex-1"
        />
        <FilterSelect
          id="accounts-status"
          label="État du compte"
          value={status}
          onChange={setStatus}
          options={STATUS_FILTERS}
          className="sm:w-56"
        />
      </div>

      <ListLoad query={query}>
        {(first) => <AccountList key={key} first={first} filters={filters} onAction={(kind, account) => setAction({ kind, account })} />}
      </ListLoad>

      {creating && (
        <CreateAccountDialog
          onClose={() => setCreating(false)}
          onCreated={({ account, delivery }) => {
            setCreating(false)
            setVersion((value) => value + 1)
            notify(
              delivery === 'sent' ? `Compte créé. E-mail d’activation envoyé à ${account.email}.` : `Compte créé pour ${account.fullName}.`,
            )
            // E-mail parti : rien d'autre à faire. Sinon, l'administrateur transmet le lien.
            if (delivery !== 'sent') setAction({ kind: 'link', account, delivery })
          }}
        />
      )}
      {action?.kind === 'link' && (
        <ActivationLinkDialog
          account={action.account}
          delivery={action.delivery}
          intro={action.delivery ? 'Le compte est créé : il reste à l’activer.' : null}
          onClose={() => setAction(null)}
        />
      )}
      {action?.kind === 'role' && (
        <RoleDialog
          account={action.account}
          onClose={() => setAction(null)}
          onDone={(account) => done(`${account.fullName} : ${account.roleLabel.toLowerCase()}.`)}
        />
      )}
      {action?.kind === 'deactivate' && (
        <ReasonDialog
          title="Désactiver le compte"
          description={action.account.fullName}
          intro="La personne ne peut plus se connecter et ses sessions ouvertes sont fermées. Son historique est conservé ; le compte peut être réactivé."
          confirmLabel="Désactiver"
          icon={Power}
          onClose={() => setAction(null)}
          onConfirm={async (reason) => {
            const account = await setAccountActive(action.account.id, { active: false, reason })
            done(`Compte de ${account.fullName} désactivé.`)
          }}
        />
      )}
      {action?.kind === 'activate' && (
        <ReasonDialog
          title="Réactiver le compte"
          description={action.account.fullName}
          intro="La personne pourra de nouveau se connecter avec son mot de passe."
          confirmLabel="Réactiver"
          icon={RotateCcw}
          onClose={() => setAction(null)}
          onConfirm={async (reason) => {
            const account = await setAccountActive(action.account.id, { active: true, reason })
            done(`Compte de ${account.fullName} réactivé.`)
          }}
        />
      )}
    </div>
  )
}

function AccountList({ first, filters, onAction }) {
  const { user } = useStaffAccess()
  const list = usePagedItems(first, (pageNumber) => listAccounts({ ...filters, pageNumber }))
  return (
    <Panel flush id="accounts">
      <DataList
        inset
        caption="Comptes"
        rows={list.items}
        empty={<p className="p-5 text-small text-muted md:p-6">Aucun compte ne correspond à ces critères.</p>}
        columns={[
          {
            key: 'person',
            header: 'Personne',
            className: 'w-[34%]',
            render: (row) => (
              <span className="flex items-center gap-3">
                <Avatar name={row.fullName} photo={row.photo} size="sm" />
                <span className="flex min-w-0 flex-col">
                  <span className="font-semibold text-text">
                    {row.fullName}
                    {row.id === user?.id && <span className="font-normal text-muted"> (vous)</span>}
                  </span>
                  <span className="truncate text-caption text-muted">{row.email}</span>
                </span>
              </span>
            ),
          },
          {
            key: 'role',
            header: 'Rôle',
            render: (row) => <StatusPill tone={ROLE_TONES[row.role] ?? 'neutral'}>{row.roleLabel}</StatusPill>,
          },
          {
            key: 'state',
            header: 'État',
            render: (row) => {
              const state = accountState(row)
              return <StatusPill tone={state.tone}>{state.label}</StatusPill>
            },
          },
          {
            key: 'login',
            header: 'Dernière connexion',
            mobileLabel: 'Dernière connexion',
            render: (row) => <span className="text-muted">{row.lastLogin ? formatRelativeDay(row.lastLogin) : 'Jamais'}</span>,
          },
          {
            key: 'actions',
            header: <span className="sr-only">Actions</span>,
            className: 'text-right',
            render: (row) => <AccountActions account={row} self={row.id === user?.id} onAction={onAction} />,
          },
        ]}
      />
      <div className="px-5 pb-5 md:px-6 md:pb-6">
        <ListPager list={list} noun="comptes" />
      </div>
    </Panel>
  )
}

function AccountActions({ account, self, onAction }) {
  if (self) return null
  if (account.isTechnical) {
    return <span className="text-caption text-muted">Géré dans l’administration Django</span>
  }
  const changeable = CHANGEABLE_ROLES.some((item) => item.value === account.role)
  return (
    <span className="flex flex-wrap justify-end gap-2">
      {account.isActive && account.invitationPending && (
        <Button size="sm" variant="secondary" icon={Mail} iconPosition="left" onClick={() => onAction('link', account)}>
          Activer
        </Button>
      )}
      {account.isActive && changeable && (
        <Button size="sm" variant="ghost" icon={UserCog} iconPosition="left" onClick={() => onAction('role', account)}>
          Rôle
        </Button>
      )}
      {account.isActive ? (
        <Button size="sm" variant="ghost" icon={Power} iconPosition="left" onClick={() => onAction('deactivate', account)}>
          Désactiver
        </Button>
      ) : (
        <Button size="sm" variant="ghost" icon={RotateCcw} iconPosition="left" onClick={() => onAction('activate', account)}>
          Réactiver
        </Button>
      )}
    </span>
  )
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function CreateAccountDialog({ onClose, onCreated }) {
  const [values, setValues] = useState({ role: 'manager', firstName: '', lastName: '', email: '', phone: '' })
  const [errors, setErrors] = useState({})
  const { saving, failure, run } = useSubmit()
  const set = (name) => (event) => setValues((current) => ({ ...current, [name]: event.target.value }))
  const role = CREATABLE_ROLES.find((item) => item.value === values.role)

  const submit = (event) => {
    event.preventDefault()
    const next = {}
    if (!values.firstName.trim()) next.firstName = 'Indiquez le prénom.'
    if (!values.lastName.trim()) next.lastName = 'Indiquez le nom.'
    if (!EMAIL.test(values.email.trim())) next.email = 'Adresse e-mail invalide.'
    setErrors(next)
    if (Object.keys(next).length) return
    run(async () =>
      onCreated(
        await createAccount({
          role: values.role,
          firstName: values.firstName.trim(),
          lastName: values.lastName.trim(),
          email: values.email.trim(),
          phone: values.phone.trim(),
        }),
      ),
    )
  }

  return (
    <Dialog
      open
      side
      onClose={onClose}
      title="Créer un compte"
      description="Le compte est créé sans mot de passe : un e-mail d’activation permet à la personne de le choisir."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Annuler
          </Button>
          <Button type="submit" form="account-form" icon={UserPlus} iconPosition="left" loading={saving} disabled={saving}>
            Créer le compte
          </Button>
        </>
      }
    >
      <form id="account-form" noValidate onSubmit={submit} className="flex flex-col gap-5">
        <SelectField
          label="Rôle"
          required
          value={values.role}
          onChange={set('role')}
          options={CREATABLE_ROLES}
          placeholder={null}
          hint={role?.hint}
        />
        {values.role === 'admin' && (
          <Alert tone="warning" title="Tous les droits">
            Un administrateur gère les comptes, approuve les annulations et remboursements, et consulte le journal.
          </Alert>
        )}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <TextField
            label="Prénom"
            required
            autoComplete="off"
            value={values.firstName}
            onChange={set('firstName')}
            error={errors.firstName}
          />
          <TextField label="Nom" required autoComplete="off" value={values.lastName} onChange={set('lastName')} error={errors.lastName} />
        </div>
        <TextField
          label="E-mail"
          required
          type="email"
          autoComplete="off"
          value={values.email}
          onChange={set('email')}
          error={errors.email}
          hint="Sert d’identifiant de connexion."
        />
        <TextField
          label="Téléphone"
          type="tel"
          autoComplete="off"
          value={values.phone}
          onChange={set('phone')}
          hint="Facultatif. Exemple : +221 77 000 00 00."
        />
        <ActionError error={failure} />
      </form>
    </Dialog>
  )
}

function RoleDialog({ account, onClose, onDone }) {
  const [role, setRole] = useState(() => CHANGEABLE_ROLES.find((item) => item.value !== account.role).value)
  const [reason, setReason] = useState('')
  const { saving, failure, run } = useSubmit()
  const submit = (event) => {
    event.preventDefault()
    run(async () => onDone(await changeRole(account.id, { role, reason: reason.trim() })))
  }
  return (
    <Dialog
      open
      onClose={onClose}
      title="Changer le rôle"
      description={`${account.fullName} · aujourd’hui ${account.roleLabel.toLowerCase()}`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Annuler
          </Button>
          <Button
            type="submit"
            form="role-form"
            icon={UserCog}
            iconPosition="left"
            loading={saving}
            disabled={saving || role === account.role}
          >
            Enregistrer
          </Button>
        </>
      }
    >
      <form id="role-form" noValidate onSubmit={submit} className="flex flex-col gap-5">
        <SelectField
          label="Nouveau rôle"
          required
          value={role}
          onChange={(event) => setRole(event.target.value)}
          options={CHANGEABLE_ROLES}
          placeholder={null}
          hint={CHANGEABLE_ROLES.find((item) => item.value === role)?.hint}
        />
        <TextAreaField
          label="Motif"
          rows={3}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          hint="Facultatif, conservé au journal."
        />
        {account.role === 'trainer' && role !== 'trainer' && (
          <p className="text-caption text-muted">
            Retirez-le d’abord de ses sessions et de ses séances à venir. Son historique reste consultable.
          </p>
        )}
        {account.role !== 'trainer' && role === 'trainer' && (
          <p className="text-caption text-muted">Ses droits d’équipe sont retirés : il ouvrira l’espace formateur.</p>
        )}
        <ActionError error={failure} />
      </form>
    </Dialog>
  )
}

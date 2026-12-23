import { CircleCheck, Hand, Mail, Phone, UserRoundCog } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { DataList } from '@/components/app/DataList'
import { Dialog } from '@/components/app/Dialog'
import { FilterTabs } from '@/components/app/FilterTabs'
import { useNotify } from '@/components/app/notifyContext'
import { Panel } from '@/components/app/Panel'
import { ReadOnlyNote } from '@/components/app/ReadOnlyNote'
import { SpaceHeader } from '@/components/app/SpaceHeader'
import { StatTile } from '@/components/app/StatTile'
import { StatusPill } from '@/components/app/StatusPill'
import { ErrorState } from '@/components/common/StateViews'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { CheckboxField, SelectField, TextAreaField, TextField } from '@/components/ui/form/Inputs'
import {
  DELIVERY_MODES,
  labelOf,
  LEAD_ACTIVITY_KINDS,
  LEAD_CANCELLABLE,
  LEAD_DECIDABLE,
  LEAD_DECISIONS,
  LEAD_ENROLLABLE,
  LEAD_EXCHANGE_KINDS,
  LEAD_MANUAL_TRANSITIONS,
  LEAD_STATUSES,
  LEARNER_LEVELS,
  LEARNER_SITUATIONS,
  ORIGIN_CHANNELS,
} from '@/config/statusLabels'
import { formatDate, formatDayShort, formatRelativeDay, formatTime } from '@/demo/time'
import { useAsync } from '@/hooks/useAsync'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import {
  cancelLead,
  changeLeadStatus,
  decideLead,
  enrollLead,
  getConversionTargets,
  getLead,
  getLeadSummary,
  assignLead,
  listLeadOwners,
  listLeads,
  logLeadExchange,
} from '@/services/teamService'
import { SpaceLoad, SpaceLoading } from '../SpaceLoad'
import { usePagedItems, useStaffAccess } from './teamHooks'
import { Documents } from './DocumentsPanel'
import { ActionError, FilterSelect, ListLoad, ListPager, SearchBox } from './teamLive'

const CLOSED = ['refused', 'cancelled', 'converted']
const status = (code) => labelOf(LEAD_STATUSES, code)

export function LeadsHeader() {
  return <SpaceHeader title="Demandes et préinscriptions" />
}

/**
 * Espace réel : le responsable et l'administrateur traitent les demandes. La synthèse sans nom reste
 * prête pour un profil en consultation seule (aucun des quatre rôles actuels).
 */
export function LiveLeadsPage() {
  const { can } = useStaffAccess()
  return can('lead.view') ? <LeadsWorkspace can={can} /> : <LeadsSynthesis />
}

/** Synthèse sans données nominatives (permission `lead.stats`). */
function LeadsSynthesis() {
  const query = useAsync(getLeadSummary, 'leads:summary')
  return (
    <div className="flex flex-col gap-6">
      <LeadsHeader />
      <ReadOnlyNote>Synthèse : les demandes nominatives sont traitées par l’équipe admissions.</ReadOnlyNote>
      <SpaceLoad query={query}>
        {(summary) => (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <StatTile label="Demandes enregistrées" value={summary.total} emphasis />
            {Object.entries(LEAD_STATUSES).map(([code, item]) => (
              <StatTile key={code} label={item.label} value={summary.byStatus[code] ?? 0} />
            ))}
          </div>
        )}
      </SpaceLoad>
    </div>
  )
}

/** Filtre « Suivi par » : toutes, celles de la personne connectée, ou celles que personne ne suit. */
const OWNER_FILTERS = [
  { value: 'all', label: 'Tous les suivis' },
  { value: 'mine', label: 'Mes demandes' },
  { value: 'none', label: 'Non attribuées' },
]

function LeadsWorkspace({ can }) {
  const { user } = useStaffAccess()
  const [filter, setFilter] = useState('all')
  const [ownerFilter, setOwnerFilter] = useState('all')
  const owner = ownerFilter === 'mine' ? user?.id : ownerFilter === 'none' ? 'none' : undefined
  const [search, setSearch] = useState('')
  const needle = useDebouncedValue(search.trim(), 300)
  const [version, setVersion] = useState(0)
  // Fiche ouverte dans l'adresse (`?demande=`) : la recherche et les notifications peuvent y mener.
  const [searchParams, setSearchParams] = useSearchParams()
  const openId = Number(searchParams.get('demande')) || null
  const setOpenId = (id) => setSearchParams(id ? { demande: id } : {}, { replace: true, preventScrollReset: true })
  const withCounts = can('lead.stats')
  const summary = useAsync(
    () => (withCounts ? getLeadSummary({ owner }) : Promise.resolve(null)),
    `leads:summary:${ownerFilter}:${version}`,
  )
  const statusFilter = filter === 'all' ? undefined : filter
  const key = `leads:${filter}:${ownerFilter}:${needle}:${version}`
  const list = useAsync(() => listLeads({ status: statusFilter, search: needle, owner }), key)
  const acts = can('lead.update') || can('admission.decide') || can('lead.convert')

  const counts = summary.data?.byStatus
  const options = [
    { id: 'all', label: 'Toutes', count: summary.data?.total },
    ...Object.entries(LEAD_STATUSES)
      .filter(([code]) => !counts || counts[code] > 0 || code === filter)
      .map(([code, item]) => ({ id: code, label: item.label, count: counts?.[code] })),
  ]

  return (
    <div className="flex flex-col gap-6">
      <LeadsHeader />
      {!acts && <ReadOnlyNote />}

      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <FilterTabs label="Filtrer par statut" value={filter} onChange={setFilter} options={options} className="lg:max-w-[70%]" />
        <div className="flex flex-col gap-3 sm:flex-row lg:shrink-0">
          <FilterSelect
            id="lead-owner"
            label="Suivi par"
            value={ownerFilter}
            onChange={setOwnerFilter}
            options={OWNER_FILTERS}
            className="sm:w-48"
          />
          <SearchBox
            id="lead-search"
            label="Rechercher une demande"
            value={search}
            onChange={setSearch}
            placeholder="Nom, e-mail, téléphone, référence"
            className="sm:flex-1 lg:w-72"
          />
        </div>
      </div>

      <ListLoad query={list}>
        {(first) => (
          <LeadRows
            key={key}
            first={first}
            fetchPage={(pageNumber) => listLeads({ status: statusFilter, search: needle, owner, pageNumber })}
            filtered={Boolean(needle || statusFilter || owner)}
            onOpen={setOpenId}
          />
        )}
      </ListLoad>

      {openId && (
        <LeadDialog key={openId} id={openId} can={can} onClose={() => setOpenId(null)} onChanged={() => setVersion((value) => value + 1)} />
      )}
    </div>
  )
}

function LeadRows({ first, fetchPage, filtered, onOpen }) {
  const list = usePagedItems(first, fetchPage)
  return (
    <Panel>
      <DataList
        caption="Demandes"
        rows={list.items}
        empty={
          <p className="py-6 text-center text-small text-muted">
            {filtered ? 'Aucune demande ne correspond.' : 'Aucune demande enregistrée pour l’instant.'}
          </p>
        }
        columns={[
          {
            key: 'name',
            header: 'Demandeur',
            render: (row) => (
              <button type="button" onClick={() => onOpen(row.id)} className="flex min-w-0 flex-col rounded-sm text-left">
                <span className="font-semibold text-blue-800 hover:text-blue-600">{row.name}</span>
                <span className="block max-w-48 truncate text-caption text-muted tabular" title={row.phone || row.email || row.reference}>
                  {row.phone || row.email || row.reference}
                </span>
              </button>
            ),
          },
          {
            key: 'course',
            header: 'Formation visée',
            render: (row) => <span className="text-text">{row.course?.title ?? 'Non précisée'}</span>,
          },
          {
            key: 'channel',
            header: 'Origine',
            className: 'hidden lg:table-cell',
            render: (row) => <span className="text-muted">{ORIGIN_CHANNELS[row.channel] ?? '—'}</span>,
          },
          { key: 'date', header: 'Reçue', render: (row) => <span className="text-muted">{formatRelativeDay(row.createdAt)}</span> },
          {
            key: 'owner',
            header: 'Suivi par',
            className: 'hidden lg:table-cell',
            render: (row) => <span className="text-muted">{row.owner ?? 'Non attribuée'}</span>,
          },
          {
            key: 'status',
            header: 'Statut',
            render: (row) => <StatusPill tone={status(row.status).tone}>{status(row.status).label}</StatusPill>,
          },
        ]}
      />
      <ListPager list={list} noun="demandes" />
    </Panel>
  )
}

/* ---------- Fiche d'une demande ---------- */

function LeadDialog({ id, can, onClose, onChanged }) {
  const notify = useNotify()
  const query = useAsync(() => getLead(id), `lead:${id}`)
  const [fresh, setFresh] = useState(null)
  const lead = fresh ?? query.data

  const done = async (message) => {
    notify(message)
    onChanged()
    try {
      setFresh(await getLead(id))
    } catch {
      // La fiche affichée reste la précédente : l'action est enregistrée, la liste est rafraîchie.
    }
  }

  return (
    <Dialog
      side
      open
      onClose={onClose}
      title={lead?.name ?? 'Demande'}
      description={lead && `${lead.reference} · ${lead.course?.title ?? 'Formation non précisée'}`}
      footer={
        <Button variant="ghost" onClick={onClose}>
          Fermer
        </Button>
      }
    >
      {lead ? (
        <LeadFile lead={lead} can={can} onDone={done} />
      ) : query.isError ? (
        <ErrorState error={query.error} onRetry={query.retry} />
      ) : (
        <SpaceLoading />
      )}
    </Dialog>
  )
}

function Fact({ label, children }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-caption text-muted">{label}</dt>
      <dd className="text-small text-text">{children || '—'}</dd>
    </div>
  )
}

function activityTitle(activity) {
  if (activity.kind === 'status_change') {
    const to = status(activity.toStatus).label
    return activity.fromStatus ? `${status(activity.fromStatus).label} → ${to}` : `Statut : ${to}`
  }
  return [LEAD_ACTIVITY_KINDS[activity.kind] ?? activity.kind, activity.outcome].filter(Boolean).join(' · ')
}

function LeadFile({ lead, can, onDone }) {
  const pill = status(lead.status)
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <StatusPill tone={pill.tone}>{pill.label}</StatusPill>
        <span className="text-caption text-muted">Reçue le {formatDate(lead.createdAt)}</span>
      </div>

      <LeadOwner lead={lead} can={can} onDone={onDone} />

      {(lead.phone || lead.email) && (
        <div className="flex flex-wrap gap-2">
          {lead.phone && (
            <a
              href={`tel:${lead.phone.replace(/\s/g, '')}`}
              className="inline-flex items-center gap-2 rounded-md border border-line px-3 py-2 text-small font-semibold text-blue-800 hover:border-blue-200"
            >
              <Phone className="size-4" aria-hidden="true" />
              {lead.phone}
            </a>
          )}
          {lead.email && (
            <a
              href={`mailto:${lead.email}`}
              className="inline-flex min-w-0 items-center gap-2 rounded-md border border-line px-3 py-2 text-small font-semibold break-all text-blue-800 hover:border-blue-200"
            >
              <Mail className="size-4 shrink-0" aria-hidden="true" />
              {lead.email}
            </a>
          )}
        </div>
      )}

      {lead.possibleDuplicateOf && (
        <Alert tone="warning" title="Doublon possible">
          Une autre demande porte les mêmes coordonnées. Vérifiez avant de poursuivre.
        </Alert>
      )}

      <dl className="grid grid-cols-2 gap-4 rounded-lg bg-surface p-4">
        <Fact label="Origine">{ORIGIN_CHANNELS[lead.channel]}</Fact>
        <Fact label="Session souhaitée">{lead.preferredSession?.label}</Fact>
        <Fact label="Situation">{LEARNER_SITUATIONS[lead.situation]}</Fact>
        <Fact label="Niveau">{LEARNER_LEVELS[lead.level]}</Fact>
        <Fact label="Mode souhaité">{DELIVERY_MODES[lead.preferredMode]}</Fact>
        <Fact label="Prochaine relance">{lead.nextFollowUpAt && formatDate(lead.nextFollowUpAt)}</Fact>
      </dl>

      {lead.message && (
        <div className="flex flex-col gap-1.5">
          <p className="text-caption font-semibold text-muted">Message du demandeur</p>
          <p className="rounded-md bg-surface px-4 py-3 text-small whitespace-pre-line text-text">{lead.message}</p>
        </div>
      )}

      {lead.decisionComment && (
        <p className="rounded-lg border border-line px-4 py-3 text-small text-text">
          <span className="font-semibold">Décision</span>
          {lead.decidedBy && ` de ${lead.decidedBy}`}
          {lead.decidedAt && `, le ${formatDate(lead.decidedAt)}`} : {lead.decisionComment}
        </p>
      )}
      {lead.cancelReason && (
        <p className="rounded-lg border border-line px-4 py-3 text-small text-text">
          <span className="font-semibold">Motif d’annulation :</span> {lead.cancelReason}
        </p>
      )}
      {lead.status === 'converted' && (
        <Alert tone="success" title="Candidat inscrit">
          Son inscription et son échéancier se trouvent dans le dossier de l’apprenant.
        </Alert>
      )}

      {/* Après la conversion, les pièces sont dans le dossier de l'apprenant. */}
      {lead.status !== 'converted' && (
        <div className="flex flex-col gap-3">
          <p className="text-caption font-semibold text-muted">Pièces de la candidature</p>
          <Documents owner={{ lead: lead.id }} canEdit={can('lead.update')} />
        </div>
      )}

      <div className="flex flex-col gap-3">
        <p className="text-caption font-semibold text-muted">Historique</p>
        {lead.activities.length === 0 ? (
          <p className="text-small text-muted">Aucun échange consigné.</p>
        ) : (
          <ol className="flex flex-col gap-3 border-l border-line pl-4">
            {lead.activities.map((activity) => (
              <li key={activity.id} className="relative flex flex-col gap-0.5">
                <span
                  aria-hidden="true"
                  className="absolute top-1.5 -left-[21px] size-2.5 rounded-full border-2 border-white bg-blue-600"
                />
                <p className="text-caption text-muted">
                  {activity.author ?? (activity.kind === 'email' ? 'Plateforme' : 'Site / accueil')} · {formatDayShort(activity.at)},{' '}
                  {formatTime(activity.at)}
                </p>
                <p className="text-small font-semibold text-text">{activityTitle(activity)}</p>
                {activity.text && <p className="text-small text-text">{activity.text}</p>}
              </li>
            ))}
          </ol>
        )}
      </div>

      <LeadActions key={`${lead.status}-${lead.activities.length}`} lead={lead} can={can} onDone={onDone} />
    </div>
  )
}

/* ---------- Responsable du suivi (ADM-003) ---------- */

/**
 * Qui suit la demande. L'administrateur et le responsable peuvent la prendre en charge, l'attribuer à un
 * collègue ou la libérer, tant qu'elle n'est pas clôturée ; la personne désignée est notifiée.
 */
function LeadOwner({ lead, can, onDone }) {
  const { user } = useStaffAccess()
  const [choosing, setChoosing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [failure, setFailure] = useState(null)
  const editable = can('lead.update') && !CLOSED.includes(lead.status)
  const mine = lead.ownerId != null && lead.ownerId === user?.id

  const assign = async (ownerId, message) => {
    setSaving(true)
    setFailure(null)
    try {
      await assignLead(lead.id, ownerId)
      setChoosing(false)
      await onDone(message)
    } catch (error) {
      setFailure(error)
    } finally {
      setSaving(false)
    }
  }

  return (
    <section aria-labelledby="lead-owner-title" className="flex flex-col gap-3 rounded-lg border border-line p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <h3 id="lead-owner-title" className="text-caption text-muted">
            Responsable du suivi
          </h3>
          <p className="text-small font-semibold text-text">
            {lead.owner ? `${lead.owner}${mine ? ' (vous)' : ''}` : 'Personne pour l’instant'}
          </p>
        </div>
        {editable && !choosing && (
          <div className="flex flex-wrap gap-2">
            {!mine && (
              <Button
                size="sm"
                icon={Hand}
                iconPosition="left"
                loading={saving}
                onClick={() => assign(user.id, 'Vous suivez cette demande.')}
              >
                Prendre en charge
              </Button>
            )}
            <Button
              size="sm"
              variant="secondary"
              icon={UserRoundCog}
              iconPosition="left"
              disabled={saving}
              onClick={() => setChoosing(true)}
            >
              Attribuer
            </Button>
            {lead.owner && (
              <Button
                size="sm"
                variant="ghost"
                disabled={saving}
                onClick={() => assign(null, 'Demande libérée : plus personne ne la suit.')}
              >
                Libérer
              </Button>
            )}
          </div>
        )}
      </div>
      {choosing && <OwnerForm lead={lead} saving={saving} onCancel={() => setChoosing(false)} onAssign={assign} />}
      <ActionError error={failure} />
    </section>
  )
}

function OwnerForm({ lead, saving, onCancel, onAssign }) {
  const owners = useAsync(listLeadOwners, 'leads:owners')
  const [ownerId, setOwnerId] = useState(lead.ownerId ? String(lead.ownerId) : '')
  const [error, setError] = useState(null)
  const submit = (event) => {
    event.preventDefault()
    const person = owners.data?.find((item) => String(item.id) === ownerId)
    if (!person) return setError('Choisissez la personne qui suivra la demande.')
    if (person.id === lead.ownerId) return setError('Cette personne suit déjà la demande.')
    onAssign(person.id, `Demande attribuée à ${person.name}.`)
  }
  if (owners.isError) return <ErrorState error={owners.error} onRetry={owners.retry} />
  return (
    <form onSubmit={submit} className="flex flex-col gap-3 sm:flex-row sm:items-end" noValidate>
      <SelectField
        label="Attribuer à"
        className="sm:flex-1"
        value={ownerId}
        onChange={(event) => {
          setOwnerId(event.target.value)
          setError(null)
        }}
        placeholder={owners.data ? 'Choisir une personne' : 'Chargement…'}
        options={(owners.data ?? []).map((person) => ({ value: String(person.id), label: person.name }))}
        error={error}
        disabled={!owners.data}
      />
      <div className="flex gap-2">
        <Button type="submit" size="sm" loading={saving} disabled={!owners.data}>
          Attribuer
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={onCancel}>
          Annuler
        </Button>
      </div>
    </form>
  )
}

/* ---------- Actions selon les droits et le statut (le serveur revérifie tout) ---------- */

function LeadActions({ lead, can, onDone }) {
  const closed = CLOSED.includes(lead.status)
  const actions = [
    can('lead.update') && !closed && { id: 'exchange', label: 'Échange' },
    can('lead.update') && LEAD_MANUAL_TRANSITIONS[lead.status] && { id: 'status', label: 'Statut' },
    canEnroll(can) && LEAD_ENROLLABLE.includes(lead.status) && { id: 'enroll', label: 'Inscrire' },
    can('admission.decide') && LEAD_DECIDABLE.includes(lead.status) && { id: 'decision', label: 'Décision' },
    can('lead.update') && LEAD_CANCELLABLE.includes(lead.status) && { id: 'cancel', label: 'Annulation' },
  ].filter(Boolean)
  // Onglet ouvert d'emblée : l'étape attendue (inscription, décision) plutôt que la simple prise de notes.
  const [current, setCurrent] = useState((actions.find((action) => ['enroll', 'decision'].includes(action.id)) ?? actions[0])?.id)

  if (!actions.length) {
    return closed ? <ReadOnlyNote>Demande clôturée : son historique reste consultable.</ReadOnlyNote> : <ReadOnlyNote />
  }

  return (
    <section aria-labelledby="lead-actions-title" className="flex flex-col gap-4 border-t border-line pt-5">
      <h3 id="lead-actions-title" className="text-h4 font-semibold text-blue-800">
        Traiter la demande
      </h3>
      {actions.length > 1 && <FilterTabs label="Action" value={current} onChange={setCurrent} options={actions} />}
      {current === 'exchange' && <ExchangeForm lead={lead} onDone={onDone} />}
      {current === 'status' && <StatusForm lead={lead} onDone={onDone} />}
      {current === 'decision' && <DecisionForm lead={lead} onDone={onDone} />}
      {current === 'enroll' && <EnrollForm lead={lead} canForce={can('capacity.override')} onDone={onDone} />}
      {current === 'cancel' && <CancelForm lead={lead} onDone={onDone} />}
    </section>
  )
}

/** Formulaire d'action : validation locale, envoi, erreur du serveur affichée sans fermer la fiche. */
function ActionForm({ id, submitLabel, validate, onSubmit, children }) {
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const submit = async (event) => {
    event.preventDefault()
    if (validate && !validate()) return
    setSaving(true)
    setError(null)
    try {
      await onSubmit()
    } catch (failure) {
      setError(failure)
      setSaving(false)
    }
  }
  return (
    <form id={id} noValidate onSubmit={submit} className="flex flex-col gap-4">
      {children}
      <ActionError error={error} />
      <Button type="submit" className="self-start" disabled={saving}>
        {saving ? 'Enregistrement…' : submitLabel}
      </Button>
    </form>
  )
}

function ExchangeForm({ lead, onDone }) {
  const [kind, setKind] = useState('call')
  const [outcome, setOutcome] = useState('')
  const [text, setText] = useState('')
  const [errors, setErrors] = useState({})
  const validate = () => {
    const next = outcome.trim() || text.trim() ? {} : { text: 'Indiquez le résultat ou un compte rendu de l’échange.' }
    setErrors(next)
    return !next.text
  }
  return (
    <ActionForm
      id="lead-exchange"
      submitLabel="Consigner l’échange"
      validate={validate}
      onSubmit={async () => {
        await logLeadExchange(lead.id, { kind, outcome: outcome.trim(), text: text.trim() })
        await onDone('Échange consigné dans l’historique.')
      }}
    >
      <SelectField
        label="Type d’échange"
        required
        options={LEAD_EXCHANGE_KINDS.map((code) => ({ value: code, label: LEAD_ACTIVITY_KINDS[code] }))}
        value={kind}
        onChange={(event) => setKind(event.target.value)}
      />
      <TextField
        label="Résultat"
        value={outcome}
        onChange={(event) => setOutcome(event.target.value)}
        maxLength={160}
        hint="Par exemple : joint, messagerie, rappel demandé."
      />
      <TextAreaField label="Compte rendu" rows={3} value={text} onChange={(event) => setText(event.target.value)} error={errors.text} />
    </ActionForm>
  )
}

function StatusForm({ lead, onDone }) {
  const targets = LEAD_MANUAL_TRANSITIONS[lead.status] ?? []
  const [target, setTarget] = useState(targets[0] ?? '')
  const [comment, setComment] = useState('')
  return (
    <ActionForm
      id="lead-status"
      submitLabel="Changer le statut"
      onSubmit={async () => {
        await changeLeadStatus(lead.id, { status: target, comment: comment.trim() })
        await onDone(`Demande passée à « ${status(target).label} ».`)
      }}
    >
      <SelectField
        label="Nouveau statut"
        required
        options={targets.map((code) => ({ value: code, label: status(code).label }))}
        value={target}
        onChange={(event) => setTarget(event.target.value)}
      />
      <TextAreaField label="Commentaire" rows={2} value={comment} onChange={(event) => setComment(event.target.value)} />
    </ActionForm>
  )
}

function DecisionForm({ lead, onDone }) {
  const [decision, setDecision] = useState('')
  const [comment, setComment] = useState('')
  const [errors, setErrors] = useState({})
  const needsComment = decision === 'refused' || decision === 'waiting'
  const validate = () => {
    const next = {}
    if (!decision) next.decision = 'Choisissez une décision.'
    if (needsComment && comment.trim().length < 6) next.comment = 'Motivez la décision en une phrase.'
    setErrors(next)
    return Object.keys(next).length === 0
  }
  return (
    <ActionForm
      id="lead-decision"
      submitLabel="Enregistrer la décision"
      validate={validate}
      onSubmit={async () => {
        await decideLead(lead.id, { decision, comment: comment.trim() })
        await onDone(`Décision enregistrée : ${status(decision).label.toLowerCase()}.`)
      }}
    >
      <SelectField
        label="Décision"
        required
        options={LEAD_DECISIONS}
        value={decision}
        onChange={(event) => setDecision(event.target.value)}
        error={errors.decision}
        hint="Pour accepter et inscrire en une fois, utilisez l’onglet « Inscrire »."
      />
      <TextAreaField
        label="Commentaire"
        required={needsComment}
        rows={3}
        value={comment}
        onChange={(event) => setComment(event.target.value)}
        error={errors.comment}
      />
    </ActionForm>
  )
}

/** Inscrire suppose les trois droits : décider, créer l'inscription et la confirmer. */
const canEnroll = (can) => can('admission.decide') && can('lead.convert') && can('enrollment.confirm')

function EnrollForm({ lead, canForce, onDone }) {
  const targets = useAsync(() => getConversionTargets(lead.course?.id), `lead:${lead.id}:targets`)
  return (
    <SpaceLoad query={targets}>
      {(sessions) =>
        sessions.length === 0 ? (
          <Alert tone="info" title="Aucune session ouverte">
            Aucune session publiée ou en cours pour cette formation : l’inscription sera possible dès qu’une session sera publiée.
          </Alert>
        ) : (
          <EnrollFields lead={lead} sessions={sessions} canForce={canForce} onDone={onDone} />
        )
      }
    </SpaceLoad>
  )
}

const ENROLL_EFFECTS = [
  'Crée le compte et le dossier de l’apprenant.',
  'Confirme l’inscription et génère l’échéancier selon les conditions de la session.',
  'Envoie l’e-mail d’activation et la confirmation d’inscription.',
]

function EnrollFields({ lead, sessions, canForce, onDone }) {
  const preferred = sessions.find((session) => session.id === lead.preferredSession?.id)
  const [sessionId, setSessionId] = useState(String((preferred ?? sessions[0]).id))
  const [comment, setComment] = useState('')
  const [force, setForce] = useState(false)
  const [reason, setReason] = useState('')
  const [errors, setErrors] = useState({})
  const validate = () => {
    const next = force && reason.trim().length < 6 ? { reason: 'Motivez le dépassement de capacité.' } : {}
    setErrors(next)
    return !next.reason
  }
  return (
    <ActionForm
      id="lead-enroll"
      submitLabel={lead.status === 'accepted' ? 'Inscrire' : 'Accepter et inscrire'}
      validate={validate}
      onSubmit={async () => {
        await enrollLead(lead.id, { session: Number(sessionId), comment: comment.trim(), forceCapacity: force, reason: reason.trim() })
        await onDone(`Inscription confirmée pour ${lead.name} : échéancier généré.`)
      }}
    >
      <ul className="flex flex-col gap-1.5 rounded-lg bg-surface px-4 py-3">
        {ENROLL_EFFECTS.map((effect) => (
          <li key={effect} className="flex items-start gap-2 text-small text-text">
            <CircleCheck className="mt-0.5 size-4 shrink-0 text-blue-600" aria-hidden="true" />
            {effect}
          </li>
        ))}
      </ul>
      <SelectField
        label="Session"
        required
        options={sessions.map((item) => ({ value: String(item.id), label: `${item.label} · ${formatDate(item.start)}` }))}
        value={sessionId}
        onChange={(event) => setSessionId(event.target.value)}
        hint="Aucun paiement n’est exigé à cette étape."
      />
      {lead.status !== 'accepted' && (
        <TextAreaField
          label="Commentaire de la décision"
          rows={2}
          value={comment}
          onChange={(event) => setComment(event.target.value)}
          hint="Facultatif, conservé dans l’historique."
        />
      )}
      {canForce && (
        <CheckboxField
          label="Dépasser la capacité si la session est complète"
          checked={force}
          onChange={(event) => setForce(event.target.checked)}
        />
      )}
      {force && (
        <TextAreaField
          label="Motif du dépassement"
          required
          rows={2}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          error={errors.reason}
        />
      )}
    </ActionForm>
  )
}

function CancelForm({ lead, onDone }) {
  const [reason, setReason] = useState('')
  const [errors, setErrors] = useState({})
  const validate = () => {
    const next = reason.trim().length < 6 ? { reason: 'Indiquez le motif en une phrase.' } : {}
    setErrors(next)
    return !next.reason
  }
  return (
    <ActionForm
      id="lead-cancel"
      submitLabel="Annuler la demande"
      validate={validate}
      onSubmit={async () => {
        await cancelLead(lead.id, reason.trim())
        await onDone('Demande annulée : son historique est conservé.')
      }}
    >
      <TextAreaField
        label="Motif d’annulation"
        required
        rows={3}
        value={reason}
        onChange={(event) => setReason(event.target.value)}
        error={errors.reason}
        hint="Par exemple : le demandeur renonce, projet reporté."
      />
    </ActionForm>
  )
}

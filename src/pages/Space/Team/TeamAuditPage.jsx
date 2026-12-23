import { useState } from 'react'
import { DataList } from '@/components/app/DataList'
import { Dialog } from '@/components/app/Dialog'
import { Panel } from '@/components/app/Panel'
import { SpaceHeader } from '@/components/app/SpaceHeader'
import { Button } from '@/components/ui/Button'
import { TextField } from '@/components/ui/form/Inputs'
import { AUDIT_ACTIONS, AUDIT_DOMAINS, AUDIT_FIELDS } from '@/config/auditLabels'
import { env } from '@/config/env'
import {
  ALERT_STATES,
  COHORT_STATUSES,
  COURSE_STATUSES,
  ENROLLMENT_STATUSES,
  LEAD_STATUSES,
  PAYMENT_STATUSES,
  SEANCE_STATUSES,
  SESSION_STATUSES,
} from '@/config/statusLabels'
import { formatDateShort, formatTime } from '@/demo/time'
import { useAsync } from '@/hooks/useAsync'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { ROLE_LABELS } from '@/services/accountsService'
import { listAuditEntries } from '@/services/administrationService'
import PendingScreen from '../PendingScreen'
import { usePagedItems } from './teamHooks'
import { FilterSelect, ListLoad, ListPager, SearchBox } from './teamLive'

/**
 * Journal des opérations sensibles (administrateur), en lecture seule : le serveur refuse toute
 * modification ou suppression. Écran de l'espace réel seulement.
 */
export default function TeamAuditPage() {
  useDocumentMeta({ title: 'Journal · Espace équipe' })
  if (!env.liveSpaces) return <PendingScreen space="team" title="Journal" />
  return <AuditWorkspace />
}

const dayOf = (value) => (value ? new Date(`${value}T00:00:00`) : null)

function AuditWorkspace() {
  const [domain, setDomain] = useState('')
  const [search, setSearch] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [opened, setOpened] = useState(null)
  const needle = useDebouncedValue(search.trim(), 300)
  const filters = { domain, search: needle, from: dayOf(from), to: dayOf(to) }
  const key = `audit:${domain}:${needle}:${from}:${to}`
  const query = useAsync(() => listAuditEntries(filters), key)

  return (
    <div className="flex flex-col gap-6">
      <SpaceHeader title="Journal" />
      <div className="grid grid-cols-1 items-end gap-3 md:grid-cols-2 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_170px_170px]">
        <SearchBox
          id="audit-search"
          label="Rechercher dans le journal"
          value={search}
          onChange={setSearch}
          placeholder="Personne, objet ou motif"
        />
        <FilterSelect id="audit-domain" label="Type d’opération" value={domain} onChange={setDomain} options={AUDIT_DOMAINS} />
        <TextField label="Du" type="date" value={from} max={to || undefined} onChange={(event) => setFrom(event.target.value)} />
        <TextField label="Au" type="date" value={to} min={from || undefined} onChange={(event) => setTo(event.target.value)} />
      </div>

      <ListLoad query={query}>{(first) => <AuditList key={key} first={first} filters={filters} onOpen={setOpened} />}</ListLoad>
      {opened && <EntryDialog entry={opened} onClose={() => setOpened(null)} />}
    </div>
  )
}

const actorOf = (entry) => entry.actor ?? 'Plateforme'
const hasDetail = (entry) => Object.keys(entry.before).length + Object.keys(entry.after).length > 0

function AuditList({ first, filters, onOpen }) {
  const list = usePagedItems(first, (pageNumber) => listAuditEntries({ ...filters, pageNumber }))
  return (
    <Panel flush id="audit">
      <DataList
        inset
        caption="Journal des opérations"
        rows={list.items}
        empty={<p className="p-5 text-small text-muted md:p-6">Aucune opération ne correspond à ces critères.</p>}
        columns={[
          {
            key: 'action',
            header: 'Opération',
            className: 'w-[34%]',
            render: (row) => (
              <span className="flex flex-col">
                <span className="font-semibold text-text">{AUDIT_ACTIONS[row.action] ?? row.action}</span>
                <span className="text-caption text-muted">{row.target}</span>
              </span>
            ),
          },
          { key: 'actor', header: 'Par', render: (row) => <span className="text-text">{actorOf(row)}</span> },
          {
            key: 'date',
            header: 'Date',
            render: (row) => (
              <span className="whitespace-nowrap text-muted tabular">
                {formatDateShort(row.at)} à {formatTime(row.at)}
              </span>
            ),
          },
          {
            key: 'reason',
            header: 'Motif',
            render: (row) => <span className="line-clamp-2 text-muted">{row.reason || '—'}</span>,
          },
          {
            key: 'detail',
            header: <span className="sr-only">Détail</span>,
            className: 'text-right',
            render: (row) =>
              hasDetail(row) || row.reason ? (
                <Button size="sm" variant="ghost" onClick={() => onOpen(row)}>
                  Détail
                </Button>
              ) : null,
          },
        ]}
      />
      <div className="px-5 pb-5 md:px-6 md:pb-6">
        <ListPager list={list} noun="opérations" />
      </div>
    </Panel>
  )
}

/** Statuts par famille d'opération : le journal conserve les codes du serveur. */
const STATUS_MAPS = {
  alert: ALERT_STATES,
  cohort: COHORT_STATUSES,
  course: COURSE_STATUSES,
  enrollment: ENROLLMENT_STATUSES,
  lead: LEAD_STATUSES,
  payment: PAYMENT_STATUSES,
  seance: SEANCE_STATUSES,
  session: SESSION_STATUSES,
}

function display(value, key, action) {
  if (value === null || value === undefined || value === '') return '—'
  if (typeof value === 'boolean') return value ? 'Oui' : 'Non'
  if (key === 'role') return ROLE_LABELS[value] ?? value
  if (['status', 'state', 'publicationStatus'].includes(key)) return STATUS_MAPS[action.split('.')[0]]?.[value]?.label ?? value
  if (Array.isArray(value)) return value.length ? value.map((item) => display(item, '', action)).join(' ; ') : '—'
  if (typeof value === 'object')
    return Object.entries(value)
      .map(([name, item]) => `${AUDIT_FIELDS[name] ?? name} : ${display(item, name, action)}`)
      .join(', ')
  return String(value)
}

function EntryDialog({ entry, onClose }) {
  const fields = [...new Set([...Object.keys(entry.before), ...Object.keys(entry.after)])]
  const withBefore = Object.keys(entry.before).length > 0
  return (
    <Dialog
      open
      side
      onClose={onClose}
      title={AUDIT_ACTIONS[entry.action] ?? entry.action}
      description={`${actorOf(entry)} · ${formatDateShort(entry.at)} à ${formatTime(entry.at)}`}
      footer={
        <Button variant="ghost" onClick={onClose}>
          Fermer
        </Button>
      }
    >
      <div className="flex flex-col gap-6">
        <dl className="flex flex-col gap-4 text-small">
          <div className="flex flex-col gap-0.5">
            <dt className="text-caption text-muted">Objet</dt>
            <dd className="font-medium text-text">{entry.target || '—'}</dd>
          </div>
          {entry.reason && (
            <div className="flex flex-col gap-0.5">
              <dt className="text-caption text-muted">Motif</dt>
              <dd className="whitespace-pre-line text-text">{entry.reason}</dd>
            </div>
          )}
        </dl>
        {fields.length > 0 && (
          <table className="w-full text-left text-small">
            <caption className="sr-only">Valeurs enregistrées</caption>
            <thead>
              <tr className="border-b border-line text-caption text-muted">
                <th scope="col" className="py-2 pr-4 font-medium">
                  Champ
                </th>
                {withBefore && (
                  <th scope="col" className="py-2 pr-4 font-medium">
                    Avant
                  </th>
                )}
                <th scope="col" className="py-2 font-medium">
                  {withBefore ? 'Après' : 'Valeur'}
                </th>
              </tr>
            </thead>
            <tbody>
              {fields.map((name) => (
                <tr key={name} className="border-b border-line align-top last:border-0">
                  <th scope="row" className="py-2.5 pr-4 font-medium text-text">
                    {AUDIT_FIELDS[name] ?? name}
                  </th>
                  {withBefore && <td className="py-2.5 pr-4 break-words text-muted">{display(entry.before[name], name, entry.action)}</td>}
                  <td className="py-2.5 break-words text-text">{display(entry.after[name], name, entry.action)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </Dialog>
  )
}

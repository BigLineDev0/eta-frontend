import { Phone, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { DataList } from '@/components/app/DataList'
import { Dialog } from '@/components/app/Dialog'
import { FilterTabs } from '@/components/app/FilterTabs'
import { ReadOnlyNote } from '@/components/app/ReadOnlyNote'
import { Panel } from '@/components/app/Panel'
import { SpaceHeader } from '@/components/app/SpaceHeader'
import { StatusPill } from '@/components/app/StatusPill'
import { Button } from '@/components/ui/Button'
import { controlClasses } from '@/components/ui/form/controlClasses'
import { SelectField, TextAreaField } from '@/components/ui/form/Inputs'
import { courseBySlug, LEAD_STATUSES } from '@/demo/fixtures'
import { authorName } from '@/demo/reducer'
import { personName } from '@/demo/selectors'
import { formatDayShort, formatRelativeDay, formatTime } from '@/demo/time'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { cn } from '@/utils/cn'
import { normalizeText } from '@/utils/format'
import { useTeamSpace } from './useTeamSpace'

const statusOf = (id) => LEAD_STATUSES.find((item) => item.id === id)

/** Fiche d'une demande : coordonnées, historique des échanges, changement de statut (ADM-002, ADM-003). */
function LeadDialog({ lead, editable, onClose, onSave }) {
  const [status, setStatus] = useState(lead?.status ?? '')
  const [note, setNote] = useState('')

  const submit = (event) => {
    event.preventDefault()
    onSave({ status, note: note.trim() })
  }

  return (
    <Dialog
      side
      open={Boolean(lead)}
      onClose={onClose}
      title={lead?.name}
      description={lead && `${courseBySlug(lead.courseSlug).title} · ${lead.channel}`}
      footer={
        editable && (
          <>
            <Button variant="ghost" onClick={onClose}>
              Fermer
            </Button>
            <Button type="submit" form="lead-form" disabled={status === lead?.status && !note.trim()}>
              Enregistrer
            </Button>
          </>
        )
      }
    >
      {lead && (
        <div className="flex flex-col gap-6">
          <a
            href={`tel:${lead.phone.replace(/\s/g, '')}`}
            className="inline-flex items-center gap-2 self-start rounded-md border border-line px-3 py-2 text-small font-semibold text-blue-800 hover:border-blue-200"
          >
            <Phone className="size-4" aria-hidden="true" />
            {lead.phone}
          </a>
          <div className="flex flex-col gap-3">
            <p className="text-caption font-semibold text-muted">Historique</p>
            <ol className="flex flex-col gap-3 border-l border-line pl-4">
              {lead.history.map((entry, index) => (
                <li key={`${entry.at.getTime()}-${index}`} className="relative flex flex-col gap-0.5">
                  <span
                    aria-hidden="true"
                    className="absolute top-1.5 -left-[21px] size-2.5 rounded-full border-2 border-white bg-blue-600"
                  />
                  <p className="text-caption text-muted">
                    {entry.by ? authorName(entry.by) : 'Site / accueil'} · {formatDayShort(entry.at)}, {formatTime(entry.at)}
                  </p>
                  <p className="text-small text-text">{entry.text}</p>
                </li>
              ))}
            </ol>
          </div>
          {editable ? (
            <form id="lead-form" noValidate onSubmit={submit} className="flex flex-col gap-5 border-t border-line pt-5">
              <SelectField
                label="Statut"
                options={LEAD_STATUSES.map((item) => ({ value: item.id, label: item.label }))}
                value={status}
                onChange={(event) => setStatus(event.target.value)}
              />
              <TextAreaField
                label="Compte rendu d’échange"
                rows={3}
                value={note}
                onChange={(event) => setNote(event.target.value)}
                hint="Appel, message, rendez-vous ou relance prévue."
              />
            </form>
          ) : (
            <ReadOnlyNote />
          )}
        </div>
      )}
    </Dialog>
  )
}

export default function TeamLeadsPage() {
  useDocumentMeta({ title: 'Demandes · Espace équipe' })
  const { state, dispatch, notify, member, can } = useTeamSpace()
  const [filter, setFilter] = useState('all')
  const [query, setQuery] = useState('')
  const [openId, setOpenId] = useState(null)
  const editable = can('lead.update')

  const rows = useMemo(() => {
    const needle = normalizeText(query)
    return [...state.leads]
      .filter((lead) => filter === 'all' || lead.status === filter)
      .filter((lead) => !needle || normalizeText(`${lead.name} ${lead.phone} ${courseBySlug(lead.courseSlug).title}`).includes(needle))
      .sort((a, b) => b.createdAt - a.createdAt)
  }, [state.leads, filter, query])

  const options = [
    { id: 'all', label: 'Toutes', count: state.leads.length },
    ...LEAD_STATUSES.map((status) => ({
      id: status.id,
      label: status.label,
      count: state.leads.filter((lead) => lead.status === status.id).length,
    })).filter((option) => option.count > 0),
  ]
  const lead = state.leads.find((item) => item.id === openId)

  const save = ({ status, note }) => {
    dispatch({ type: 'lead/update', leadId: lead.id, status, statusLabel: statusOf(status).label.toLowerCase(), note, by: member.id })
    notify(`Demande de ${lead.name} mise à jour.`)
    setOpenId(null)
  }

  return (
    <div className="flex flex-col gap-6">
      <SpaceHeader
        eyebrow="Admissions"
        title="Demandes et préinscriptions"
        description="Chaque demande garde son origine, son statut et l’historique des échanges. Une préinscription n’est pas une inscription."
      />
      {!editable && <ReadOnlyNote />}

      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <FilterTabs label="Filtrer par statut" value={filter} onChange={setFilter} options={options} className="lg:max-w-[70%]" />
        <div className="relative lg:w-72">
          <label htmlFor="lead-search" className="sr-only">
            Rechercher une demande
          </label>
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input
            id="lead-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Nom, téléphone, formation"
            className={cn(controlClasses(false), 'h-10 pl-9')}
          />
        </div>
      </div>

      <Panel>
        <DataList
          caption="Demandes"
          rows={rows}
          empty={<p className="py-6 text-center text-small text-muted">Aucune demande ne correspond.</p>}
          columns={[
            {
              key: 'name',
              header: 'Demandeur',
              render: (row) => (
                <button type="button" onClick={() => setOpenId(row.id)} className="flex flex-col rounded-sm text-left">
                  <span className="font-semibold text-blue-800 hover:text-blue-600">{row.name}</span>
                  <span className="text-caption text-muted tabular">{row.phone}</span>
                </button>
              ),
            },
            {
              key: 'course',
              header: 'Formation visée',
              render: (row) => <span className="text-text">{courseBySlug(row.courseSlug).title}</span>,
            },
            { key: 'channel', header: 'Origine', render: (row) => <span className="text-muted">{row.channel}</span> },
            { key: 'date', header: 'Reçue', render: (row) => <span className="text-muted">{formatRelativeDay(row.createdAt)}</span> },
            {
              key: 'owner',
              header: 'Suivi par',
              render: (row) => <span className="text-muted">{row.ownerId ? personName(row.ownerId) : 'Non attribuée'}</span>,
            },
            {
              key: 'status',
              header: 'Statut',
              render: (row) => <StatusPill tone={statusOf(row.status).tone}>{statusOf(row.status).label}</StatusPill>,
            },
          ]}
        />
      </Panel>

      <LeadDialog key={openId ?? 'none'} lead={lead} editable={editable} onClose={() => setOpenId(null)} onSave={save} />
    </div>
  )
}

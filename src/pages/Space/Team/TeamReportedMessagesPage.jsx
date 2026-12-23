import { CheckCheck, Flag } from 'lucide-react'
import { useState } from 'react'
import { Dialog } from '@/components/app/Dialog'
import { useNotify } from '@/components/app/notifyContext'
import { Panel } from '@/components/app/Panel'
import { SpaceHeader } from '@/components/app/SpaceHeader'
import { StatusPill } from '@/components/app/StatusPill'
import { Button } from '@/components/ui/Button'
import { TextAreaField } from '@/components/ui/form/Inputs'
import { env } from '@/config/env'
import { useAsync } from '@/hooks/useAsync'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { useSubmit } from '@/hooks/useSubmit'
import { getThread, listReportedConversations, resolveReport } from '@/services/messagingService'
import { messageTime } from '../messageTime'
import PendingScreen from '../PendingScreen'
import { ActionError } from './teamLive'

/**
 * Conversations signalées (COM-006) : la pédagogie ne lit un fil apprenant–formateur qu'après un
 * signalement d'un participant. Chaque lecture est journalisée côté serveur ; on ne peut pas y écrire.
 */
export default function TeamReportedMessagesPage() {
  useDocumentMeta({ title: 'Messages signalés' })
  if (!env.liveSpaces) return <PendingScreen space="team" title="Messages signalés" />
  return <LiveReported />
}

function LiveReported() {
  const notify = useNotify()
  const [version, setVersion] = useState(0)
  const [reading, setReading] = useState(null)
  const reports = useAsync(listReportedConversations, `messages:reported:${version}`)
  return (
    <div className="flex flex-col gap-6">
      <SpaceHeader
        title="Messages signalés"
        description="Conversations entre apprenants et formateurs signalées par l’un des participants. Chaque lecture est inscrite au journal."
      />
      <Panel title="Signalements" description="Les signalements en cours apparaissent en premier.">
        {reports.isLoading && <p className="text-small text-muted">Chargement…</p>}
        {reports.isError && (
          <p role="alert" className="text-small text-danger">
            Signalements indisponibles pour le moment.
          </p>
        )}
        {reports.data && reports.data.length === 0 && <p className="text-small text-muted">Aucune conversation signalée.</p>}
        <ul className="flex flex-col divide-y divide-line">
          {(reports.data ?? []).map((report) => (
            <li key={report.id} className="flex flex-col gap-2 py-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex min-w-0 flex-col gap-1">
                <p className="text-small font-semibold text-text">
                  {report.student} ↔ {report.trainer}
                </p>
                <p className="text-caption text-muted">
                  {report.cohort} · signalée par {report.reportedBy}, {messageTime(report.reportedAt).toLowerCase()}
                </p>
                <p className="text-small text-text">« {report.reason} »</p>
                {report.resolvedAt && (
                  <p className="text-caption text-muted">
                    Traité par {report.resolvedBy}, {messageTime(report.resolvedAt).toLowerCase()}
                  </p>
                )}
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <StatusPill tone={report.resolvedAt ? 'neutral' : 'warning'}>{report.resolvedAt ? 'Traité' : 'À traiter'}</StatusPill>
                <Button size="sm" variant="secondary" onClick={() => setReading(report)}>
                  Lire
                </Button>
              </div>
            </li>
          ))}
        </ul>
      </Panel>
      {reading && (
        <ReportDialog
          report={reading}
          onClose={() => setReading(null)}
          onResolved={() => {
            setReading(null)
            setVersion((value) => value + 1)
            notify('Signalement marqué comme traité.')
          }}
        />
      )}
    </div>
  )
}

function ReportDialog({ report, onClose, onResolved }) {
  const thread = useAsync(() => getThread(report.id), `messages:moderate:${report.id}`)
  const [note, setNote] = useState('')
  const { saving, failure, run } = useSubmit()
  return (
    <Dialog
      open
      side
      onClose={onClose}
      title={`${report.student} ↔ ${report.trainer}`}
      description={`${report.cohort} · lecture journalisée`}
      footer={
        report.resolvedAt ? (
          <Button variant="ghost" onClick={onClose}>
            Fermer
          </Button>
        ) : (
          <>
            <Button variant="ghost" onClick={onClose}>
              Fermer
            </Button>
            <Button
              icon={CheckCheck}
              iconPosition="left"
              loading={saving}
              disabled={saving}
              onClick={() =>
                run(async () => {
                  await resolveReport(report.id, note.trim())
                  onResolved()
                })
              }
            >
              Marquer comme traité
            </Button>
          </>
        )
      }
    >
      <div className="flex flex-col gap-4">
        <p className="flex items-start gap-2 rounded-md border border-warning-line bg-warning-bg p-3 text-small text-text">
          <Flag className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden="true" />« {report.reason} » — {report.reportedBy}
        </p>
        {thread.isLoading && <p className="text-small text-muted">Chargement…</p>}
        {thread.isError && (
          <p role="alert" className="text-small text-danger">
            Conversation indisponible.
          </p>
        )}
        <ol className="flex flex-col gap-3">
          {(thread.data?.messages ?? []).map((message) => (
            <li key={message.id} className="flex flex-col gap-1 rounded-md border border-line p-3">
              <p className="text-caption text-muted">
                <span className="font-semibold text-text">{message.author}</span> · {messageTime(message.createdAt)}
              </p>
              <p className="text-small break-words whitespace-pre-line text-text">{message.body}</p>
            </li>
          ))}
        </ol>
        {!report.resolvedAt && (
          <TextAreaField
            label="Note de traitement"
            rows={2}
            maxLength={1000}
            hint="Facultative, inscrite au journal (par exemple l’entretien mené)."
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
        )}
        <ActionError error={failure} />
      </div>
    </Dialog>
  )
}

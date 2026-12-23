import { useState } from 'react'
import { DataList } from '@/components/app/DataList'
import { useNotify } from '@/components/app/notifyContext'
import { Panel } from '@/components/app/Panel'
import { Button } from '@/components/ui/Button'
import { formatDateShort } from '@/demo/time'
import { useAsync } from '@/hooks/useAsync'
import {
  decideCancellation,
  decideRefund,
  getCancellationRequests,
  getPaymentsToVerify,
  getRefundRequests,
  verifyPayment,
} from '@/services/teamService'
import { formatFcfa } from '@/utils/format'
import { ReasonDialog } from './TeamPaymentActions'
import { ListLoad } from './teamLive'

/**
 * Décisions financières en attente (FIN-007) :
 * - administration : demandes d'annulation et de remboursement à approuver ou refuser ;
 * - finances : paiements « à vérifier » (double contrôle, si l'académie l'a activé).
 * Le serveur refuse que le demandeur ou l'auteur de la saisie décide lui-même.
 */
export function FinanceApprovals({ canApprove, canVerify, version, onDecided }) {
  const notify = useNotify()
  const [dialog, setDialog] = useState(null)
  const query = useAsync(async () => {
    const [cancellations, refunds, toVerify] = await Promise.all([
      canApprove ? getCancellationRequests() : [],
      canApprove ? getRefundRequests() : [],
      canVerify ? getPaymentsToVerify() : [],
    ])
    return { cancellations, refunds, toVerify }
  }, `finance:approvals:${version}`)

  const decided = (message) => {
    setDialog(null)
    notify(message)
    onDecided()
  }

  return (
    <ListLoad query={query} rows={2}>
      {({ cancellations, refunds, toVerify }) => {
        const rows = [
          ...cancellations.map((payment) => ({
            id: `cancel-${payment.id}`,
            kind: 'cancel',
            item: payment,
            title: `Annulation : ${payment.reference}`,
            detail: `${payment.student} · ${formatFcfa(payment.amount)} le ${formatDateShort(payment.paidOn)}`,
            reason: payment.cancelRequest?.reason,
            by: payment.cancelRequest?.requestedBy,
          })),
          ...refunds.map((refund) => ({
            id: `refund-${refund.id}`,
            kind: 'refund',
            item: refund,
            title: `Remboursement : ${refund.payment}`,
            detail: `${formatFcfa(refund.amount)}${refund.method ? ` par ${refund.method}` : ''}`,
            reason: refund.reason,
            by: refund.requestedBy,
          })),
          ...toVerify.map((payment) => ({
            id: `verify-${payment.id}`,
            kind: 'verify',
            item: payment,
            title: `À vérifier : ${payment.reference}`,
            detail: `${payment.student} · ${formatFcfa(payment.amount)} le ${formatDateShort(payment.paidOn)} · ${payment.method}`,
            reason: payment.externalReference ? `Référence ${payment.externalReference}` : null,
            by: payment.recordedBy,
          })),
        ]
        if (rows.length === 0) return null
        return (
          <Panel
            title="Décisions en attente"
            description={`${rows.length} opération${rows.length > 1 ? 's' : ''} à examiner`}
            flush
            id="approvals"
          >
            <DataList
              caption="Décisions en attente"
              inset
              rows={rows}
              columns={[
                {
                  key: 'operation',
                  header: 'Opération',
                  render: (row) => (
                    <span className="flex flex-col">
                      <span className="font-semibold text-text">{row.title}</span>
                      <span className="text-caption text-muted">{row.detail}</span>
                    </span>
                  ),
                },
                {
                  key: 'reason',
                  header: 'Motif',
                  render: (row) => (
                    <span className="flex flex-col">
                      <span className="text-small text-text">{row.reason || '—'}</span>
                      {row.by && <span className="text-caption text-muted">par {row.by}</span>}
                    </span>
                  ),
                },
                {
                  key: 'action',
                  header: <span className="sr-only">Décision</span>,
                  mobileLabel: '',
                  render: (row) =>
                    row.kind === 'verify' ? (
                      <Button size="sm" onClick={() => setDialog({ ...row, approve: true })}>
                        Valider
                      </Button>
                    ) : (
                      <span className="flex flex-wrap gap-2">
                        <Button size="sm" onClick={() => setDialog({ ...row, approve: true })}>
                          Approuver
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => setDialog({ ...row, approve: false })}>
                          Refuser
                        </Button>
                      </span>
                    ),
                },
              ]}
            />
            {dialog && (
              <ReasonDialog
                title={dialogTitle(dialog)}
                description={dialog.detail}
                label={dialog.kind === 'verify' ? 'Commentaire de vérification' : 'Motif de la décision'}
                intro={dialogIntro(dialog)}
                confirmLabel={dialog.kind === 'verify' ? 'Valider et émettre le reçu' : dialog.approve ? 'Approuver' : 'Refuser'}
                onClose={() => setDialog(null)}
                onConfirm={async (reason) => {
                  if (dialog.kind === 'verify') {
                    const payment = await verifyPayment(dialog.item.id, reason)
                    decided(`Paiement validé : reçu ${payment.receipt} émis.`)
                  } else if (dialog.kind === 'cancel') {
                    await decideCancellation(dialog.item.id, { approve: dialog.approve, reason })
                    decided(
                      dialog.approve ? 'Annulation approuvée : le reçu porte la mention « Annulé ».' : 'Demande d’annulation refusée.',
                    )
                  } else {
                    await decideRefund(dialog.item.id, { approve: dialog.approve, reason })
                    decided(dialog.approve ? 'Remboursement approuvé : l’échéancier est mis à jour.' : 'Demande de remboursement refusée.')
                  }
                }}
              />
            )}
          </Panel>
        )
      }}
    </ListLoad>
  )
}

function dialogTitle(dialog) {
  if (dialog.kind === 'verify') return 'Valider le paiement ?'
  const what = dialog.kind === 'cancel' ? 'l’annulation' : 'le remboursement'
  return dialog.approve ? `Approuver ${what} ?` : `Refuser ${what} ?`
}

function dialogIntro(dialog) {
  if (dialog.kind === 'verify') return 'Vérifiez le montant et la référence avant de valider : le reçu est émis à la validation.'
  if (dialog.kind === 'cancel') {
    return dialog.approve
      ? 'Le paiement sera annulé ; le reçu restera consultable avec la mention « Annulé ».'
      : 'Le paiement reste valide.'
  }
  return dialog.approve
    ? 'Le montant sera retiré des échéances réglées, en commençant par la dernière, qui peut redevenir due.'
    : 'Le paiement reste intégralement imputé.'
}

import { LifeBuoy, ReceiptText } from 'lucide-react'
import { DataList } from '@/components/app/DataList'
import { Panel, PanelEmpty } from '@/components/app/Panel'
import { SpaceHeader } from '@/components/app/SpaceHeader'
import { StatusPill } from '@/components/app/StatusPill'
import { Button } from '@/components/ui/Button'
import { env } from '@/config/env'
import { ROUTES } from '@/config/routes'
import { INSTALLMENT_STATUSES, labelOf } from '@/config/statusLabels'
import { billingOf, BILLING_STATES } from '@/demo/selectors'
import { formatDateShort, formatRelativeDay } from '@/demo/time'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { useDownload } from '@/hooks/useDownload'
import { downloadMyReceipt, getMyBilling } from '@/services/learnerService'
import { formatFcfa } from '@/utils/format'
import { LearnerLoad } from './LearnerLoad'
import { useLearnerQuery } from './useLearnerQuery'
import { useLearnerSpace } from './useLearnerSpace'

export default function LearnerPaymentsPage() {
  useDocumentMeta({ title: 'Paiements · Espace apprenant' })
  return env.liveSpaces ? <LivePayments /> : <DemoPayments />
}

/** Prototype : échéancier d'exemple ; les reçus ne sont pas téléchargeables. */
function DemoPayments() {
  const { state, learner, course, notify } = useLearnerSpace()
  const billing = billingOf(state, learner.id)
  const withStatus = (item) => ({ ...item, status: BILLING_STATES[item.status] })
  return (
    <PaymentsView
      courseTitle={course.title}
      billing={{
        ...billing,
        next: billing.next && withStatus(billing.next),
        items: billing.items.map((item) => ({
          ...withStatus(item),
          receipts: item.payment ? [item.payment.receipt] : [],
        })),
      }}
      onReceipt={(receipt) => notify(`Reçu ${receipt} : document d’exemple, téléchargeable avec la plateforme.`)}
    />
  )
}

/** Espace réel : échéancier, soldes et statuts calculés par le serveur ; reçus en PDF. */
function LivePayments() {
  const query = useLearnerQuery('billing', async (enrollment) => ({ billing: await getMyBilling(enrollment) }))
  const { download, pending } = useDownload()
  return (
    <LearnerLoad query={query}>
      {({ enrollment, billing }) => {
        const installments = billing?.installments ?? []
        const next = installments.filter((item) => item.remaining > 0 && item.status !== 'waived').sort((a, b) => a.due - b.due)[0]
        return (
          <PaymentsView
            courseTitle={enrollment.course.title}
            billing={{
              remaining: billing?.balances.remaining ?? 0,
              paid: billing?.balances.collected ?? 0,
              expected: billing?.balances.totalPlanned ?? 0,
              pending: billing?.balances.pendingVerification ?? 0,
              next: next && {
                label: next.label,
                amount: next.remaining,
                due: next.due,
                status: labelOf(INSTALLMENT_STATUSES, next.status),
              },
              items: installments.map((item) => ({ ...item, status: labelOf(INSTALLMENT_STATUSES, item.status) })),
            }}
            onReceipt={(receipt) => download(receipt, () => downloadMyReceipt(receipt))}
            pendingReceipt={pending}
          />
        )
      }}
    </LearnerLoad>
  )
}

/**
 * `billing` : `remaining`, `paid`, `expected`, `pending` (montant en vérification), `next`, `items`
 * (`label`, `due`, `amount`, `status` { label, tone }, `receipts`). `onReceipt(numéro)` ouvre le reçu ;
 * `pendingReceipt` désigne celui en cours de téléchargement. Sans `onReceipt`, les numéros sont affichés seuls.
 */
function PaymentsView({ courseTitle, billing, onReceipt, pendingReceipt = null }) {
  const share = billing.expected > 0 ? billing.paid / billing.expected : 0
  return (
    <div className="flex flex-col gap-8">
      <SpaceHeader title="Paiements" meta={courseTitle} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section
          aria-labelledby="balance-title"
          className="flex flex-col gap-4 rounded-xl border border-line bg-white p-5 md:p-6 lg:col-span-2"
        >
          <h2 id="balance-title" className="text-h4 font-semibold text-blue-800">
            Reste à régler
          </h2>
          <p className="text-[2rem] leading-none font-semibold text-text tabular">{formatFcfa(billing.remaining)}</p>
          <div className="flex flex-col gap-2">
            <div
              className="h-2 overflow-hidden rounded-full bg-blue-100"
              role="meter"
              aria-label="Part réglée"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(share * 100)}
            >
              <div className="h-full rounded-full bg-blue-600" style={{ width: `${share * 100}%` }} />
            </div>
            <p className="text-caption text-muted">
              {formatFcfa(billing.paid)} réglés sur {formatFcfa(billing.expected)}
            </p>
            {billing.pending > 0 && (
              <p className="text-caption text-muted">{formatFcfa(billing.pending)} en cours de vérification par l’académie.</p>
            )}
          </div>
        </section>

        <Panel title="Prochaine échéance" id="next-due">
          {billing.next ? (
            <div className="flex flex-col gap-3">
              <p className="text-h3 font-semibold text-blue-800">{formatFcfa(billing.next.amount)}</p>
              <p className="text-small text-muted">
                {billing.next.label} · {formatRelativeDay(billing.next.due).toLowerCase()} ({formatDateShort(billing.next.due)})
              </p>
              <StatusPill tone={billing.next.status.tone} className="self-start">
                {billing.next.status.label}
              </StatusPill>
            </div>
          ) : (
            <p className="text-small text-muted">Votre formation est entièrement réglée.</p>
          )}
        </Panel>
      </div>

      <Panel title="Détail des échéances" id="schedule">
        <DataList
          caption="Échéancier"
          rows={billing.items}
          empty={<PanelEmpty>Aucun échéancier pour le moment : il est établi à la confirmation de votre inscription.</PanelEmpty>}
          columns={[
            { key: 'label', header: 'Échéance', render: (row) => <span className="font-semibold text-text">{row.label}</span> },
            { key: 'due', header: 'Date prévue', render: (row) => <span className="text-muted tabular">{formatDateShort(row.due)}</span> },
            { key: 'amount', header: 'Montant', render: (row) => <span className="text-text tabular">{formatFcfa(row.amount)}</span> },
            {
              key: 'status',
              header: 'Statut',
              render: (row) => <StatusPill tone={row.status.tone}>{row.status.label}</StatusPill>,
            },
            {
              key: 'receipt',
              header: 'Reçu',
              render: (row) =>
                row.receipts.length === 0 ? (
                  <span className="text-subtle">—</span>
                ) : (
                  <span className="flex flex-col gap-1">
                    {row.receipts.map((receipt) =>
                      onReceipt ? (
                        <button
                          key={receipt}
                          type="button"
                          onClick={() => onReceipt(receipt)}
                          disabled={pendingReceipt === receipt}
                          aria-busy={pendingReceipt === receipt}
                          aria-label={`Télécharger le reçu ${receipt} (PDF)`}
                          className="inline-flex items-center gap-1.5 rounded-sm text-small font-semibold text-blue-600 hover:text-blue-800 disabled:cursor-wait disabled:opacity-60"
                        >
                          <ReceiptText className="size-4" aria-hidden="true" />
                          {receipt}
                        </button>
                      ) : (
                        <span key={receipt} className="inline-flex items-center gap-1.5 text-small text-text tabular">
                          <ReceiptText className="size-4 text-blue-600" aria-hidden="true" />
                          {receipt}
                        </span>
                      ),
                    )}
                  </span>
                ),
            },
          ]}
        />
      </Panel>

      <Panel>
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <p className="flex gap-3 text-small text-muted">
            <LifeBuoy className="mt-0.5 size-5 shrink-0 text-blue-800" aria-hidden="true" />
            Une difficulté pour régler une échéance ? Prévenez l’équipe au plus tôt : un aménagement de l’échéancier peut être étudié.
          </p>
          <Button to={ROUTES.contact} variant="secondary" className="shrink-0">
            Contacter l’équipe
          </Button>
        </div>
      </Panel>
    </div>
  )
}

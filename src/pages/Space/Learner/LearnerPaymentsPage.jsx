import { LifeBuoy, ReceiptText } from 'lucide-react'
import { DataList } from '@/components/app/DataList'
import { Panel } from '@/components/app/Panel'
import { SpaceHeader } from '@/components/app/SpaceHeader'
import { StatusPill } from '@/components/app/StatusPill'
import { Button } from '@/components/ui/Button'
import { ROUTES } from '@/config/routes'
import { billingOf, BILLING_STATES } from '@/demo/selectors'
import { formatDateShort, formatRelativeDay } from '@/demo/time'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { formatFcfa } from '@/utils/format'
import { useLearnerSpace } from './useLearnerSpace'

export default function LearnerPaymentsPage() {
  useDocumentMeta({ title: 'Paiements · Espace apprenant' })
  const { state, learner, course, notify } = useLearnerSpace()
  const billing = billingOf(state, learner.id)

  return (
    <div className="flex flex-col gap-8">
      <SpaceHeader
        eyebrow="Paiements"
        title="Mon échéancier"
        description={`${course.title} : frais d’inscription puis mensualités, selon l’échéancier remis à l’inscription.`}
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <section
          aria-labelledby="balance-title"
          className="on-dark flex flex-col gap-5 rounded-xl bg-blue-900 p-6 text-white md:p-8 lg:col-span-2"
        >
          <p id="balance-title" className="text-small text-blue-200">
            Reste à régler
          </p>
          <p className="text-[3rem] leading-none font-semibold">{formatFcfa(billing.remaining)}</p>
          <div className="flex flex-col gap-2">
            <div
              className="h-2 overflow-hidden rounded-full bg-white/15"
              role="meter"
              aria-label="Part réglée"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round((billing.paid / billing.expected) * 100)}
            >
              <div className="h-full rounded-full bg-orange-500" style={{ width: `${(billing.paid / billing.expected) * 100}%` }} />
            </div>
            <p className="text-caption text-blue-200">
              {formatFcfa(billing.paid)} réglés sur {formatFcfa(billing.expected)}
            </p>
          </div>
        </section>

        <Panel title="Prochaine échéance" id="next-due">
          {billing.next ? (
            <div className="flex flex-col gap-3">
              <p className="text-h3 font-semibold text-blue-800">{formatFcfa(billing.next.amount)}</p>
              <p className="text-small text-muted">
                {billing.next.label} · {formatRelativeDay(billing.next.due).toLowerCase()} ({formatDateShort(billing.next.due)})
              </p>
              <StatusPill tone={BILLING_STATES[billing.next.status].tone} className="self-start">
                {BILLING_STATES[billing.next.status].label}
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
          columns={[
            { key: 'label', header: 'Échéance', render: (row) => <span className="font-semibold text-text">{row.label}</span> },
            { key: 'due', header: 'Date prévue', render: (row) => <span className="text-muted tabular">{formatDateShort(row.due)}</span> },
            { key: 'amount', header: 'Montant', render: (row) => <span className="text-text tabular">{formatFcfa(row.amount)}</span> },
            {
              key: 'status',
              header: 'Statut',
              render: (row) => <StatusPill tone={BILLING_STATES[row.status].tone}>{BILLING_STATES[row.status].label}</StatusPill>,
            },
            {
              key: 'receipt',
              header: 'Reçu',
              render: (row) =>
                row.payment ? (
                  <button
                    type="button"
                    onClick={() => notify(`Reçu ${row.payment.receipt} : document d’exemple, téléchargeable avec la plateforme.`)}
                    className="inline-flex items-center gap-1.5 rounded-sm text-small font-semibold text-blue-600 hover:text-blue-800"
                  >
                    <ReceiptText className="size-4" aria-hidden="true" />
                    {row.payment.receipt}
                  </button>
                ) : (
                  <span className="text-subtle">—</span>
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

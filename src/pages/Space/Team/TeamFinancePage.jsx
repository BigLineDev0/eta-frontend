import { Wallet } from 'lucide-react'
import { useMemo, useState } from 'react'
import { DataList } from '@/components/app/DataList'
import { PaymentDialog } from '@/components/app/dialogs/PaymentDialog'
import { FilterTabs } from '@/components/app/FilterTabs'
import { formatPercent } from '@/components/app/format'
import { Panel } from '@/components/app/Panel'
import { ReadOnlyNote } from '@/components/app/ReadOnlyNote'
import { StatTile } from '@/components/app/StatTile'
import { StatusPill } from '@/components/app/StatusPill'
import { Button } from '@/components/ui/Button'
import { env } from '@/config/env'
import { LEARNERS, PROMOTIONS } from '@/demo/fixtures'
import { authorName } from '@/demo/reducer'
import { financeSummary, lateItems, learnerById, promotionById } from '@/demo/selectors'
import { daysBetween, formatDateShort, TODAY } from '@/demo/time'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { formatFcfa } from '@/utils/format'
import { FinanceHeader, LiveFinancePage } from './TeamFinanceLive'
import { useTeamSpace } from './useTeamSpace'

export default function TeamFinancePage() {
  useDocumentMeta({ title: 'Finances · Espace équipe' })
  return env.liveSpaces ? <LiveFinancePage /> : <DemoFinancePage />
}

/** Prototype : paiements et échéanciers de démonstration. */
function DemoFinancePage() {
  const { state, dispatch, notify, member, can } = useTeamSpace()
  const [promotion, setPromotion] = useState('all')
  const [paying, setPaying] = useState(null)
  const canRecord = can('payment.record')

  const learnerIds = useMemo(
    () => (promotion === 'all' ? undefined : LEARNERS.filter((person) => person.promotionId === promotion).map((person) => person.id)),
    [promotion],
  )
  const keep = (id) => !learnerIds || learnerIds.includes(id)
  const summary = financeSummary(state, learnerIds)
  const late = lateItems(state).filter((item) => keep(item.learner.id))
  const journal = state.payments.filter((payment) => keep(payment.learnerId)).sort((a, b) => b.paidOn - a.paidOn)

  const save = ({ method, reference }) => {
    dispatch({
      type: 'payment/record',
      scheduleId: paying.id,
      learnerId: paying.learner.id,
      amount: paying.amount,
      method,
      reference,
      by: member.id,
    })
    notify(`Paiement enregistré pour ${paying.learner.name} : reçu émis.`)
    setPaying(null)
  }

  return (
    <div className="flex flex-col gap-6">
      <FinanceHeader />
      {!canRecord && <ReadOnlyNote>Consultation seule : l’enregistrement des paiements relève de la gestion financière.</ReadOnlyNote>}

      <FilterTabs
        label="Filtrer par session"
        value={promotion}
        onChange={setPromotion}
        options={[{ id: 'all', label: 'Toutes les sessions' }, ...PROMOTIONS.map((item) => ({ id: item.id, label: item.short }))]}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Encaissé" value={formatFcfa(summary.collected)} hint="Paiements enregistrés" />
        <StatTile label="Attendu à date" value={formatFcfa(summary.expected)} hint="Échéances passées ou du jour" />
        <StatTile
          label="En retard"
          value={formatFcfa(summary.lateAmount)}
          hint={`${summary.late.length} échéance${summary.late.length > 1 ? 's' : ''} à relancer`}
          emphasis={summary.late.length > 0}
        />
        <StatTile label="Taux de recouvrement" value={formatPercent(summary.recoveryRate)} hint="Part de l’attendu à date réglée" />
      </div>

      <Panel title="Échéances en retard" description="Hors interruptions confirmées" flush id="late">
        <DataList
          caption="Échéances en retard"
          inset
          rows={late}
          empty={<p className="p-6 text-small text-muted">Aucune échéance en retard.</p>}
          columns={[
            { key: 'learner', header: 'Apprenant', render: (row) => <span className="font-semibold text-text">{row.learner.name}</span> },
            {
              key: 'promotion',
              header: 'Session',
              render: (row) => <span className="text-muted">{promotionById(row.learner.promotionId).short}</span>,
              hideOnMobile: true,
            },
            { key: 'label', header: 'Échéance', render: (row) => row.label },
            { key: 'amount', header: 'Montant', render: (row) => <span className="font-semibold tabular">{formatFcfa(row.amount)}</span> },
            {
              key: 'delay',
              header: 'Retard',
              render: (row) => {
                const days = daysBetween(row.due, TODAY)
                return <StatusPill tone={days > 30 ? 'danger' : 'warning'}>{days} jours</StatusPill>
              },
            },
            ...(canRecord
              ? [
                  {
                    key: 'action',
                    header: <span className="sr-only">Action</span>,
                    mobileLabel: '',
                    render: (row) => (
                      <Button size="sm" variant="secondary" icon={Wallet} iconPosition="left" onClick={() => setPaying(row)}>
                        Encaisser
                      </Button>
                    ),
                  },
                ]
              : []),
          ]}
        />
      </Panel>

      <Panel title="Journal des paiements" description={`${journal.length} paiements enregistrés`} flush id="journal">
        <DataList
          caption="Journal des paiements"
          inset
          rows={journal.slice(0, 15)}
          columns={[
            { key: 'date', header: 'Date', render: (row) => <span className="text-muted tabular">{formatDateShort(row.paidOn)}</span> },
            {
              key: 'learner',
              header: 'Apprenant',
              render: (row) => <span className="font-semibold text-text">{learnerById(row.learnerId).name}</span>,
            },
            { key: 'amount', header: 'Montant', render: (row) => <span className="tabular">{formatFcfa(row.amount)}</span> },
            { key: 'method', header: 'Moyen', render: (row) => row.method },
            {
              key: 'receipt',
              header: 'Reçu',
              render: (row) => <span className="text-muted tabular">{row.receipt}</span>,
              hideOnMobile: true,
            },
            {
              key: 'by',
              header: 'Saisi par',
              render: (row) => <span className="text-muted">{authorName(row.recordedBy)}</span>,
              hideOnMobile: true,
            },
          ]}
        />
        {journal.length > 15 && (
          <p className="border-t border-line px-5 py-3 text-caption text-muted md:px-6">15 paiements les plus récents affichés.</p>
        )}
      </Panel>

      <PaymentDialog key={paying?.id ?? 'none'} item={paying} onClose={() => setPaying(null)} onSave={save} />
    </div>
  )
}

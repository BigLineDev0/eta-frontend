import { CircleCheckBig, Wallet } from 'lucide-react'
import { useState } from 'react'
import { Avatar } from '@/components/app/Avatar'
import { CounterStrip } from '@/components/app/CounterStrip'
import { DataList } from '@/components/app/DataList'
import { PaymentDialog } from '@/components/app/dialogs/PaymentDialog'
import { formatGrade, formatPercent } from '@/components/app/format'
import { ModuleTrack } from '@/components/app/ModuleTrack'
import { Panel, PanelEmpty } from '@/components/app/Panel'
import { SpaceHeader } from '@/components/app/SpaceHeader'
import { StatusPill } from '@/components/app/StatusPill'
import { Button } from '@/components/ui/Button'
import { env } from '@/config/env'
import { SPACE_ROUTES } from '@/config/routes'
import { LEAD_STATUSES, courseBySlug } from '@/demo/fixtures'
import {
  activePromotions,
  lateItems,
  learnerById,
  monthlyFinance,
  pendingRollCalls,
  personName,
  programProgress,
  promotionAttendanceRate,
  promotionAverage,
  promotionById,
  seancesOf,
  trainerById,
} from '@/demo/selectors'
import { daysBetween, formatDayLong, formatDayShort, formatRelativeDay, formatTime, sameDay, TODAY } from '@/demo/time'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { formatFcfa } from '@/utils/format'
import { LiveTeamHome, MonthPanel } from './TeamHomeLive'
import { useTeamSpace } from './useTeamSpace'

const plural = (count, word) => `${word}${count > 1 ? 's' : ''}`

function PedagogyHome() {
  const { state } = useTeamSpace()
  const promotions = activePromotions()
  const ids = promotions.map((promotion) => promotion.id)
  const rollCalls = pendingRollCalls(state, ids)
  const alerts = state.alerts.filter((alert) => alert.status !== 'cloturee')
  const toValidate = state.certificates.filter((item) => item.status === 'eligible')
  const today = seancesOf(state, ids).filter((seance) => sameDay(seance.start, TODAY))

  return (
    <>
      <SpaceHeader title="Tableau de bord" meta={`${formatDayLong(TODAY)} · ${promotions.length} sessions en cours`} />
      <CounterStrip
        items={[
          {
            to: SPACE_ROUTES.team.sessions,
            value: rollCalls.length,
            label: `${plural(rollCalls.length, 'appel')} non ${plural(rollCalls.length, 'saisi')}`,
          },
          { to: SPACE_ROUTES.team.followUp, value: alerts.length, label: `${plural(alerts.length, 'alerte')} à traiter` },
          { to: SPACE_ROUTES.team.certificates, value: toValidate.length, label: `${plural(toValidate.length, 'attestation')} à valider` },
        ]}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Panel
          title="Sessions en cours"
          className="lg:col-span-2"
          action={{ label: 'Sessions', to: SPACE_ROUTES.team.sessions }}
          id="promotions"
        >
          <DataList
            caption="Sessions en cours"
            rows={promotions}
            columns={[
              {
                key: 'name',
                header: 'Session',
                className: 'w-[38%]',
                render: (row) => (
                  <span className="flex flex-col gap-2">
                    <span className="font-semibold text-text">{row.short}</span>
                    <ModuleTrack modules={programProgress(row).modules} compact className="max-w-64" />
                  </span>
                ),
              },
              {
                key: 'trainer',
                header: 'Formateur',
                render: (row) => <span className="text-muted">{trainerById(row.trainerId).name}</span>,
              },
              {
                key: 'attendance',
                header: 'Assiduité',
                render: (row) => (
                  <span className="font-semibold text-text tabular">{formatPercent(promotionAttendanceRate(state, row.id))}</span>
                ),
              },
              {
                key: 'average',
                header: 'Moyenne',
                render: (row) => <span className="font-semibold text-text tabular">{formatGrade(promotionAverage(state, row.id))}</span>,
              },
            ]}
          />
        </Panel>

        <Panel title="Séances du jour" id="today">
          {today.length === 0 ? (
            <PanelEmpty>Aucune séance programmée aujourd’hui.</PanelEmpty>
          ) : (
            <ul className="flex flex-col divide-y divide-line">
              {today.map((seance) => (
                <li key={seance.id} className="flex gap-4 py-3 first:pt-0 last:pb-0">
                  <span className="w-14 shrink-0 text-small font-semibold text-blue-800 tabular">{formatTime(seance.start)}</span>
                  <span className="flex min-w-0 flex-col">
                    <span className="text-small font-medium text-text">{promotionById(seance.promotionId).short}</span>
                    <span className="text-caption text-muted">
                      {trainerById(promotionById(seance.promotionId).trainerId).name} · {seance.room}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Alertes à traiter" action={{ label: 'Suivi', to: SPACE_ROUTES.team.followUp }} id="alerts">
          {alerts.length === 0 ? (
            <PanelEmpty icon={CircleCheckBig}>Aucune alerte ouverte.</PanelEmpty>
          ) : (
            <ul className="flex flex-col divide-y divide-line">
              {alerts.map((alert) => (
                <li key={alert.id} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                  <Avatar name={learnerById(alert.learnerId).name} size="sm" />
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <p className="text-small font-semibold text-text">{learnerById(alert.learnerId).name}</p>
                    <p className="text-caption text-muted">{alert.signals[0]}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Appels non saisis" className="lg:col-span-2" id="rollcalls">
          {rollCalls.length === 0 ? (
            <PanelEmpty icon={CircleCheckBig}>Toutes les présences sont saisies.</PanelEmpty>
          ) : (
            <ul className="grid grid-cols-1 gap-x-8 gap-y-4 md:grid-cols-2">
              {rollCalls.map((seance) => (
                <li key={seance.id} className="flex flex-col gap-0.5">
                  <p className="text-small font-semibold text-text">
                    {promotionById(seance.promotionId).short} · {formatDayShort(seance.start)}
                  </p>
                  <p className="text-caption text-muted">
                    {trainerById(promotionById(seance.promotionId).trainerId).name} ·{' '}
                    {seance.start < TODAY ? formatRelativeDay(seance.start).toLowerCase() : 'aujourd’hui'}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </>
  )
}

function FinanceHome() {
  const { state, dispatch, notify, member } = useTeamSpace()
  const [paying, setPaying] = useState(null)
  const leads = state.leads.filter((lead) => ['nouvelle', 'a-contacter'].includes(lead.status))
  const late = lateItems(state)
  const month = monthlyFinance(state, { count: 1 })[0]
  const recent = state.payments.slice(0, 5)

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
    <>
      <SpaceHeader title="Tableau de bord" meta={formatDayLong(TODAY)} />
      <CounterStrip
        items={[
          { to: SPACE_ROUTES.team.leads, value: leads.length, label: `${plural(leads.length, 'demande')} à traiter` },
          { to: SPACE_ROUTES.team.finance, value: late.length, label: `${plural(late.length, 'échéance')} en retard` },
        ]}
      />
      <MonthPanel collected={month.collected} expected={month.expected} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Panel title="Demandes à traiter" action={{ label: 'Toutes les demandes', to: SPACE_ROUTES.team.leads }} id="leads">
          <ul className="flex flex-col divide-y divide-line">
            {leads.map((lead) => {
              const status = LEAD_STATUSES.find((item) => item.id === lead.status)
              return (
                <li key={lead.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3 first:pt-0 last:pb-0">
                  <div className="flex min-w-0 flex-1 flex-col">
                    <p className="text-small font-semibold text-text">{lead.name}</p>
                    <p className="truncate text-caption text-muted">
                      {courseBySlug(lead.courseSlug).title} · {lead.channel} · {formatRelativeDay(lead.createdAt).toLowerCase()}
                    </p>
                  </div>
                  <StatusPill tone={status.tone}>{status.label}</StatusPill>
                </li>
              )
            })}
          </ul>
        </Panel>

        <Panel title="Échéances en retard" id="late">
          {late.length === 0 ? (
            <PanelEmpty icon={CircleCheckBig}>Aucune échéance en retard.</PanelEmpty>
          ) : (
            <ul className="flex flex-col divide-y divide-line">
              {late.map((item) => (
                <li key={item.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3 first:pt-0 last:pb-0">
                  <div className="flex min-w-0 flex-1 flex-col">
                    <p className="text-small font-semibold text-text">{item.learner.name}</p>
                    <p className="text-caption text-muted">
                      {item.label} · {formatFcfa(item.amount)} · {daysBetween(item.due, TODAY)} jours de retard
                    </p>
                  </div>
                  <Button size="sm" variant="secondary" icon={Wallet} iconPosition="left" onClick={() => setPaying(item)}>
                    Encaisser
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel
          title="Derniers encaissements"
          className="lg:col-span-2"
          action={{ label: 'Journal complet', to: SPACE_ROUTES.team.finance }}
          id="payments"
        >
          <DataList
            caption="Derniers encaissements"
            rows={recent}
            columns={[
              {
                key: 'learner',
                header: 'Apprenant',
                render: (row) => <span className="font-semibold text-text">{personName(row.learnerId)}</span>,
              },
              { key: 'date', header: 'Date', render: (row) => <span className="text-muted tabular">{formatDayShort(row.paidOn)}</span> },
              { key: 'amount', header: 'Montant', render: (row) => <span className="text-text tabular">{formatFcfa(row.amount)}</span> },
              { key: 'method', header: 'Moyen', render: (row) => <span className="text-muted">{row.method}</span> },
              { key: 'receipt', header: 'Reçu', render: (row) => <span className="text-muted tabular">{row.receipt}</span> },
            ]}
          />
        </Panel>
      </div>

      <PaymentDialog key={paying?.id ?? 'none'} item={paying} onClose={() => setPaying(null)} onSave={save} />
    </>
  )
}

export default function TeamHomePage() {
  useDocumentMeta({ title: 'Tableau de bord · Espace équipe' })
  return env.liveSpaces ? <LiveTeamHome /> : <DemoTeamHome />
}

/** Prototype : accueil de démonstration selon le rôle (pédagogie ou finances). */
function DemoTeamHome() {
  const { role } = useTeamSpace()
  return <div className="flex flex-col gap-6">{role === 'finance' ? <FinanceHome /> : <PedagogyHome />}</div>
}

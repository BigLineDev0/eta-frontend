import { CircleCheckBig, Wallet } from 'lucide-react'
import { useState } from 'react'
import { Avatar } from '@/components/app/Avatar'
import { CollectionsChart, RateList } from '@/components/app/charts/DashboardCharts'
import { CounterStrip } from '@/components/app/CounterStrip'
import { DataList } from '@/components/app/DataList'
import { formatGrade } from '@/components/app/format'
import { ModuleTrack } from '@/components/app/ModuleTrack'
import { useNotify } from '@/components/app/notifyContext'
import { Panel, PanelEmpty } from '@/components/app/Panel'
import { SpaceHeader } from '@/components/app/SpaceHeader'
import { StatusPill } from '@/components/app/StatusPill'
import { Button } from '@/components/ui/Button'
import { SPACE_ROUTES } from '@/config/routes'
import { ALERT_STATES, labelOf, LEAD_STATUSES, ORIGIN_CHANNELS } from '@/config/statusLabels'
import { formatDayLong, formatDayShort, formatRelativeDay, formatTime, sameDay, startOfDay } from '@/demo/time'
import { useAsync } from '@/hooks/useAsync'
import {
  countCertificatesToValidate,
  getActiveCohortsOverview,
  getCollectionsTrend,
  getFinanceDetail,
  getFinanceSummary,
  getLeadsToHandle,
  getPedagogyCohortRates,
  getPendingRollCalls,
  getSeancesBetween,
  listOpenAlerts,
} from '@/services/teamService'
import { formatFcfa } from '@/utils/format'
import { SpaceLoad } from '../SpaceLoad'
import { LivePaymentDialog, PaymentsJournal } from './TeamFinanceLive'
import { useStaffAccess } from './teamHooks'

const plural = (count, word) => `${word}${count > 1 ? 's' : ''}`

/**
 * Accueil de l'équipe branché sur l'API : listes, compteurs et graphiques renvoyés par le serveur
 * (séances, appels non saisis, alertes, demandes, retards, tableaux de bord pédagogique et
 * financier, PIL-002). Rien n'est calculé ou estimé ici.
 */
export function LiveTeamHome() {
  const { can } = useStaffAccess()
  const pedagogy = can('attendance.view')
  const finance = can('finance.view')
  return (
    <div className="flex flex-col gap-6">
      {/* Responsable financier et pédagogique, administrateur : volet pédagogique puis volet finances. */}
      {pedagogy || !finance ? <PedagogyHome /> : <FinanceHome />}
    </div>
  )
}

/* ---------- Pédagogie, administration ---------- */

function PedagogyHome() {
  const { can } = useStaffAccess()
  const [today] = useState(() => new Date())
  const [version, setVersion] = useState(0)
  const query = useAsync(async () => {
    const [cohorts, seances, rollCalls, alerts, finance, rates] = await Promise.all([
      getActiveCohortsOverview({ withResults: can('grade.view') || can('grade.stats') }),
      getSeancesBetween(today, today),
      getPendingRollCalls(),
      can('alert.view') ? listOpenAlerts() : null,
      can('finance.view') ? loadFinanceDesk(can) : null,
      can('dashboard.pedagogy') ? getPedagogyCohortRates() : null,
    ])
    const certificates = can('certificate.view') ? await countCertificatesToValidate(cohorts.map((cohort) => cohort.id)) : null
    return { cohorts, seances, rollCalls, alerts, certificates, finance, rates }
  }, `team:home:pedagogy:${version}`)

  return (
    <SpaceLoad query={query}>
      {({ cohorts, seances, rollCalls, alerts, certificates, finance, rates }) => (
        <>
          <SpaceHeader title="Tableau de bord" meta={formatDayLong(today)} />
          <CounterStrip
            items={[
              {
                to: SPACE_ROUTES.team.sessions,
                value: rollCalls.length,
                label: `${plural(rollCalls.length, 'appel')} non ${plural(rollCalls.length, 'saisi')}`,
              },
              alerts && { to: SPACE_ROUTES.team.followUp, value: alerts.length, label: `${plural(alerts.length, 'alerte')} en cours` },
              certificates !== null && {
                to: SPACE_ROUTES.team.certificates,
                value: certificates,
                label: `${plural(certificates, 'attestation')} à valider`,
              },
              ...(finance ? financeCounters(finance) : []),
            ].filter(Boolean)}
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
                rows={cohorts}
                empty={<p className="text-small text-muted">Aucune session en cours.</p>}
                columns={[
                  {
                    key: 'name',
                    header: 'Session',
                    className: 'w-[38%]',
                    render: (row) => (
                      <span className="flex flex-col gap-2">
                        <span className="font-semibold text-text">{row.label}</span>
                        {row.modules.length > 0 && <ModuleTrack modules={row.modules} compact className="max-w-64" />}
                      </span>
                    ),
                  },
                  { key: 'trainer', header: 'Formateur', render: (row) => <span className="text-muted">{row.trainer ?? '—'}</span> },
                  {
                    key: 'students',
                    header: 'Apprenants',
                    render: (row) => <span className="font-semibold text-text tabular">{row.studentsCount}</span>,
                  },
                  {
                    key: 'average',
                    header: 'Moyenne',
                    render: (row) => <span className="font-semibold text-text tabular">{formatGrade(row.average)}</span>,
                  },
                ]}
              />
            </Panel>

            <Panel title="Séances du jour" id="today">
              {seances.length === 0 ? (
                <PanelEmpty>Aucune séance programmée aujourd’hui.</PanelEmpty>
              ) : (
                <ul className="flex flex-col divide-y divide-line">
                  {seances.map((seance) => (
                    <li key={seance.id} className="flex gap-4 py-3 first:pt-0 last:pb-0">
                      <span className="w-14 shrink-0 text-small font-semibold text-blue-800 tabular">{formatTime(seance.start)}</span>
                      <span className="flex min-w-0 flex-col">
                        <span className="text-small font-medium text-text">{seance.promotionLabel ?? seance.title}</span>
                        <span className="text-caption text-muted">{[seance.trainer, seance.room].filter(Boolean).join(' · ')}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>

            {alerts && (
              <Panel title="Alertes en cours" action={{ label: 'Suivi', to: SPACE_ROUTES.team.followUp }} id="alerts">
                {alerts.length === 0 ? (
                  <PanelEmpty icon={CircleCheckBig}>Aucune alerte ouverte.</PanelEmpty>
                ) : (
                  <ul className="flex flex-col divide-y divide-line">
                    {alerts.slice(0, 6).map((alert) => (
                      <li key={alert.id} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                        <Avatar name={alert.student.fullName} size="sm" />
                        <div className="flex min-w-0 flex-col gap-1">
                          <p className="text-small font-semibold text-text">{alert.student.fullName}</p>
                          <p className="text-caption text-muted">
                            {alert.facts[0]?.signals[0] ?? alert.facts[0]?.label ?? labelOf(ALERT_STATES, alert.state).label}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </Panel>
            )}

            <Panel
              title="Appels non saisis"
              className={['', 'lg:col-span-1', 'lg:col-span-2', 'lg:col-span-3'][3 - (alerts ? 1 : 0) - (rates ? 1 : 0)]}
              id="rollcalls"
            >
              {rollCalls.length === 0 ? (
                <PanelEmpty icon={CircleCheckBig}>Toutes les présences sont saisies.</PanelEmpty>
              ) : (
                <ul className="grid grid-cols-1 gap-x-8 gap-y-4 md:grid-cols-2">
                  {rollCalls.map((seance) => (
                    <li key={seance.id} className="flex flex-col gap-0.5">
                      <p className="text-small font-semibold text-text">
                        {seance.promotionLabel ?? seance.title} · {formatDayShort(seance.start)}
                      </p>
                      <p className="text-caption text-muted">
                        {[
                          seance.trainer,
                          sameDay(seance.start, today) ? 'aujourd’hui' : formatRelativeDay(seance.start, startOfDay(today)).toLowerCase(),
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
            {rates && (
              <Panel title="Assiduité par session" id="attendance">
                {rates.length ? (
                  <RateList label="Assiduité" items={rates.map((row) => ({ id: row.id, label: row.label, rate: row.attendanceRate }))} />
                ) : (
                  <PanelEmpty>Aucune session en cours.</PanelEmpty>
                )}
              </Panel>
            )}
          </div>

          {finance && (
            <section aria-labelledby="home-finance" className="flex flex-col gap-4">
              <h2 id="home-finance" className="text-h3 font-semibold text-blue-800">
                Admissions et finances
              </h2>
              {finance.trend && <CollectionsPanel monthly={finance.trend} until={today} className="" />}
              <FinanceDesk leads={finance.leads} detail={finance.detail} onChanged={() => setVersion((value) => value + 1)} />
            </section>
          )}
        </>
      )}
    </SpaceLoad>
  )
}

/* ---------- Finances ---------- */

function FinanceHome() {
  const { can } = useStaffAccess()
  const [today] = useState(() => new Date())
  const [version, setVersion] = useState(0)
  const query = useAsync(async () => {
    const monthStart = new Date(today.getFullYear(), today.getMonth(), 1)
    const monthEnd = new Date(today.getFullYear(), today.getMonth() + 1, 0)
    const [month, leads, detail, trend] = await Promise.all([
      getFinanceSummary({ from: monthStart, to: monthEnd }),
      can('lead.view') ? getLeadsToHandle() : null,
      getFinanceDetail({ paymentsCount: 5 }),
      getCollectionsTrend(),
    ])
    return { month, leads, detail, trend }
  }, `team:home:finance:${version}`)

  return (
    <SpaceLoad query={query}>
      {({ month, leads, detail, trend }) => (
        <>
          <SpaceHeader title="Tableau de bord" meta={formatDayLong(today)} />
          <CounterStrip items={financeCounters({ leads, detail })} />
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <MonthPanel collected={month.collected} expected={month.expected} />
            <CollectionsPanel monthly={trend} until={today} />
          </div>

          <FinanceDesk leads={leads} detail={detail} onChanged={() => setVersion((value) => value + 1)} />
        </>
      )}
    </SpaceLoad>
  )
}

/** Données du volet finances de l'accueil : demandes à traiter (si autorisé), retards, encaissements. */
async function loadFinanceDesk(can) {
  const [leads, detail, trend] = await Promise.all([
    can('lead.view') ? getLeadsToHandle() : null,
    getFinanceDetail({ paymentsCount: 5 }),
    can('dashboard.finance') ? getCollectionsTrend() : null,
  ])
  return { leads, detail, trend }
}

/** Encaissé et attendu des six derniers mois. */
function CollectionsPanel({ monthly, until, className = 'lg:col-span-2' }) {
  return (
    <Panel
      title="Encaissements, 6 derniers mois"
      className={className}
      action={{ label: 'Finances', to: SPACE_ROUTES.team.finance }}
      id="collections"
    >
      <CollectionsChart monthly={monthly} until={until} />
    </Panel>
  )
}

function financeCounters({ leads, detail }) {
  return [
    leads && { to: SPACE_ROUTES.team.leads, value: leads.count, label: `${plural(leads.count, 'demande')} à traiter` },
    { to: SPACE_ROUTES.team.finance, value: detail.overdue.length, label: `${plural(detail.overdue.length, 'échéance')} en retard` },
  ].filter(Boolean)
}

/** Encaissements du mois rapportés aux échéances prévues. */
export function MonthPanel({ collected, expected }) {
  const ratio = expected ? Math.min(1, collected / expected) : 0
  return (
    <Panel title="Encaissé ce mois-ci" id="month">
      <p className="text-[1.75rem] leading-none font-semibold text-blue-800 tabular">{formatFcfa(collected)}</p>
      <div className="mt-4 h-2 overflow-hidden rounded-full bg-blue-100">
        <div className="h-full rounded-full bg-blue-600" style={{ width: `${ratio * 100}%` }} />
      </div>
      <p className="mt-2 text-caption text-muted">sur {formatFcfa(expected)} d’échéances prévues ce mois</p>
    </Panel>
  )
}

/** Demandes à traiter, échéances en retard (avec encaissement) et derniers encaissements. */
function FinanceDesk({ leads, detail, onChanged }) {
  const { can } = useStaffAccess()
  const notify = useNotify()
  const [paying, setPaying] = useState(null)
  return (
    <>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {leads && (
          <Panel title="Demandes à traiter" action={{ label: 'Toutes les demandes', to: SPACE_ROUTES.team.leads }} id="leads">
            {leads.items.length === 0 ? (
              <PanelEmpty icon={CircleCheckBig}>Aucune nouvelle demande.</PanelEmpty>
            ) : (
              <ul className="flex flex-col divide-y divide-line">
                {leads.items.map((lead) => {
                  const status = labelOf(LEAD_STATUSES, lead.status)
                  return (
                    <li key={lead.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3 first:pt-0 last:pb-0">
                      <div className="flex min-w-0 flex-1 flex-col">
                        <p className="text-small font-semibold text-text">{lead.name}</p>
                        <p className="truncate text-caption text-muted">
                          {[lead.course?.title, ORIGIN_CHANNELS[lead.channel], formatRelativeDay(lead.createdAt).toLowerCase()]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      </div>
                      <StatusPill tone={status.tone}>{status.label}</StatusPill>
                    </li>
                  )
                })}
              </ul>
            )}
          </Panel>
        )}
        <Panel
          title="Échéances en retard"

          id="late"
          className={leads ? '' : 'lg:col-span-2'}
        >
          {detail.overdue.length === 0 ? (
            <PanelEmpty icon={CircleCheckBig}>Aucune échéance en retard.</PanelEmpty>
          ) : (
            <ul className="flex flex-col divide-y divide-line">
              {detail.overdue.slice(0, 6).map((item) => (
                <li key={item.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3 first:pt-0 last:pb-0">
                  <div className="flex min-w-0 flex-1 flex-col">
                    <p className="text-small font-semibold text-text">{item.student.fullName}</p>
                    <p className="text-caption text-muted">
                      {item.label} · {formatFcfa(item.remaining)} · {item.daysLate} jours de retard
                    </p>
                  </div>
                  {can('payment.record') && (
                    <Button size="sm" variant="secondary" icon={Wallet} iconPosition="left" onClick={() => setPaying(item)}>
                      Encaisser
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <div className="lg:col-span-2">
          <PaymentsJournal payments={detail.payments} total={detail.paymentsCount} title="Derniers encaissements" id="payments" />
        </div>
      </div>

      {paying && (
        <LivePaymentDialog
          key={paying.id}
          item={paying}
          onClose={() => setPaying(null)}
          onRecorded={(payment) => {
            setPaying(null)
            onChanged()
            notify(
              payment.status === 'pending_verification'
                ? `Paiement enregistré pour ${paying.student.fullName} : à vérifier avant l’émission du reçu.`
                : `Paiement enregistré pour ${paying.student.fullName} : reçu ${payment.receipt} émis.`,
            )
          }}
        />
      )}
    </>
  )
}

import { CircleCheckBig, ClipboardList, FileBadge, Inbox, LifeBuoy, TriangleAlert, Wallet } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import photo from '@/assets/images/photos/hero-groupe-projet.webp'
import { Avatar } from '@/components/app/Avatar'
import { DataList } from '@/components/app/DataList'
import { PaymentDialog } from '@/components/app/dialogs/PaymentDialog'
import { formatGrade, formatPercent } from '@/components/app/format'
import { ModuleTrack } from '@/components/app/ModuleTrack'
import { Panel, PanelEmpty } from '@/components/app/Panel'
import { SpaceHero } from '@/components/app/SpaceHero'
import { StatusPill } from '@/components/app/StatusPill'
import { Button } from '@/components/ui/Button'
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
import { useTeamSpace } from './useTeamSpace'

function Counter({ to, icon: Icon, value, label }) {
  return (
    <Link
      to={to}
      className="flex items-center gap-3 rounded-lg border border-white/12 bg-white/5 px-4 py-3 transition-colors hover:bg-white/10"
    >
      <Icon className="size-5 shrink-0 text-orange-400" aria-hidden="true" />
      <span className="text-h3 leading-none font-semibold text-white">{value}</span>
      <span className="text-small text-blue-100">{label}</span>
    </Link>
  )
}

const plural = (count, word) => `${word}${count > 1 ? 's' : ''}`

function PedagogyHome() {
  const { state, member } = useTeamSpace()
  const promotions = activePromotions()
  const ids = promotions.map((promotion) => promotion.id)
  const rollCalls = pendingRollCalls(state, ids)
  const alerts = state.alerts.filter((alert) => alert.status !== 'cloturee')
  const toValidate = state.certificates.filter((item) => item.status === 'eligible')
  const today = seancesOf(state, ids).filter((seance) => sameDay(seance.start, TODAY))

  return (
    <>
      <SpaceHero
        image={photo}
        eyebrow={formatDayLong(TODAY)}
        title={`Bonjour ${member.name.split(' ')[0]}`}
        description={`${promotions.length} promotions en cours. Voici ce qui demande votre attention aujourd’hui.`}
        aside={
          <>
            <p className="text-overline font-semibold tracking-[0.12em] text-orange-400 uppercase">Séances du jour</p>
            {today.length === 0 ? (
              <p className="text-small text-blue-100">Aucune séance programmée aujourd’hui.</p>
            ) : (
              <ul className="flex flex-col gap-3">
                {today.map((seance) => (
                  <li key={seance.id} className="flex flex-col">
                    <p className="text-small font-semibold text-white">
                      {formatTime(seance.start)} · {promotionById(seance.promotionId).short}
                    </p>
                    <p className="text-caption text-blue-200">
                      {trainerById(promotionById(seance.promotionId).trainerId).name} · {seance.room}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </>
        }
      >
        <div className="flex flex-wrap gap-3">
          <Counter
            to={SPACE_ROUTES.team.sessions}
            icon={ClipboardList}
            value={rollCalls.length}
            label={plural(rollCalls.length, 'appel') + ' non saisi' + (rollCalls.length > 1 ? 's' : '')}
          />
          <Counter
            to={SPACE_ROUTES.team.followUp}
            icon={LifeBuoy}
            value={alerts.length}
            label={plural(alerts.length, 'alerte') + ' à traiter'}
          />
          <Counter
            to={SPACE_ROUTES.team.certificates}
            icon={FileBadge}
            value={toValidate.length}
            label={plural(toValidate.length, 'attestation') + ' à valider'}
          />
        </div>
      </SpaceHero>

      <div className="grid gap-6 lg:grid-cols-3">
        <Panel
          title="Promotions en cours"
          className="lg:col-span-2"
          action={{ label: 'Sessions et promotions', to: SPACE_ROUTES.team.sessions }}
          id="promotions"
        >
          <DataList
            caption="Promotions en cours"
            rows={promotions}
            columns={[
              {
                key: 'name',
                header: 'Promotion',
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

        <Panel title="Appels non saisis" className="lg:col-span-3" description="À relancer auprès des formateurs concernés." id="rollcalls">
          {rollCalls.length === 0 ? (
            <PanelEmpty icon={CircleCheckBig}>Toutes les présences sont saisies.</PanelEmpty>
          ) : (
            <ul className="grid gap-3 md:grid-cols-3">
              {rollCalls.map((seance) => (
                <li key={seance.id} className="flex flex-col gap-1 rounded-lg bg-surface p-4">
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
      <SpaceHero
        image={photo}
        eyebrow={formatDayLong(TODAY)}
        title={`Bonjour ${member.name.split(' ')[0]}`}
        description="Demandes à traiter, échéances en retard et encaissements du mois."
        aside={
          <>
            <p className="text-overline font-semibold tracking-[0.12em] text-orange-400 uppercase">Encaissé ce mois-ci</p>
            <p className="text-[2.25rem] leading-none font-semibold text-white">{formatFcfa(month.collected)}</p>
            <div className="flex flex-col gap-2">
              <div className="h-2 overflow-hidden rounded-full bg-white/15">
                <div
                  className="h-full rounded-full bg-orange-500"
                  style={{ width: `${Math.min(100, (month.collected / (month.expected || 1)) * 100)}%` }}
                />
              </div>
              <p className="text-caption text-blue-200">sur {formatFcfa(month.expected)} d’échéances prévues ce mois</p>
            </div>
          </>
        }
      >
        <div className="flex flex-wrap gap-3">
          <Counter to={SPACE_ROUTES.team.leads} icon={Inbox} value={leads.length} label={`${plural(leads.length, 'demande')} à traiter`} />
          <Counter
            to={SPACE_ROUTES.team.finance}
            icon={TriangleAlert}
            value={late.length}
            label={`${plural(late.length, 'échéance')} en retard`}
          />
        </div>
      </SpaceHero>

      <div className="grid gap-6 lg:grid-cols-2">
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

        <Panel title="Échéances en retard" description="De la plus ancienne à la plus récente." id="late">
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
  useDocumentMeta({ title: 'Accueil · Espace équipe' })
  const { role } = useTeamSpace()
  return <div className="flex flex-col gap-6">{role === 'finance' ? <FinanceHome /> : <PedagogyHome />}</div>
}

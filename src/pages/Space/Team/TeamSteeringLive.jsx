import { useState } from 'react'
import { Link } from 'react-router-dom'
import { BarList } from '@/components/app/charts/BarList'
import { ExportMenu } from '@/components/app/ExportMenu'
import { CollectionsChart, RateList } from '@/components/app/charts/DashboardCharts'
import { FilterTabs } from '@/components/app/FilterTabs'
import { formatPercent } from '@/components/app/format'
import { Panel } from '@/components/app/Panel'
import { SpaceHeader } from '@/components/app/SpaceHeader'
import { StatTile } from '@/components/app/StatTile'
import { SPACE_ROUTES } from '@/config/routes'
import { addDays, startOfDay } from '@/demo/time'
import { useAsync } from '@/hooks/useAsync'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import {
  exportAttendanceReport,
  exportOverviewReport,
  exportResultReport,
  getDirectionDashboard,
  getSteeringCourses,
} from '@/services/teamService'
import { formatFcfa } from '@/utils/format'
import { SpaceLoad } from '../SpaceLoad'

/** Périodes proposées (PIL-003) ; la fin de période est toujours aujourd'hui. */
const PERIODS = [
  { id: 'all', label: 'Depuis l’ouverture', hint: 'depuis l’ouverture' },
  { id: '365', label: '12 derniers mois', hint: 'sur 12 mois' },
  { id: '90', label: '3 derniers mois', hint: 'sur 3 mois' },
  { id: '30', label: '30 derniers jours', hint: 'sur 30 jours' },
]

const FUNNEL_LABELS = {
  received: 'Demandes reçues',
  contacted: 'Contact établi',
  pre_registered: 'Préinscriptions',
  accepted: 'Candidatures acceptées',
  converted: 'Inscriptions confirmées',
}

const plural = (count, word) => `${count} ${word}${count > 1 ? 's' : ''}`

function Figure({ value, label, to }) {
  return (
    <Link to={to} className="group flex items-baseline justify-between gap-4 rounded-sm py-3 first:pt-0 last:pb-0">
      <span className="text-small text-muted group-hover:text-blue-800">{label}</span>
      <span className="text-h3 font-semibold text-blue-800 tabular">{value}</span>
    </Link>
  )
}

/** Indicateur de parcours : libellé et explication à gauche, taux à droite (« — » si non calculable). */
function Rate({ label, value, hint }) {
  return (
    <li className="flex items-start justify-between gap-4 py-3 first:pt-0 last:pb-0">
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="text-small font-semibold text-text">{label}</span>
        <span className="text-caption text-muted">{hint}</span>
      </span>
      <span className="shrink-0 text-h3 font-semibold whitespace-nowrap text-blue-800 tabular">{formatPercent(value)}</span>
    </li>
  )
}

export function LiveSteeringPage() {
  useDocumentMeta({ title: 'Vue globale · Espace équipe' })
  const [today] = useState(() => startOfDay(new Date()))
  const [course, setCourse] = useState('all')
  const [period, setPeriod] = useState('all')
  const courses = useAsync(getSteeringCourses, 'steering:courses')
  const from = period === 'all' ? undefined : addDays(today, -Number(period) + 1)
  const dashboard = useAsync(
    () => getDirectionDashboard({ course: course === 'all' ? undefined : course, from, to: today }),
    `steering:${course}:${period}`,
  )
  const periodHint = PERIODS.find((item) => item.id === period).hint
  const courseOptions = courses.data ?? []
  const filters = { course: course === 'all' ? undefined : course, from, to: today }
  const reports = [
    { id: 'overview', label: 'Vue globale', run: () => exportOverviewReport(filters) },
    { id: 'attendance', label: 'Présences', run: () => exportAttendanceReport(filters) },
    { id: 'results', label: 'Résultats', run: () => exportResultReport({ course: filters.course }) },
  ]

  return (
    <div className="flex flex-col gap-6">
      <SpaceHeader title="Vue globale" actions={<ExportMenu items={reports} />} />

      <div className="flex flex-col gap-3">
        <FilterTabs
          label="Filtrer par formation"
          value={course}
          onChange={setCourse}
          options={[
            { id: 'all', label: 'Toutes les formations' },
            ...courseOptions.map((item) => ({ id: String(item.id), label: item.title })),
          ]}
        />
        <FilterTabs label="Période" value={period} onChange={setPeriod} options={PERIODS} />
      </div>

      <SpaceLoad query={dashboard}>{(data) => <SteeringView data={data} course={course} periodHint={periodHint} />}</SpaceLoad>
    </div>
  )
}

function SteeringView({ data, course, periodHint }) {
  const { headcount, leads, attendance, success, dropouts, alerts, finance } = data
  const received = leads.funnel[0]?.count ?? 0

  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="Apprenants en formation"
          value={headcount.inTraining}
          hint={`${plural(headcount.startedTotal, 'inscription')} depuis l’ouverture`}
        />
        <StatTile
          label="Assiduité"
          value={formatPercent(attendance.rate)}
          hint={attendance.rate === null ? 'Aucun appel saisi sur la période' : `Séances tenues, ${periodHint}`}
        />
        <StatTile
          label="Taux de recouvrement"
          value={formatPercent(finance.recoveryRate)}
          hint={`${formatFcfa(finance.overdue.amount)} en retard à ce jour`}
        />
        <StatTile label="Demandes reçues" value={leads.received} hint={`Hors doublons, ${periodHint}`} />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Panel
          title="Encaissements, 6 derniers mois"

          className="lg:col-span-2"
          action={{ label: 'Finances', to: SPACE_ROUTES.team.finance }}
        >
          <CollectionsChart monthly={data.monthly} until={data.period.to} />
        </Panel>
        <Panel title="Points d’attention">
          <div className="flex flex-col divide-y divide-line">
            <Figure value={alerts.open} label="Alertes de suivi en cours" to={SPACE_ROUTES.team.followUp} />
            <Figure value={finance.overdue.installments} label="Échéances en retard" to={SPACE_ROUTES.team.finance} />
            <Figure value={dropouts.confirmedInPeriod} label="Interruptions confirmées" to={SPACE_ROUTES.team.learners} />
            <Figure value={data.certificatesIssued} label="Attestations délivrées" to={SPACE_ROUTES.team.certificates} />
          </div>
        </Panel>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 xl:grid-cols-3">
        <Panel
          title="Parcours d’admission"
          description={`Demandes reçues ${periodHint}, par étape atteinte`}
          action={{ label: 'Demandes', to: SPACE_ROUTES.team.leads }}
        >
          <BarList
            label="Parcours d’admission"
            items={leads.funnel.map((step) => ({
              id: step.step,
              label: FUNNEL_LABELS[step.step] ?? step.step,
              value: step.count,
              detail: received && step.step !== 'received' ? formatPercent(step.count / received) : undefined,
            }))}
            max={received || 1}
          />
        </Panel>
        <Panel title="Effectifs par formation" description="Apprenants en formation aujourd’hui">
          {headcount.byCourse.length ? (
            <BarList
              label="Effectifs par formation"
              items={headcount.byCourse.map((row) => ({ id: String(row.course.id), label: row.course.title, value: row.inTraining }))}
              highlight={course === 'all' ? undefined : course}
            />
          ) : (
            <p className="text-small text-muted">Aucun apprenant en formation dans ce périmètre.</p>
          )}
        </Panel>
        <Panel
          title="Assiduité par session"
          description={`Présences et retards sur les séances tenues, ${periodHint}`}
          className="lg:col-span-2 xl:col-span-1"
        >
          {attendance.byCohort.length ? (
            <RateList
              label="Assiduité"
              items={attendance.byCohort.map(({ cohort, rate }) => ({ id: cohort.id, label: cohort.shortName || cohort.name, rate }))}
            />
          ) : (
            <p className="text-small text-muted">Aucune session en cours dans ce périmètre.</p>
          )}
        </Panel>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Panel
          title="Réussite et accompagnement"

          className="lg:col-span-2"
        >
          <div className="grid grid-cols-1 gap-x-8 md:grid-cols-2">
            <ul className="flex flex-col divide-y divide-line">
              <Rate
                label="Réussite"
                value={success.rate}
                hint={
                  success.cohorts
                    ? `${plural(success.succeeded, 'apprenant')} aux critères remplis sur ${success.evaluated}, ${plural(success.cohorts, 'session')} clôturée${success.cohorts > 1 ? 's' : ''}`
                    : 'Aucune session clôturée dans ce périmètre'
                }
              />
              <Rate
                label="Abandon"
                value={dropouts.rate}
                hint={`${plural(dropouts.withdrawnTotal, 'interruption')} confirmée${dropouts.withdrawnTotal > 1 ? 's' : ''} sur ${plural(headcount.startedTotal, 'inscription')} commencée${headcount.startedTotal > 1 ? 's' : ''}`}
              />
              <Rate
                label="Retour après intervention"
                value={alerts.returnRate}
                hint={`Situations stabilisées parmi les alertes accompagnées puis clôturées, ${periodHint}`}
              />
            </ul>
            <ul className="flex flex-col divide-y divide-line border-t border-line pt-3 md:border-t-0 md:pt-0">
              <Rate
                label="Prise en charge des demandes"
                value={leads.handledRate}
                hint="Demandes avec un responsable et au moins un échange"
              />
              <Rate label="Conversion" value={leads.conversionRate} hint="Inscriptions parmi les demandes passées en discussion" />
              {dropouts.reasons.length > 0 && (
                <li className="flex flex-col gap-2 py-3 last:pb-0">
                  <span className="text-small font-semibold text-text">Motifs d’interruption, {periodHint}</span>
                  <ul className="flex flex-wrap gap-1.5">
                    {dropouts.reasons.map((reason) => (
                      <li key={reason.reason} className="rounded-md bg-sunken px-2 py-1 text-caption text-text">
                        {reason.label} <span className="font-semibold tabular">{reason.count}</span>
                      </li>
                    ))}
                  </ul>
                </li>
              )}
            </ul>
          </div>
        </Panel>
        <Panel title="Origine des demandes" description={`Canal d’acquisition, ${periodHint}`}>
          {leads.byOrigin.length ? (
            <BarList
              label="Origine des demandes"
              items={leads.byOrigin.map((row) => ({ id: row.channel, label: row.label, value: row.count }))}
            />
          ) : (
            <p className="text-small text-muted">Aucune demande avec un canal renseigné sur la période.</p>
          )}
        </Panel>
      </div>
    </>
  )
}

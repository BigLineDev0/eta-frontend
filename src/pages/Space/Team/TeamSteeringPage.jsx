import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { BarList } from '@/components/app/charts/BarList'
import { TrendChart } from '@/components/app/charts/TrendChart'
import { FilterTabs } from '@/components/app/FilterTabs'
import { formatPercent } from '@/components/app/format'
import { Meter } from '@/components/app/Meter'
import { Panel } from '@/components/app/Panel'
import { SpaceHeader } from '@/components/app/SpaceHeader'
import { StatTile } from '@/components/app/StatTile'
import { env } from '@/config/env'
import { SPACE_ROUTES } from '@/config/routes'
import { courseBySlug, LEARNERS, PROMOTIONS, SESSIONS } from '@/demo/fixtures'
import { financeSummary, monthlyFinance, promotionAttendanceRate, sessionOf } from '@/demo/selectors'
import { formatMonth, formatMonthShort } from '@/demo/time'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { formatFcfa } from '@/utils/format'
import { LiveSteeringPage } from './TeamSteeringLive'
import { useTeamSpace } from './useTeamSpace'

const COURSE_SLUGS = [...new Set(SESSIONS.map((session) => session.courseSlug))]
const SHORT_TITLES = {
  'developpement-web': 'Développement web',
  'informatique-outils-numeriques': 'Informatique et outils',
  'infographie-design-numerique': 'Infographie',
}

/** Étapes du parcours d'admission : chaque étape compte les demandes qui l'ont atteinte. */
const FUNNEL = [
  { id: 'recues', label: 'Demandes reçues', statuses: null },
  { id: 'contact', label: 'Contact établi', statuses: ['en-echange', 'preinscrite', 'acceptee', 'en-attente', 'refusee', 'convertie'] },
  { id: 'preinscrites', label: 'Préinscriptions', statuses: ['preinscrite', 'acceptee', 'en-attente', 'convertie'] },
  { id: 'acceptees', label: 'Candidatures acceptées', statuses: ['acceptee', 'convertie'] },
  { id: 'inscrites', label: 'Inscriptions confirmées', statuses: ['convertie'] },
]

const formatAxis = (value) => (value >= 1000 ? `${Math.round(value / 1000)} k` : String(value))
const courseOfPromotion = (promotion) => sessionOf(promotion).courseSlug

function Figure({ value, label, to }) {
  return (
    <Link to={to} className="group flex items-baseline justify-between gap-4 rounded-sm py-3 first:pt-0 last:pb-0">
      <span className="text-small text-muted group-hover:text-blue-800">{label}</span>
      <span className="text-h3 font-semibold text-blue-800 tabular">{value}</span>
    </Link>
  )
}

export default function TeamSteeringPage() {
  return env.liveSpaces ? <LiveSteeringPage /> : <DemoSteeringPage />
}

function DemoSteeringPage() {
  useDocumentMeta({ title: 'Pilotage · Espace équipe' })
  const { state } = useTeamSpace()
  const [course, setCourse] = useState('all')
  const inCourse = (slug) => course === 'all' || slug === course

  const view = useMemo(() => {
    const promotions = PROMOTIONS.filter((promotion) => inCourse(courseOfPromotion(promotion)))
    const promotionIds = promotions.map((promotion) => promotion.id)
    const learners = LEARNERS.filter((person) => promotionIds.includes(person.promotionId))
    const learnerIds = learners.map((person) => person.id)
    const running = promotions.filter((promotion) => sessionOf(promotion).status === 'en-cours')
    const attendance = running.map((promotion) => ({ promotion, rate: promotionAttendanceRate(state, promotion.id) }))
    const leads = state.leads.filter((lead) => inCourse(lead.courseSlug))
    return {
      learners,
      active: learners.filter((person) => person.enrollmentStatus === 'active'),
      attendance,
      meanAttendance: attendance.length ? attendance.reduce((sum, item) => sum + item.rate, 0) / attendance.length : null,
      finance: financeSummary(state, learnerIds),
      months: monthlyFinance(state, { count: 6, learnerIds }),
      leads,
      alerts: state.alerts.filter((alert) => alert.status !== 'cloturee' && promotionIds.includes(alert.promotionId)),
      dropouts: learners.filter((person) => person.enrollmentStatus === 'abandon').length,
      certificates: state.certificates.filter((item) => item.status === 'delivree' && learnerIds.includes(item.learnerId)).length,
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, course])

  const funnel = FUNNEL.map((step) => ({
    id: step.id,
    label: step.label,
    value: step.statuses ? view.leads.filter((lead) => step.statuses.includes(lead.status)).length : view.leads.length,
  }))
  const headcount = COURSE_SLUGS.map((slug) => ({
    id: slug,
    label: SHORT_TITLES[slug] ?? courseBySlug(slug).title,
    value: LEARNERS.filter(
      (person) =>
        person.enrollmentStatus === 'active' &&
        courseOfPromotion(PROMOTIONS.find((promotion) => promotion.id === person.promotionId)) === slug,
    ).length,
  })).sort((a, b) => b.value - a.value)
  const points = view.months.map((month, index) => ({
    id: month.key,
    label: formatMonthShort(month.date),
    longLabel: `${formatMonth(month.date)}${index === view.months.length - 1 ? ' (en cours)' : ''}`,
    values: { collected: month.collected, expected: month.expected },
  }))

  return (
    <div className="flex flex-col gap-6">
      <SpaceHeader
        title="Vue d’ensemble de l’académie"
        meta="Effectifs, assiduité, encaissements et admissions, calculés à partir des données d’exemple du prototype."
      />

      <FilterTabs
        label="Filtrer par formation"
        value={course}
        onChange={setCourse}
        options={[
          { id: 'all', label: 'Toutes les formations' },
          ...COURSE_SLUGS.map((slug) => ({ id: slug, label: SHORT_TITLES[slug] ?? courseBySlug(slug).title })),
        ]}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Apprenants en formation" value={view.active.length} hint={`${view.learners.length} inscrits depuis l’ouverture`} />
        <StatTile label="Assiduité moyenne" value={formatPercent(view.meanAttendance)} hint="Sessions en cours" />
        <StatTile
          label="Taux de recouvrement"
          value={formatPercent(view.finance.recoveryRate)}
          hint={`${formatFcfa(view.finance.lateAmount)} en retard`}
        />
        <StatTile label="Demandes reçues" value={view.leads.length} hint="30 derniers jours" />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Panel
          title="Encaissements, 6 derniers mois"

          className="lg:col-span-2"
          action={{ label: 'Finances', to: SPACE_ROUTES.team.finance }}
        >
          <TrendChart
            caption="Encaissements et montants attendus sur les six derniers mois"
            points={points}
            formatValue={formatFcfa}
            formatAxis={formatAxis}
            series={[
              { key: 'collected', label: 'Encaissé', color: 'var(--color-blue-600)', area: true },
              { key: 'expected', label: 'Attendu', color: 'var(--color-subtle)', dashed: true },
            ]}
          />
        </Panel>
        <Panel title="Points d’attention">
          <div className="flex flex-col divide-y divide-line">
            <Figure value={view.alerts.length} label="Alertes de suivi actives" to={SPACE_ROUTES.team.followUp} />
            <Figure value={view.finance.late.length} label="Échéances en retard" to={SPACE_ROUTES.team.finance} />
            <Figure value={view.dropouts} label="Interruptions confirmées" to={SPACE_ROUTES.team.learners} />
            <Figure value={view.certificates} label="Attestations délivrées" to={SPACE_ROUTES.team.certificates} />
          </div>
        </Panel>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 xl:grid-cols-3">
        <Panel
          title="Parcours d’admission"
          description="Demandes des 30 derniers jours, par étape atteinte"
          action={{ label: 'Demandes', to: SPACE_ROUTES.team.leads }}
        >
          <BarList
            label="Parcours d’admission"
            items={funnel.map((step) => ({
              ...step,
              detail: funnel[0].value && step.id !== 'recues' ? formatPercent(step.value / funnel[0].value) : undefined,
            }))}
            max={funnel[0].value || 1}
          />
        </Panel>
        <Panel title="Effectifs par formation" description="Apprenants en formation aujourd’hui">
          <BarList label="Effectifs par formation" items={headcount} highlight={course === 'all' ? undefined : course} />
        </Panel>
        <Panel
          title="Assiduité par session"
          description="Présences et retards sur les séances saisies"
          className="lg:col-span-2 xl:col-span-1"
        >
          {view.attendance.length ? (
            <ul className="flex flex-col gap-5">
              {view.attendance.map(({ promotion, rate }) => (
                <li key={promotion.id} className="flex flex-col gap-2">
                  <p className="flex items-baseline justify-between gap-3 text-small">
                    <span className="font-semibold text-text">{promotion.short}</span>
                    <span className="font-semibold text-text tabular">{formatPercent(rate)}</span>
                  </p>
                  <Meter value={rate} label={`Assiduité ${promotion.short}`} size="sm" />
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-small text-muted">Aucune session en cours pour cette formation.</p>
          )}
        </Panel>
      </div>
    </div>
  )
}

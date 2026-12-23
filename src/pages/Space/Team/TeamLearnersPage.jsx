import { Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Avatar } from '@/components/app/Avatar'
import { DataList } from '@/components/app/DataList'
import { FilterTabs } from '@/components/app/FilterTabs'
import { formatGrade, formatPercent } from '@/components/app/format'
import { Panel } from '@/components/app/Panel'
import { StatusPill } from '@/components/app/StatusPill'
import { controlClasses } from '@/components/ui/form/controlClasses'
import { env } from '@/config/env'
import { SPACE_ROUTES } from '@/config/routes'
import { LEARNERS, PROMOTIONS } from '@/demo/fixtures'
import { attendanceRate, billingOf, ENROLLMENT_STATES, learnerAlerts, learnerAverage, promotionById } from '@/demo/selectors'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { cn } from '@/utils/cn'
import { normalizeText } from '@/utils/format'
import { LearnersHeader, LiveLearnersPage } from './TeamLearnersLive'
import { useTeamSpace } from './useTeamSpace'

export default function TeamLearnersPage() {
  useDocumentMeta({ title: 'Apprenants · Espace équipe' })
  return env.liveSpaces ? <LiveLearnersPage /> : <DemoLearnersPage />
}

/** Prototype : dossiers apprenants de démonstration. */
function DemoLearnersPage() {
  const { state, role } = useTeamSpace()
  const [promotion, setPromotion] = useState('all')
  const [query, setQuery] = useState('')
  const showFinance = role !== 'pedagogy'

  const rows = useMemo(() => {
    const needle = normalizeText(query)
    return LEARNERS.filter((person) => promotion === 'all' || person.promotionId === promotion).filter(
      (person) => !needle || normalizeText(person.name).includes(needle),
    )
  }, [promotion, query])

  const columns = [
    {
      key: 'name',
      header: 'Apprenant',
      render: (row) => (
        <Link to={SPACE_ROUTES.team.learner(row.id)} className="group flex items-center gap-3 rounded-sm">
          <Avatar name={row.name} size="sm" />
          <span className="flex flex-col">
            <span className="font-semibold text-blue-800 group-hover:text-blue-600">{row.name}</span>
            <span className="text-caption text-muted">{promotionById(row.promotionId).short}</span>
          </span>
        </Link>
      ),
    },
    {
      key: 'status',
      header: 'Inscription',
      render: (row) => (
        <StatusPill tone={ENROLLMENT_STATES[row.enrollmentStatus].tone}>{ENROLLMENT_STATES[row.enrollmentStatus].label}</StatusPill>
      ),
    },
    {
      key: 'attendance',
      header: 'Assiduité',
      render: (row) => <span className="font-semibold text-text tabular">{formatPercent(attendanceRate(state, row.id))}</span>,
    },
    {
      key: 'average',
      header: 'Moyenne',
      render: (row) => <span className="font-semibold text-text tabular">{formatGrade(learnerAverage(state, row.id))}</span>,
    },
    ...(showFinance
      ? [
          {
            key: 'finance',
            header: 'Paiements',
            render: (row) => {
              const late = billingOf(state, row.id).late.length
              if (row.enrollmentStatus === 'abandon') return <span className="text-subtle">—</span>
              return late ? <StatusPill tone="danger">{late} en retard</StatusPill> : <StatusPill tone="success">À jour</StatusPill>
            },
          },
        ]
      : []),
    {
      key: 'alert',
      header: 'Suivi',
      render: (row) =>
        learnerAlerts(state, row.id).length ? (
          <StatusPill tone="warning">Alerte ouverte</StatusPill>
        ) : (
          <span className="text-subtle">—</span>
        ),
    },
  ]

  return (
    <div className="flex flex-col gap-6">
      <LearnersHeader />
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <FilterTabs
          label="Filtrer par session"
          value={promotion}
          onChange={setPromotion}
          options={[
            { id: 'all', label: 'Toutes', count: LEARNERS.length },
            ...PROMOTIONS.map((item) => ({
              id: item.id,
              label: item.short,
              count: LEARNERS.filter((person) => person.promotionId === item.id).length,
            })),
          ]}
        />
        <div className="relative lg:w-64">
          <label htmlFor="learner-search" className="sr-only">
            Rechercher un apprenant
          </label>
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input
            id="learner-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Nom de l’apprenant"
            className={cn(controlClasses(false), 'h-10 pl-9')}
          />
        </div>
      </div>
      <Panel>
        <DataList
          caption="Apprenants"
          rows={rows}
          columns={columns}
          empty={<p className="py-6 text-center text-small text-muted">Aucun apprenant ne correspond.</p>}
        />
      </Panel>
    </div>
  )
}

import { ArrowLeft, Mail, MapPin, Phone } from 'lucide-react'
import { useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { AlertCard } from '@/components/app/AlertCard'
import { Avatar } from '@/components/app/Avatar'
import { DataList } from '@/components/app/DataList'
import { FilterTabs } from '@/components/app/FilterTabs'
import { formatGrade, formatPercent } from '@/components/app/format'
import { Meter } from '@/components/app/Meter'
import { Panel } from '@/components/app/Panel'
import { StatusPill } from '@/components/app/StatusPill'
import { env } from '@/config/env'
import { SPACE_ROUTES } from '@/config/routes'
import {
  ASSIGNMENT_TYPES,
  attendanceRate,
  billingOf,
  BILLING_STATES,
  courseOf,
  ENROLLMENT_STATES,
  gradesOf,
  learnerAverage,
  learnerById,
  promotionById,
  sessionOf,
  trainerById,
} from '@/demo/selectors'
import { formatDateShort, formatDayShort } from '@/demo/time'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { formatFcfa } from '@/utils/format'
import { LiveLearnerPage } from './TeamLearnersLive'
import { useTeamSpace } from './useTeamSpace'

export default function TeamLearnerPage() {
  return env.liveSpaces ? <LiveLearnerPage /> : <DemoLearnerPage />
}

/** Prototype : dossier d'un apprenant de démonstration. */
function DemoLearnerPage() {
  const { id } = useParams()
  const { state, role } = useTeamSpace()
  const learner = learnerById(id)
  useDocumentMeta({ title: `${learner?.name ?? 'Dossier'} · Espace équipe` })
  const [tab, setTab] = useState('pedagogy')
  if (!learner) return <Navigate to={SPACE_ROUTES.team.learners} replace />

  const promotion = promotionById(learner.promotionId)
  const session = sessionOf(promotion)
  const billing = billingOf(state, learner.id)
  const alerts = state.alerts.filter((alert) => alert.learnerId === learner.id)
  const rate = attendanceRate(state, learner.id)
  const tabs = [
    { id: 'pedagogy', label: 'Pédagogie' },
    ...(role !== 'pedagogy' ? [{ id: 'finance', label: 'Finances' }] : []),
    { id: 'followup', label: 'Suivi', count: alerts.length },
  ]

  return (
    <div className="flex flex-col gap-6">
      <Link
        to={SPACE_ROUTES.team.learners}
        className="inline-flex items-center gap-1.5 self-start rounded-sm text-small font-semibold text-blue-600 hover:text-blue-800"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Apprenants
      </Link>

      <section className="grid grid-cols-1 gap-6 rounded-xl border border-line bg-white p-5 md:p-7 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <div className="flex items-start gap-4">
          <Avatar name={learner.name} size="lg" />
          <div className="flex min-w-0 flex-col gap-2">
            <h1 className="font-display text-h2 font-extrabold text-blue-800">{learner.name}</h1>
            <StatusPill tone={ENROLLMENT_STATES[learner.enrollmentStatus].tone} className="self-start">
              {ENROLLMENT_STATES[learner.enrollmentStatus].label}
            </StatusPill>
            <ul className="mt-2 flex flex-col gap-1.5 text-small text-muted">
              <li className="flex items-center gap-2">
                <Phone className="size-4 shrink-0" aria-hidden="true" />
                {learner.phone}
              </li>
              <li className="flex min-w-0 items-center gap-2">
                <Mail className="size-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{learner.email}</span>
              </li>
              <li className="flex items-center gap-2">
                <MapPin className="size-4 shrink-0" aria-hidden="true" />
                {learner.city} · {learner.situation}
              </li>
            </ul>
          </div>
        </div>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-4 border-t border-line pt-5 text-small lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
          {[
            ['Formation', courseOf(promotion).title],
            ['Session', promotion.short],
            ['Session', `${formatDateShort(session.start)} → ${formatDateShort(session.end)}`],
            ['Formateur', trainerById(promotion.trainerId).name],
          ].map(([label, value]) => (
            <div key={label} className="flex flex-col gap-0.5">
              <dt className="text-caption text-muted">{label}</dt>
              <dd className="font-semibold text-text">{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <FilterTabs label="Rubrique du dossier" value={tab} onChange={setTab} options={tabs} />

      {tab === 'pedagogy' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Panel title="Assiduité" id="attendance">
            <p className="text-[2.25rem] leading-none font-semibold text-blue-800">{formatPercent(rate)}</p>
            <Meter value={rate} label="Assiduité" className="mt-4" />
            <p className="mt-6 text-small text-muted">Moyenne générale</p>
            <p className="text-h3 font-semibold text-text tabular">{formatGrade(learnerAverage(state, learner.id))}</p>
          </Panel>
          <Panel title="Évaluations corrigées" className="lg:col-span-2" id="grades">
            <DataList
              caption="Évaluations"
              rows={gradesOf(state, learner.id)}
              rowKey={(row) => row.assignment.id}
              empty={<p className="text-small text-muted">Aucune évaluation corrigée.</p>}
              columns={[
                {
                  key: 'title',
                  header: 'Évaluation',
                  render: (row) => <span className="font-semibold text-text">{row.assignment.title}</span>,
                },
                {
                  key: 'type',
                  header: 'Type',
                  render: (row) => <span className="text-muted">{ASSIGNMENT_TYPES[row.assignment.type]}</span>,
                },
                {
                  key: 'date',
                  header: 'Échéance',
                  render: (row) => <span className="text-muted tabular">{formatDayShort(row.assignment.due)}</span>,
                },
                {
                  key: 'grade',
                  header: 'Note',
                  render: (row) => <span className="font-semibold text-blue-800 tabular">{formatGrade(row.grade)}</span>,
                },
              ]}
            />
          </Panel>
        </div>
      )}

      {tab === 'finance' && (
        <Panel title="Échéancier" description={`${formatFcfa(billing.paid)} réglés sur ${formatFcfa(billing.expected)}`} id="billing">
          <DataList
            caption="Échéancier"
            rows={billing.items}
            columns={[
              { key: 'label', header: 'Échéance', render: (row) => <span className="font-semibold text-text">{row.label}</span> },
              {
                key: 'due',
                header: 'Date prévue',
                render: (row) => <span className="text-muted tabular">{formatDateShort(row.due)}</span>,
              },
              { key: 'amount', header: 'Montant', render: (row) => <span className="tabular">{formatFcfa(row.amount)}</span> },
              {
                key: 'status',
                header: 'Statut',
                render: (row) => <StatusPill tone={BILLING_STATES[row.status].tone}>{BILLING_STATES[row.status].label}</StatusPill>,
              },
              {
                key: 'payment',
                header: 'Paiement',
                render: (row) => <span className="text-muted">{row.payment ? `${row.payment.method} · ${row.payment.receipt}` : '—'}</span>,
              },
            ]}
          />
        </Panel>
      )}

      {tab === 'followup' &&
        (alerts.length ? (
          <div className="flex flex-col gap-5">
            {alerts.map((alert) => (
              <AlertCard key={alert.id} alert={alert} />
            ))}
          </div>
        ) : (
          <Panel>
            <p className="text-small text-muted">Aucune alerte de suivi pour cet apprenant.</p>
          </Panel>
        ))}
    </div>
  )
}

import { ArrowLeft, Megaphone } from 'lucide-react'
import { useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { Avatar } from '@/components/app/Avatar'
import { DataList } from '@/components/app/DataList'
import { AnnouncementDialog } from '@/components/app/dialogs/AnnouncementDialog'
import { FilterTabs } from '@/components/app/FilterTabs'
import { formatGrade, formatPercent } from '@/components/app/format'
import { Meter } from '@/components/app/Meter'
import { ModuleTrack } from '@/components/app/ModuleTrack'
import { Panel } from '@/components/app/Panel'
import { SpaceHeader } from '@/components/app/SpaceHeader'
import { StatusPill } from '@/components/app/StatusPill'
import { Button } from '@/components/ui/Button'
import { SPACE_ROUTES } from '@/config/routes'
import {
  ASSIGNMENT_TYPES,
  assignmentsOf,
  attendanceRate,
  learnerAlerts,
  learnerAverage,
  learnersOf,
  personName,
  programProgress,
  promotionAttendanceRate,
  promotionAverage,
  sessionOf,
  submissionStatus,
} from '@/demo/selectors'
import { formatDateShort, formatDayShort, formatRelativeDay } from '@/demo/time'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { useTrainerSpace } from './useTrainerSpace'

const TABS = [
  { id: 'learners', label: 'Apprenants' },
  { id: 'assignments', label: 'Devoirs' },
  { id: 'news', label: 'Annonces' },
]

export default function TrainerPromotionPage() {
  const { id } = useParams()
  const { state, dispatch, notify, trainer, promotions } = useTrainerSpace()
  const promotion = promotions.find((item) => item.id === id)
  useDocumentMeta({ title: `${promotion?.short ?? 'Promotion'} · Espace formateur` })
  const [tab, setTab] = useState('learners')
  const [announcing, setAnnouncing] = useState(false)

  if (!promotion) return <Navigate to={SPACE_ROUTES.trainer.promotions} replace />
  const session = sessionOf(promotion)
  const learners = learnersOf(promotion.id)
  const assignments = assignmentsOf(state, promotion.id)
  const announcements = state.announcements.filter((item) => item.promotionId === promotion.id)
  const closed = session.status === 'cloturee'

  const publish = (announcement) => {
    dispatch({ type: 'announcement/publish', announcement: { ...announcement, promotionId: promotion.id, authorId: trainer.id } })
    setAnnouncing(false)
    setTab('news')
    notify('Annonce publiée : elle apparaît dans l’espace des apprenants.')
  }

  return (
    <div className="flex flex-col gap-8">
      <Link
        to={SPACE_ROUTES.trainer.promotions}
        className="inline-flex items-center gap-1.5 self-start rounded-sm text-small font-semibold text-blue-600 hover:text-blue-800"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Mes promotions
      </Link>
      <SpaceHeader
        eyebrow={closed ? 'Promotion clôturée' : 'Promotion en cours'}
        title={promotion.name}
        description={`Du ${formatDateShort(session.start)} au ${formatDateShort(session.end)} · ${promotion.room} · ${learners.length} apprenants`}
        actions={
          !closed && (
            <Button onClick={() => setAnnouncing(true)} icon={Megaphone} iconPosition="left">
              Publier une annonce
            </Button>
          )
        }
      />

      <div className="grid gap-4 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <Panel>
          <p className="mb-4 text-small font-semibold text-text">Programme</p>
          <ModuleTrack modules={programProgress(promotion).modules} />
        </Panel>
        <Panel>
          <p className="text-small text-muted">Assiduité de la promotion</p>
          <p className="mt-2 text-[2rem] leading-none font-semibold text-blue-800">
            {formatPercent(promotionAttendanceRate(state, promotion.id))}
          </p>
        </Panel>
        <Panel>
          <p className="text-small text-muted">Moyenne de la promotion</p>
          <p className="mt-2 text-[2rem] leading-none font-semibold text-blue-800">{formatGrade(promotionAverage(state, promotion.id))}</p>
        </Panel>
      </div>

      <FilterTabs label="Vue de la promotion" value={tab} onChange={setTab} options={TABS} />

      {tab === 'learners' && (
        <Panel id="learners">
          <DataList
            caption="Apprenants de la promotion"
            rows={learners}
            columns={[
              {
                key: 'name',
                header: 'Apprenant',
                render: (row) => (
                  <span className="flex items-center gap-3">
                    <Avatar name={row.name} size="sm" />
                    <span className="flex flex-col">
                      <span className="font-semibold text-text">{row.name}</span>
                      <span className="text-caption text-muted">{row.situation}</span>
                    </span>
                  </span>
                ),
              },
              {
                key: 'attendance',
                header: 'Assiduité',
                className: 'w-44',
                render: (row) => {
                  const rate = attendanceRate(state, row.id)
                  return (
                    <span className="flex items-center gap-3">
                      <span className="w-10 text-small font-semibold text-text tabular">{formatPercent(rate)}</span>
                      <Meter value={rate} label={`Assiduité de ${row.name}`} size="sm" className="w-24" />
                    </span>
                  )
                },
              },
              {
                key: 'work',
                header: 'Travaux rendus',
                render: (row) => {
                  const due = assignments.filter((assignment) => assignment.due < new Date())
                  const done = due.filter((assignment) => ['rendu', 'corrige'].includes(submissionStatus(assignment, row.id).status)).length
                  return (
                    <span className="text-small text-text tabular">
                      {done}/{due.length}
                    </span>
                  )
                },
              },
              {
                key: 'avg',
                header: 'Moyenne',
                render: (row) => (
                  <span className="text-small font-semibold text-text tabular">{formatGrade(learnerAverage(state, row.id))}</span>
                ),
              },
              {
                key: 'alert',
                header: 'Suivi',
                render: (row) =>
                  learnerAlerts(state, row.id).length ? (
                    <Link to={SPACE_ROUTES.trainer.followUp} className="rounded-sm">
                      <StatusPill tone="danger">À suivre</StatusPill>
                    </Link>
                  ) : (
                    <StatusPill tone="success">Régulier</StatusPill>
                  ),
              },
            ]}
          />
        </Panel>
      )}

      {tab === 'assignments' && (
        <Panel id="assignments">
          <DataList
            caption="Devoirs de la promotion"
            rows={assignments}
            columns={[
              {
                key: 'title',
                header: 'Devoir',
                render: (row) => (
                  <span className="flex flex-col">
                    <span className="font-semibold text-text">{row.title}</span>
                    <span className="text-caption text-muted">{ASSIGNMENT_TYPES[row.type]}</span>
                  </span>
                ),
              },
              { key: 'due', header: 'Échéance', render: (row) => <span className="text-muted tabular">{formatDayShort(row.due)}</span> },
              {
                key: 'sent',
                header: 'Rendus',
                render: (row) => {
                  const sent = Object.values(row.submissions).filter((item) => item.status !== 'a-rendre').length
                  return (
                    <span className="flex items-center gap-3">
                      <span className="w-10 text-small text-text tabular">
                        {sent}/{learners.length}
                      </span>
                      <Meter
                        value={sent / learners.length}
                        label={`Rendus : ${row.title}`}
                        size="sm"
                        thresholds={{ warning: 0, danger: 0 }}
                        className="w-24"
                      />
                    </span>
                  )
                },
              },
              {
                key: 'graded',
                header: 'À corriger',
                render: (row) => {
                  const pending = Object.values(row.submissions).filter((item) => item.status === 'rendu').length
                  return pending ? <StatusPill tone="accent">{pending} en attente</StatusPill> : <span className="text-subtle">—</span>
                },
              },
            ]}
          />
        </Panel>
      )}

      {tab === 'news' && (
        <Panel id="news">
          {announcements.length === 0 ? (
            <p className="text-small text-muted">Aucune annonce publiée pour cette promotion.</p>
          ) : (
            <ul className="flex flex-col divide-y divide-line">
              {announcements.map((item) => (
                <li key={item.id} className="flex flex-col gap-1.5 py-4 first:pt-0 last:pb-0">
                  <p className="text-caption text-muted">
                    {personName(item.authorId)} · {formatRelativeDay(item.at)}
                  </p>
                  <p className="text-body font-semibold text-text">{item.title}</p>
                  <p className="max-w-[72ch] text-small text-muted">{item.body}</p>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      )}

      <AnnouncementDialog open={announcing} onClose={() => setAnnouncing(false)} promotion={promotion} onPublish={publish} />
    </div>
  )
}

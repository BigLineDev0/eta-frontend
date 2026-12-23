import { ArrowLeft, FilePlus2, ListChecks, Megaphone, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { Avatar } from '@/components/app/Avatar'
import { DataList } from '@/components/app/DataList'
import { Dialog } from '@/components/app/Dialog'
import { AnnouncementItems } from '@/components/app/AnnouncementItems'
import { AnnouncementDialog } from '@/components/app/dialogs/AnnouncementDialog'
import { AnnouncementEditor } from '@/components/app/dialogs/AnnouncementEditor'
import { FilterTabs } from '@/components/app/FilterTabs'
import { formatGrade, formatPercent } from '@/components/app/format'
import { Meter } from '@/components/app/Meter'
import { ModuleTrack } from '@/components/app/ModuleTrack'
import { useNotify } from '@/components/app/notifyContext'
import { Panel, PanelEmpty } from '@/components/app/Panel'
import { SpaceHeader } from '@/components/app/SpaceHeader'
import { StatusPill } from '@/components/app/StatusPill'
import { ErrorState } from '@/components/common/StateViews'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { env } from '@/config/env'
import { SPACE_ROUTES } from '@/config/routes'
import {
  ASSIGNMENT_KINDS,
  ENROLLMENT_STATUSES,
  labelOf,
  MODULE_PROGRESS,
  MODULE_TRACK_STATES,
  PARTICIPATION_STATUSES,
} from '@/config/statusLabels'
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
import { useAuth } from '@/auth/authContext'
import { useAsync } from '@/hooks/useAsync'
import { deleteAnnouncementDraft, publishAnnouncementDraft } from '@/services/announcementService'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { closeAssignment, getCohortAnnouncements, getCohortFile, publishAssignment, setModuleProgress } from '@/services/trainerService'
import { AssignmentDialog } from './LearningDialogs'
import { QuizQuestionsDialog } from './QuizEditor'
import { TrainerResourcesPanel } from './TrainerResourcesPanel'
import { SpaceLoad } from '../SpaceLoad'
import { useTrainerSpace } from './useTrainerSpace'

const plural = (count, word) => `${word}${count > 1 ? 's' : ''}`
const dates = (start, end) => (start && end ? `Du ${formatDateShort(start)} au ${formatDateShort(end)}` : 'Dates à confirmer')

export default function TrainerPromotionPage() {
  return env.liveSpaces ? <LivePromotion /> : <DemoPromotion />
}

/** Prototype : données d'exemple, annonces enregistrées en mémoire. */
function DemoPromotion() {
  const { id } = useParams()
  const { state, dispatch, notify, trainer, promotions } = useTrainerSpace()
  const promotion = promotions.find((item) => item.id === id)
  useDocumentMeta({ title: `${promotion?.short ?? 'Session'} · Espace formateur` })
  const [announcing, setAnnouncing] = useState(false)
  const [tab, setTab] = useState('learners')

  if (!promotion) return <Navigate to={SPACE_ROUTES.trainer.promotions} replace />
  const session = sessionOf(promotion)
  const learners = learnersOf(promotion.id)
  const assignments = assignmentsOf(state, promotion.id)
  const announcements = state.announcements.filter((item) => item.promotionId === promotion.id)
  const closed = session.status === 'cloturee'
  const due = assignments.filter((assignment) => assignment.due < new Date())

  const publish = (announcement) => {
    dispatch({ type: 'announcement/publish', announcement: { ...announcement, promotionId: promotion.id, authorId: trainer.id } })
    setAnnouncing(false)
    setTab('news')
    notify('Annonce publiée : elle apparaît dans l’espace des apprenants.')
  }

  return (
    <>
      <PromotionView
        tab={tab}
        onTab={setTab}
        closed={closed}
        name={promotion.name}
        description={`${dates(session.start, session.end)} · ${promotion.room} · ${learners.length} apprenants`}
        actions={
          !closed && (
            <Button onClick={() => setAnnouncing(true)} icon={Megaphone} iconPosition="left">
              Publier une annonce
            </Button>
          )
        }
        modules={programProgress(promotion).modules}
        stats={[
          { label: 'Assiduité de la session', value: formatPercent(promotionAttendanceRate(state, promotion.id)) },
          { label: 'Moyenne de la session', value: formatGrade(promotionAverage(state, promotion.id)) },
        ]}
        learners={learners.map((person) => ({
          id: person.id,
          name: person.name,
          sub: person.situation,
          attendance: attendanceRate(state, person.id),
          work: `${due.filter((assignment) => ['rendu', 'corrige'].includes(submissionStatus(assignment, person.id).status)).length}/${due.length}`,
          average: learnerAverage(state, person.id),
          follow: learnerAlerts(state, person.id).length
            ? { tone: 'danger', label: 'À suivre', to: SPACE_ROUTES.trainer.followUp }
            : { tone: 'success', label: 'Régulier' },
        }))}
        assignments={assignments.map((assignment) => {
          const sent = Object.values(assignment.submissions).filter((item) => item.status !== 'a-rendre').length
          return {
            id: assignment.id,
            title: assignment.title,
            sub: ASSIGNMENT_TYPES[assignment.type],
            due: assignment.due,
            sent,
            expected: learners.length,
            toGrade: Object.values(assignment.submissions).filter((item) => item.status === 'rendu').length,
          }
        })}
        news={<NewsPanel items={announcements.map((item) => ({ ...item, author: personName(item.authorId) }))} />}
      />
      <AnnouncementDialog open={announcing} onClose={() => setAnnouncing(false)} promotion={promotion} onPublish={publish} />
    </>
  )
}

/** Espace réel : fiche de la session (apprenants, assiduité, résultats, devoirs, avancement du programme). */
function LivePromotion() {
  const { id } = useParams()
  const query = useAsync(() => getCohortFile(id), `trainer:cohort:${id}`)
  useDocumentMeta({ title: `${query.data?.cohort.shortName ?? 'Session'} · Espace formateur` })
  return (
    <SpaceLoad query={query}>
      {(file) =>
        file ? (
          <LiveFile file={file} />
        ) : (
          <SpaceHeader
            title="Session introuvable"
            meta="Cette session n’existe pas ou ne vous est pas affectée."
            actions={
              <Button to={SPACE_ROUTES.trainer.promotions} variant="secondary" icon={ArrowLeft} iconPosition="left">
                Mes sessions
              </Button>
            }
          />
        )
      }
    </SpaceLoad>
  )
}

/** Annonces d'une session, les plus récentes d'abord. */
function NewsPanel({ items }) {
  return (
    <Panel id="news">
      {items.length === 0 ? (
        <p className="text-small text-muted">Aucune annonce publiée pour cette session.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-line">
          {items.map((item) => (
            <li key={item.id} className="flex flex-col gap-1.5 py-4 first:pt-0 last:pb-0">
              <p className="text-caption text-muted">
                {item.author} · {formatRelativeDay(item.at)}
              </p>
              <p className="text-body font-semibold text-text">{item.title}</p>
              <p className="max-w-[72ch] text-small whitespace-pre-line text-muted">{item.body}</p>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}

function LiveFile({ file }) {
  const { cohort, students } = file
  const notify = useNotify()
  const [assignments, setAssignments] = useState(file.assignments)
  const [creating, setCreating] = useState(false)
  const [closingAssignment, setClosingAssignment] = useState(null)
  const [quiz, setQuiz] = useState(null)
  const [pendingAssignment, setPendingAssignment] = useState(null)
  const [tab, setTab] = useState('learners')
  const [modules, setModules] = useState(cohort.modules)
  const [editing, setEditing] = useState(false)
  const [announcing, setAnnouncing] = useState(false)
  const [deletingNews, setDeletingNews] = useState(null)
  const [newsBusy, setNewsBusy] = useState(null)
  const { user } = useAuth()
  const [version, setVersion] = useState(0)
  const news = useAsync(() => getCohortAnnouncements(cohort.id), `trainer:announcements:${cohort.id}:${version}`)
  const active = cohort.status === 'active'
  const results = cohort.results

  const replaceAssignment = (updated) =>
    setAssignments((current) => {
      const others = current.filter((item) => item.id !== updated.id)
      return [...others, updated].sort((a, b) => b.due - a.due)
    })

  const publishDraft = async (row) => {
    setPendingAssignment(row.id)
    try {
      replaceAssignment(await publishAssignment(row.id))
      notify(`« ${row.title} » publié : les apprenants sont notifiés.`)
    } catch (error) {
      notify(`Publication impossible : ${error.message}`)
    } finally {
      setPendingAssignment(null)
    }
  }

  const announcementSaved = (announcement, action) => {
    setAnnouncing(false)
    setVersion((value) => value + 1)
    setTab('news')
    notify(
      action === 'publish'
        ? 'Annonce publiée : les apprenants la voient dans leur espace et en sont notifiés.'
        : action === 'draft'
          ? 'Brouillon enregistré : il n’est visible que de vous.'
          : 'Annonce modifiée.',
    )
  }

  const publishNewsDraft = async (item) => {
    setNewsBusy(item.id)
    try {
      await publishAnnouncementDraft(item.id)
      announcementSaved(item, 'publish')
    } catch (error) {
      notify(`Publication impossible : ${error.message}`)
    } finally {
      setNewsBusy(null)
    }
  }

  return (
    <>
      <PromotionView
        tab={tab}
        onTab={setTab}
        closed={!active}
        name={cohort.name}
        actions={
          active && (
            <Button onClick={() => setAnnouncing('new')} icon={Megaphone} iconPosition="left">
              Nouvelle annonce
            </Button>
          )
        }
        description={`${dates(cohort.session.start, cohort.session.end)} · ${cohort.room} · ${cohort.studentsCount} ${plural(cohort.studentsCount, 'apprenant')}`}
        modules={modules}
        onEditModules={active && modules.length > 0 ? () => setEditing(true) : undefined}
        stats={[
          {
            label: 'Travaux rendus',
            value: formatPercent(results.completionRate),
            hint: results.assignmentsDue
              ? `sur ${results.assignmentsDue} ${plural(results.assignmentsDue, 'devoir')} ${plural(results.assignmentsDue, 'échu')}`
              : 'aucun devoir échu',
          },
          { label: 'Moyenne de la session', value: formatGrade(results.average), hint: 'notes publiées' },
        ]}
        learners={students.map((student) => {
          const row = student.results
          const done = row ? results.assignmentsDue - row.missingCount : null
          const follow = labelOf(PARTICIPATION_STATUSES, student.participation)
          return {
            id: student.enrollmentId,
            name: student.name,
            sub:
              student.enrollmentStatus === 'confirmed'
                ? student.reference
                : `${student.reference} · ${labelOf(ENROLLMENT_STATUSES, student.enrollmentStatus).label}`,
            attendance: student.attendanceRate,
            work: row ? `${done}/${results.assignmentsDue}` : '—',
            workHint: row?.lateCount ? `dont ${row.lateCount} en retard` : null,
            average: row?.average ?? null,
            follow: student.participation === 'normal' ? follow : { ...follow, to: SPACE_ROUTES.trainer.followUp },
          }
        })}
        assignmentsAction={
          active && (
            <Button size="sm" icon={FilePlus2} iconPosition="left" onClick={() => setCreating(true)}>
              Nouveau devoir
            </Button>
          )
        }
        assignmentAction={(row) => (
          <span className="flex flex-wrap items-center gap-1">
            {active && row.status === 'draft' && (
              <Button
                size="sm"
                variant="secondary"
                loading={pendingAssignment === row.id}
                disabled={pendingAssignment === row.id}
                onClick={() => publishDraft(row)}
              >
                Publier
              </Button>
            )}
            {row.isQuiz && (
              <Button size="sm" variant="ghost" onClick={() => setQuiz(row)}>
                Questions
              </Button>
            )}
            {active && row.status === 'published' && (
              <Button size="sm" variant="ghost" onClick={() => setClosingAssignment(row)}>
                Clore
              </Button>
            )}
            {row.status === 'closed' && <span className="text-caption text-muted">Clos</span>}
          </span>
        )}
        resources={<TrainerResourcesPanel cohort={cohort} modules={modules} canEdit={active} />}
        assignments={assignments.map((assignment) => ({
          id: assignment.id,
          isQuiz: assignment.isQuiz,
          status: assignment.status,
          title: assignment.title,
          sub: [
            ASSIGNMENT_KINDS[assignment.kind] ?? assignment.kind,
            assignment.isMandatory && 'obligatoire',
            assignment.status === 'draft' && 'brouillon',
          ]
            .filter(Boolean)
            .join(' · '),
          due: assignment.due,
          sent: assignment.submittedCount,
          expected: cohort.studentsCount,
          toGrade: assignment.toGradeCount,
        }))}
        news={
          news.isError ? (
            <ErrorState error={news.error} onRetry={news.retry} />
          ) : news.isLoading ? (
            <Panel>
              <div className="h-16 animate-pulse rounded-md bg-sunken" aria-busy="true" aria-label="Chargement des annonces" />
            </Panel>
          ) : (
            <Panel id="news">
              <AnnouncementItems
                items={news.data}
                userId={user?.id}
                busyId={newsBusy}
                onEdit={active ? setAnnouncing : undefined}
                onPublish={active ? publishNewsDraft : undefined}
                onDelete={setDeletingNews}
                empty="Aucune annonce pour cette session."
              />
            </Panel>
          )
        }
      />
      {announcing && (
        <AnnouncementEditor
          announcement={announcing === 'new' ? null : announcing}
          cohortId={cohort.id}
          onClose={() => setAnnouncing(false)}
          onSaved={announcementSaved}
        />
      )}
      {deletingNews && (
        <Dialog
          open
          onClose={() => setDeletingNews(null)}
          title="Supprimer le brouillon"
          description={`« ${deletingNews.title} » n’a été lu par personne : il sera définitivement supprimé.`}
          footer={
            <>
              <Button variant="ghost" onClick={() => setDeletingNews(null)}>
                Annuler
              </Button>
              <Button
                icon={Trash2}
                iconPosition="left"
                onClick={async () => {
                  try {
                    await deleteAnnouncementDraft(deletingNews.id)
                    notify('Brouillon supprimé.')
                    setVersion((value) => value + 1)
                  } catch (error) {
                    notify(`Suppression impossible : ${error.message}`)
                  }
                  setDeletingNews(null)
                }}
              >
                Supprimer
              </Button>
            </>
          }
        />
      )}
      {creating && (
        <AssignmentDialog
          cohort={cohort}
          modules={modules}
          onClose={() => setCreating(false)}
          onCreated={(assignment) => {
            setCreating(false)
            replaceAssignment(assignment)
            setTab('assignments')
            notify(
              assignment.status === 'published'
                ? `« ${assignment.title} » publié : les apprenants sont notifiés.`
                : `« ${assignment.title} » enregistré en brouillon.`,
            )
          }}
        />
      )}
      {quiz && (
        <QuizQuestionsDialog
          assignment={quiz}
          courseId={cohort.course?.id ?? null}
          canEdit={active}
          onClose={() => setQuiz(null)}
          onSaved={() => {
            setQuiz(null)
            notify(`Questions de « ${quiz.title} » enregistrées.`)
          }}
        />
      )}
      {closingAssignment && (
        <CloseAssignmentDialog
          assignment={closingAssignment}
          onClose={() => setClosingAssignment(null)}
          onClosed={(updated) => {
            setClosingAssignment(null)
            replaceAssignment(updated)
            notify(`« ${updated.title} » clos : plus aucun dépôt possible.`)
          }}
        />
      )}
      <ModuleProgressDialog
        key={editing ? 'open' : 'closed'}
        open={editing}
        cohortId={cohort.id}
        modules={modules}
        onClose={() => setEditing(false)}
        onSaved={setModules}
      />
    </>
  )
}

/** Avancement du programme : le formateur indique les modules terminés et le module en cours. */
function ModuleProgressDialog({ open, cohortId, modules, onClose, onSaved }) {
  const notify = useNotify()
  const [draft, setDraft] = useState(() => Object.fromEntries(modules.map((module) => [module.id, module.status])))
  const [status, setStatus] = useState({ saving: false, error: null })
  const options = Object.entries(MODULE_PROGRESS).map(([value, label]) => ({ value, label }))

  const save = async () => {
    const changed = modules.filter((module) => draft[module.id] !== module.status)
    if (!changed.length) {
      onClose()
      return
    }
    setStatus({ saving: true, error: null })
    const outcomes = await Promise.allSettled(changed.map((module) => setModuleProgress(cohortId, module.id, draft[module.id])))
    const saved = Object.fromEntries(
      changed.flatMap((module, index) => (outcomes[index].status === 'fulfilled' ? [[module.id, outcomes[index].value]] : [])),
    )
    const failure = outcomes.find((outcome) => outcome.status === 'rejected')?.reason
    // Les modules enregistrés restent à jour même si un autre a échoué.
    if (Object.keys(saved).length) {
      onSaved(
        modules.map((module) =>
          saved[module.id] ? { ...module, status: saved[module.id], state: MODULE_TRACK_STATES[saved[module.id]] ?? 'upcoming' } : module,
        ),
      )
    }
    if (failure) {
      setStatus({ saving: false, error: failure })
      return
    }
    notify('Avancement du programme mis à jour : les apprenants le voient dans leur espace.')
    onClose()
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Avancement du programme"
      description="Indiquez les modules terminés et le module en cours. Les dates sont enregistrées automatiquement."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Annuler
          </Button>
          <Button onClick={save} disabled={status.saving}>
            {status.saving ? 'Enregistrement…' : 'Enregistrer'}
          </Button>
        </>
      }
    >
      <ol className="flex flex-col divide-y divide-line">
        {modules.map((module) => (
          <li
            key={module.id}
            className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
          >
            <span className="flex min-w-0 items-baseline gap-2 text-small text-text">
              <span className="text-caption font-semibold text-subtle tabular">{String(module.index + 1).padStart(2, '0')}</span>
              {module.title}
            </span>
            <select
              aria-label={`Avancement : ${module.title}`}
              value={draft[module.id]}
              onChange={(event) => setDraft((current) => ({ ...current, [module.id]: event.target.value }))}
              className="h-10 w-full shrink-0 rounded-md border border-line bg-white px-3 text-small text-text focus:border-blue-600 focus:outline-none sm:w-44"
            >
              {options.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </li>
        ))}
      </ol>
      {status.error && (
        <Alert tone="error" title="L’avancement n’a pas été enregistré" className="mt-5">
          {status.error.message}
        </Alert>
      )}
    </Dialog>
  )
}

/**
 * Fiche d'une session, commune au prototype et à l'espace réel. En mode réel seulement :
 * `assignmentsAction` (nouveau devoir), `assignmentAction(row)` (publier, clore) et `resources` (onglet).
 */
function PromotionView({
  tab,
  onTab,
  closed,
  name,
  description,
  actions,
  modules,
  onEditModules,
  stats,
  learners,
  assignments,
  news,
  assignmentsAction = null,
  assignmentAction = null,
  resources = null,
}) {
  const tabs = [
    { id: 'learners', label: 'Apprenants', count: learners.length },
    { id: 'assignments', label: 'Devoirs', count: assignments.length },
    ...(resources ? [{ id: 'resources', label: 'Ressources' }] : []),
    ...(news ? [{ id: 'news', label: 'Annonces' }] : []),
  ]

  return (
    <div className="flex flex-col gap-8">
      <Link
        to={SPACE_ROUTES.trainer.promotions}
        className="inline-flex items-center gap-1.5 self-start rounded-sm text-small font-semibold text-blue-600 hover:text-blue-800"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Mes sessions
      </Link>
      <SpaceHeader meta={`${closed ? 'Session clôturée' : 'Session en cours'} · ${description}`} title={name} actions={actions} />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <Panel>
          <div className="mb-4 flex items-center justify-between gap-3">
            <p className="text-small font-semibold text-text">Programme</p>
            {onEditModules && (
              <button
                type="button"
                onClick={onEditModules}
                className="inline-flex items-center gap-1.5 rounded-sm text-caption font-semibold text-blue-600 hover:text-blue-800"
              >
                <ListChecks className="size-3.5" aria-hidden="true" />
                Mettre à jour
              </button>
            )}
          </div>
          {modules.length ? <ModuleTrack modules={modules} /> : <p className="text-small text-muted">Programme non renseigné.</p>}
        </Panel>
        {stats.map((stat) => (
          <Panel key={stat.label}>
            <p className="text-small text-muted">{stat.label}</p>
            <p className="mt-2 text-[2rem] leading-none font-semibold text-blue-800 tabular">{stat.value}</p>
            {stat.hint && <p className="mt-2 text-caption text-subtle">{stat.hint}</p>}
          </Panel>
        ))}
      </div>

      <FilterTabs label="Vue de la session" value={tab} onChange={onTab} options={tabs} />

      {tab === 'learners' && (
        <Panel id="learners">
          <DataList
            caption="Apprenants de la session"
            rows={learners}
            empty={<PanelEmpty>Aucun apprenant inscrit dans cette session.</PanelEmpty>}
            columns={[
              {
                key: 'name',
                header: 'Apprenant',
                render: (row) => (
                  <span className="flex items-center gap-3">
                    <Avatar name={row.name} size="sm" />
                    <span className="flex flex-col">
                      <span className="font-semibold text-text">{row.name}</span>
                      {row.sub && <span className="text-caption text-muted">{row.sub}</span>}
                    </span>
                  </span>
                ),
              },
              {
                key: 'attendance',
                header: 'Assiduité',
                className: 'w-44',
                render: (row) =>
                  row.attendance === null || row.attendance === undefined ? (
                    <span className="text-subtle">—</span>
                  ) : (
                    <span className="flex items-center gap-3">
                      <span className="w-10 text-small font-semibold text-text tabular">{formatPercent(row.attendance)}</span>
                      <Meter value={row.attendance} label={`Assiduité de ${row.name}`} size="sm" className="w-24" />
                    </span>
                  ),
              },
              {
                key: 'work',
                header: 'Travaux rendus',
                render: (row) => (
                  <span className="flex flex-col">
                    <span className="text-small text-text tabular">{row.work}</span>
                    {row.workHint && <span className="text-caption text-muted">{row.workHint}</span>}
                  </span>
                ),
              },
              {
                key: 'avg',
                header: 'Moyenne',
                render: (row) => <span className="text-small font-semibold text-text tabular">{formatGrade(row.average)}</span>,
              },
              {
                key: 'follow',
                header: 'Suivi',
                render: (row) =>
                  row.follow.to ? (
                    <Link to={row.follow.to} className="rounded-sm">
                      <StatusPill tone={row.follow.tone}>{row.follow.label}</StatusPill>
                    </Link>
                  ) : (
                    <StatusPill tone={row.follow.tone}>{row.follow.label}</StatusPill>
                  ),
              },
            ]}
          />
        </Panel>
      )}

      {tab === 'assignments' && (
        <Panel id="assignments" headerExtra={assignmentsAction}>
          <DataList
            caption="Devoirs de la session"
            rows={assignments}
            empty={<PanelEmpty>Aucun devoir publié pour cette session.</PanelEmpty>}
            columns={[
              {
                key: 'title',
                header: 'Devoir',
                render: (row) => (
                  <span className="flex flex-col">
                    <span className="font-semibold text-text">{row.title}</span>
                    <span className="text-caption text-muted">{row.sub}</span>
                  </span>
                ),
              },
              { key: 'due', header: 'Échéance', render: (row) => <span className="text-muted tabular">{formatDayShort(row.due)}</span> },
              {
                key: 'sent',
                header: 'Rendus',
                render: (row) => (
                  <span className="flex items-center gap-3">
                    <span className="w-10 text-small text-text tabular">
                      {row.sent}/{row.expected}
                    </span>
                    <Meter
                      value={row.expected ? row.sent / row.expected : 0}
                      label={`Rendus : ${row.title}`}
                      size="sm"
                      thresholds={{ warning: 0, danger: 0 }}
                      className="w-24"
                    />
                  </span>
                ),
              },
              {
                key: 'graded',
                header: 'À corriger',
                render: (row) =>
                  row.toGrade ? (
                    <Link to={SPACE_ROUTES.trainer.grading} className="rounded-sm">
                      <StatusPill tone="accent">{row.toGrade} en attente</StatusPill>
                    </Link>
                  ) : (
                    <span className="text-subtle">—</span>
                  ),
              },
              ...(assignmentAction
                ? [
                    {
                      key: 'action',
                      header: <span className="sr-only">Action</span>,
                      mobileLabel: '',
                      render: (row) => assignmentAction(row),
                    },
                  ]
                : []),
            ]}
          />
        </Panel>
      )}

      {tab === 'resources' && resources}
      {tab === 'news' && news}
    </div>
  )
}

/** Clôture d'un devoir publié : les dépôts ne sont plus possibles, les rendus restent à corriger. */
function CloseAssignmentDialog({ assignment, onClose, onClosed }) {
  const [saving, setSaving] = useState(false)
  const [failure, setFailure] = useState(null)
  const confirm = async () => {
    setSaving(true)
    setFailure(null)
    try {
      onClosed(await closeAssignment(assignment.id))
    } catch (error) {
      setFailure(error)
      setSaving(false)
    }
  }
  return (
    <Dialog
      open
      onClose={onClose}
      title="Clore le devoir ?"
      description={assignment.title}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Annuler
          </Button>
          <Button onClick={confirm} loading={saving} disabled={saving}>
            Clore le devoir
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <p className="text-small text-muted">
          Les apprenants ne pourront plus déposer ni remplacer de rendu. Les rendus reçus restent à corriger.
        </p>
        {failure && (
          <Alert tone="error" title="Rien n’a été modifié">
            {failure.message}
          </Alert>
        )}
      </div>
    </Dialog>
  )
}

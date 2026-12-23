import {
  Archive,
  CalendarCheck,
  CalendarPlus,
  CalendarRange,
  CirclePause,
  Copy,
  DoorOpen,
  Lock,
  Pencil,
  Play,
  Trash2,
  Upload,
  UserCog,
  UserPlus,
  Users,
} from 'lucide-react'
import { useState } from 'react'
import { Meter } from '@/components/app/Meter'
import { useNotify } from '@/components/app/notifyContext'
import { Panel } from '@/components/app/Panel'
import { SpaceHeader } from '@/components/app/SpaceHeader'
import { StatusPill } from '@/components/app/StatusPill'
import { Button } from '@/components/ui/Button'
import { env } from '@/config/env'
import { DELIVERY_MODES as MODE_LABELS, labelOf, SESSION_STATUSES, WEEKDAYS } from '@/config/statusLabels'
import { DELIVERY_MODES } from '@/data/courses'
import { courseBySlug, LEARNERS, PROMOTIONS, SESSIONS } from '@/demo/fixtures'
import { learnersOf, SESSION_STATES, trainerById } from '@/demo/selectors'
import { formatDateShort } from '@/demo/time'
import { useAsync } from '@/hooks/useAsync'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { deleteDraftSession, getSession, listCourses, sessionTransition, setRegistrationOpen } from '@/services/organizationService'
import { getSessionsOverview } from '@/services/teamService'
import { SpaceLoad } from '../SpaceLoad'
import { EnrollStudentsDialog } from './EnrollStudentsDialog'
import { ConfirmDialog, RoomsDialog, SessionDialog, TrainersDialog } from './organizationDialogs'
import { ArchiveCohortDialog, CloseCohortDialog } from './TeamCohortClosure'
import { ReasonDialog } from './TeamPaymentActions'
import { useStaffAccess } from './teamHooks'

export default function TeamSessionsPage() {
  useDocumentMeta({ title: 'Sessions · Espace équipe' })
  return env.liveSpaces ? <LiveSessions /> : <DemoSessions />
}

/* ---------- Prototype ---------- */

const ORDER = ['en-cours', 'planifiee', 'cloturee']
const GROUP_TITLES = { 'en-cours': 'Sessions en cours', planifiee: 'Sessions planifiées', cloturee: 'Sessions clôturées' }
const modeLabel = (id) => DELIVERY_MODES.find((mode) => mode.id === id)?.label

function DemoSessions() {
  const groups = ORDER.map((status) => ({
    id: status,
    title: GROUP_TITLES[status],
    sessions: SESSIONS.filter((session) => session.status === status).map((session) => {
      const promotions = PROMOTIONS.filter((promotion) => promotion.sessionId === session.id)
      return {
        id: session.id,
        label: session.label,
        courseTitle: courseBySlug(session.courseSlug).title,
        start: session.start,
        end: session.end,
        mode: modeLabel(session.mode),
        status: SESSION_STATES[session.status],
        capacity: session.capacity,
        enrolled: promotions.reduce((sum, promotion) => sum + LEARNERS.filter((person) => person.promotionId === promotion.id).length, 0),
        detail: promotions
          .map(
            (promotion) => `${trainerById(promotion.trainerId).name} · ${learnersOf(promotion.id).length} apprenants · ${promotion.room}`,
          )
          .join(' · '),
      }
    }),
  }))
  return <SessionsView groups={groups} occupancyLabel="Places occupées" />
}

/* ---------- Espace réel ---------- */

const LIVE_GROUPS = [
  { id: 'current', title: 'Sessions en cours', statuses: ['in_progress'] },
  { id: 'planned', title: 'Sessions planifiées', statuses: ['published', 'draft', 'suspended'] },
  { id: 'closed', title: 'Sessions terminées', statuses: ['closed', 'archived'] },
]

/** Conséquences de chaque transition d'une session, rappelées avant confirmation. */
const SESSION_HINTS = {
  publish: 'Publiée, la session peut recevoir des préinscriptions si vous les ouvrez.',
  start: 'La session démarre : les préinscriptions se ferment. Ses dates et conditions ne changeront plus qu’avec un motif.',
  close: 'La session se termine ; elle reste consultable.',
  archive: 'La session archivée reste consultable ; elle ne peut plus être modifiée.',
  delete: 'Le brouillon est supprimé ; l’opération est journalisée.',
}

/** « Formateur · salle · lundi, mercredi · 09:00–12:00 » : ce qui est renseigné, dans cet ordre. */
function organisationLine(session) {
  const { cohort, organisation } = session
  const days = (organisation?.weekdays ?? []).map((day) => WEEKDAYS[day].toLowerCase()).join(', ')
  const hours = organisation?.startTime && organisation?.endTime ? `${organisation.startTime}–${organisation.endTime}` : ''
  return [cohort?.trainer, cohort?.room ?? organisation?.roomName, days, hours].filter(Boolean).join(' · ')
}

function LiveSessions() {
  const { can } = useStaffAccess()
  const notify = useNotify()
  const [version, setVersion] = useState(0)
  const [dialog, setDialog] = useState(null)
  const query = useAsync(getSessionsOverview, `team:sessions:${version}`)
  const canClose = can('session.validate')
  const canEdit = can('session.edit')
  const canAssign = can('assignment.edit')
  const canEnroll = can('enrollment.confirm')
  const open = (kind, target) => setDialog({ kind, target })
  const close = () => setDialog(null)
  const done = (message) => {
    setDialog(null)
    setVersion((value) => value + 1)
    notify(message)
  }
  const target = dialog?.target

  // Une session = une session : ses transitions, ses formateurs et sa clôture (contrôles du parcours G)
  // sont réunis ; le serveur vérifie chacune.
  const sessionActions = (view) => {
    const session = view.raw
    const { status, cohort } = session
    const groupActive = cohort?.status === 'active'
    const editable = ['draft', 'published', 'suspended', 'in_progress'].includes(status)
    const buttons = [
      canEnroll && ['published', 'in_progress'].includes(status) && ['enroll', 'Inscrire des apprenants', UserPlus],
      canEdit && editable && ['edit', 'Modifier', Pencil],
      canAssign && cohort && groupActive && ['trainers', 'Formateurs', UserCog],
      canEdit &&
        status === 'published' &&
        (session.registrationOpen
          ? ['closeRegistration', 'Fermer les préinscriptions', Lock]
          : ['openRegistration', 'Ouvrir les préinscriptions', DoorOpen]),
      canEdit && ['draft', 'suspended'].includes(status) && ['publish', status === 'suspended' ? 'Republier' : 'Publier', Upload],
      canEdit && status === 'published' && ['start', 'Démarrer', Play],
      canEdit && status === 'published' && ['suspend', 'Suspendre', CirclePause],
      canClose && status === 'in_progress' && groupActive && ['closeCohort', 'Clôturer', CalendarCheck],
      // Sessions antérieures au 22/12/2026 : groupe déjà clôturé ou archivé, session restée ouverte.
      canEdit && status === 'in_progress' && cohort && !groupActive && ['close', 'Terminer la session', CalendarCheck],
      canEdit && cohort?.status === 'closed' && ['archiveCohort', 'Archiver', Archive],
      canEdit && status === 'closed' && cohort?.status === 'archived' && ['archive', 'Archiver', Archive],
      canEdit && ['duplicate', 'Dupliquer', Copy],
      canEdit && status === 'draft' && ['delete', 'Supprimer', Trash2],
    ].filter(Boolean)
    return buttons.map(([kind, label, icon]) => (
      <Button
        key={kind}
        size="sm"
        variant="ghost"
        icon={icon}
        iconPosition="left"
        onClick={() =>
          open(
            kind,
            ['trainers', 'closeCohort', 'archiveCohort'].includes(kind)
              ? { ...cohort, session }
              : kind === 'enroll'
                ? { ...session, courseTitle: view.courseTitle, enrolled: view.enrolled }
                : session,
          )
        }
      >
        {label}
      </Button>
    ))
  }

  const transition = (action, message) => async (reason) => {
    await sessionTransition(target.id, action, typeof reason === 'string' ? reason : '')
    done(message)
  }

  return (
    <>
      <SpaceLoad query={query}>
        {(sessions) => {
          const groups = LIVE_GROUPS.map((group) => ({
            id: group.id,
            title: group.title,
            sessions: sessions
              .filter((session) => group.statuses.includes(session.status))
              .map((session) => ({
                id: session.id,
                raw: session,
                label: session.label,
                courseTitle: session.course?.title ?? '',
                start: session.start,
                end: session.end,
                mode: MODE_LABELS[session.mode],
                note:
                  session.status === 'published'
                    ? session.registrationOpen
                      ? 'Préinscriptions ouvertes'
                      : 'Préinscriptions fermées'
                    : null,
                status: labelOf(SESSION_STATUSES, session.status),
                capacity: session.capacity,
                enrolled: session.cohort?.studentsCount ?? 0,
                detail: organisationLine(session),
              })),
          }))
          return (
            <SessionsView
              groups={groups}
              occupancyLabel="Apprenants inscrits"
              empty={sessions.length === 0}
              sessionActions={canEdit || canClose || canAssign || canEnroll ? sessionActions : null}
              actions={
                (canEdit || can('settings.manage')) && (
                  <span className="flex flex-wrap gap-2">
                    {can('settings.manage') && (
                      <Button variant="secondary" icon={DoorOpen} iconPosition="left" onClick={() => open('rooms')}>
                        Salles
                      </Button>
                    )}
                    {canEdit && (
                      <Button icon={CalendarPlus} iconPosition="left" onClick={() => open('create')}>
                        Programmer une session
                      </Button>
                    )}
                  </span>
                )
              }
            />
          )
        }}
      </SpaceLoad>

      {dialog?.kind === 'create' && (
        <CreateSessionLoader onClose={close} onSaved={(session) => done(`Session « ${session.label} » créée en brouillon.`)} />
      )}
      {dialog?.kind === 'edit' && (
        <Loaded load={() => getSession(target.id)} loadKey={`session:${target.id}`} onClose={close}>
          {(session) => (
            <SessionDialog session={session} onClose={close} onSaved={(saved) => done(`Session « ${saved.label} » enregistrée.`)} />
          )}
        </Loaded>
      )}
      {dialog?.kind === 'duplicate' && (
        <Loaded
          load={async () => {
            const [session, courses] = await Promise.all([getSession(target.id), listCourses()])
            return { session, course: courses.find((item) => item.id === session.course.id) }
          }}
          loadKey={`session:${target.id}:copy`}
          onClose={close}
        >
          {({ session, course }) => (
            <SessionDialog
              template={session}
              course={course}
              onClose={close}
              onSaved={(saved) => done(`Session « ${saved.label} » créée en brouillon.`)}
            />
          )}
        </Loaded>
      )}
      {dialog?.kind === 'publish' && (
        <ConfirmDialog
          title={target.status === 'suspended' ? 'Republier la session' : 'Publier la session'}
          description={`${target.course?.title} · ${target.label}`}
          intro={SESSION_HINTS.publish}
          confirmLabel="Publier"
          icon={Upload}
          onClose={close}
          onConfirm={transition('publish', 'Session publiée.')}
        />
      )}
      {(dialog?.kind === 'openRegistration' || dialog?.kind === 'closeRegistration') && (
        <ConfirmDialog
          title={dialog.kind === 'openRegistration' ? 'Ouvrir les préinscriptions' : 'Fermer les préinscriptions'}
          description={`${target.course?.title} · ${target.label}`}
          intro={
            dialog.kind === 'openRegistration'
              ? 'La session sera proposée dans le formulaire de préinscription du site, si sa formation est publiée.'
              : 'La session ne sera plus proposée sur le site. Les demandes déjà reçues ne changent pas.'
          }
          confirmLabel={dialog.kind === 'openRegistration' ? 'Ouvrir' : 'Fermer'}
          icon={dialog.kind === 'openRegistration' ? DoorOpen : Lock}
          onClose={close}
          onConfirm={async () => {
            const opened = dialog.kind === 'openRegistration'
            await setRegistrationOpen(target.id, opened)
            done(opened ? 'Préinscriptions ouvertes.' : 'Préinscriptions fermées.')
          }}
        />
      )}
      {dialog?.kind === 'start' && (
        <ConfirmDialog
          title="Démarrer la session"
          description={`${target.course?.title} · ${target.label}`}
          intro={SESSION_HINTS.start}
          confirmLabel="Démarrer"
          icon={Play}
          onClose={close}
          onConfirm={transition('start', 'Session démarrée.')}
        />
      )}
      {dialog?.kind === 'suspend' && (
        <ReasonDialog
          title="Suspendre la session"
          description={`${target.course?.title} · ${target.label}`}
          intro="Les préinscriptions se ferment. La session pourra être republiée."
          confirmLabel="Suspendre"
          icon={CirclePause}
          onClose={close}
          onConfirm={transition('suspend', 'Session suspendue.')}
        />
      )}
      {dialog?.kind === 'close' && (
        <ConfirmDialog
          title="Terminer la session"
          description={`${target.course?.title} · ${target.label}`}
          intro={SESSION_HINTS.close}
          confirmLabel="Terminer"
          icon={CalendarCheck}
          onClose={close}
          onConfirm={transition('close', 'Session terminée.')}
        />
      )}
      {dialog?.kind === 'archive' && (
        <ConfirmDialog
          title="Archiver la session"
          description={`${target.course?.title} · ${target.label}`}
          intro={SESSION_HINTS.archive}
          confirmLabel="Archiver"
          icon={Archive}
          onClose={close}
          onConfirm={transition('archive', 'Session archivée.')}
        />
      )}
      {dialog?.kind === 'delete' && (
        <ConfirmDialog
          title="Supprimer le brouillon"
          description={`${target.course?.title} · ${target.label}`}
          intro={SESSION_HINTS.delete}
          confirmLabel="Supprimer"
          icon={Trash2}
          onClose={close}
          onConfirm={async () => {
            await deleteDraftSession(target.id)
            done('Brouillon de session supprimé.')
          }}
        />
      )}
      {dialog?.kind === 'trainers' && <TrainersDialog cohort={target} onClose={close} onChanged={() => setVersion((value) => value + 1)} />}
      {dialog?.kind === 'rooms' && <RoomsDialog onClose={close} />}
      {dialog?.kind === 'enroll' && (
        <EnrollStudentsDialog
          session={target}
          canOverride={can('capacity.override')}
          onClose={close}
          onDone={(count) => done(count > 1 ? `${count} apprenants inscrits et confirmés.` : 'Apprenant inscrit et confirmé.')}
        />
      )}
      {dialog?.kind === 'closeCohort' && (
        <CloseCohortDialog
          cohort={target}
          onClose={close}
          onClosed={() => done(`${target.session.label} clôturée : les parcours confirmés sont terminés.`)}
        />
      )}
      {dialog?.kind === 'archiveCohort' && (
        <ArchiveCohortDialog
          cohort={target}
          onClose={close}
          onArchived={() => done(`${target.session.label} archivée : ses données restent consultables.`)}
        />
      )}
    </>
  )
}

/** Charge l'objet à modifier avant d'ouvrir son formulaire ; une erreur s'affiche dans une fenêtre. */
function Loaded({ load, loadKey, onClose, children }) {
  const query = useAsync(load, loadKey)
  if (query.isLoading) return null
  if (query.isError) {
    return (
      <ConfirmDialog
        title="Chargement impossible"
        intro={query.error?.message ?? 'Réessayez dans un instant.'}
        confirmLabel="Réessayer"
        onClose={onClose}
        onConfirm={async () => query.retry()}
      />
    )
  }
  return children(query.data)
}

/** Nouvelle session : la formation se choisit parmi celles qui ne sont pas archivées. */
function CreateSessionLoader({ onClose, onSaved }) {
  return (
    <Loaded load={() => listCourses()} loadKey="courses:for-session" onClose={onClose}>
      {(courses) => (
        <SessionDialog courses={courses.filter((course) => course.status !== 'archived')} onClose={onClose} onSaved={onSaved} />
      )}
    </Loaded>
  )
}

/* ---------- Présentation commune ---------- */

/**
 * `sessionActions(session)` : boutons de l'espace réel selon les droits, ou rien ; `actions` : boutons de
 * l'en-tête. Une session = une session : sa ligne d'organisation résume formateur, salle et rythme.
 */
function SessionsView({ groups, occupancyLabel, empty = false, sessionActions = null, actions = null }) {
  return (
    <div className="flex flex-col gap-8">
      <SpaceHeader title="Sessions" actions={actions} />
      {empty && (
        <Panel>
          <p className="text-small text-muted">Aucune session enregistrée pour l’instant.</p>
        </Panel>
      )}
      {groups.map((group) =>
        group.sessions.length === 0 ? null : (
          <section key={group.id} aria-labelledby={`sessions-${group.id}`} className="flex flex-col gap-4">
            <h2 id={`sessions-${group.id}`} className="text-h4 font-semibold text-blue-800">
              {group.title}
            </h2>
            <ul className="grid grid-cols-1 gap-4 xl:grid-cols-2">
              {group.sessions.map((session) => (
                <li key={session.id} className="flex flex-col gap-5 rounded-xl border border-line bg-white p-5 md:p-6">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex flex-col gap-1">
                      <p className="text-caption text-muted">{session.label}</p>
                      <h3 className="text-h4 font-semibold text-blue-800">{session.courseTitle}</h3>
                      <p className="flex items-center gap-2 text-caption text-muted tabular">
                        <CalendarRange className="size-3.5" aria-hidden="true" />
                        {formatDateShort(session.start)} → {formatDateShort(session.end)}
                        {session.mode && ` · ${session.mode}`}
                      </p>
                      {session.note && <p className="text-caption font-semibold text-blue-600">{session.note}</p>}
                    </div>
                    <StatusPill tone={session.status.tone}>{session.status.label}</StatusPill>
                  </div>
                  {session.capacity > 0 && (
                    <div className="flex flex-col gap-2">
                      <p className="flex items-center justify-between text-small">
                        <span className="flex items-center gap-2 text-muted">
                          <Users className="size-4" aria-hidden="true" />
                          {occupancyLabel}
                        </span>
                        <span className="font-semibold text-text tabular">
                          {session.enrolled}/{session.capacity}
                        </span>
                      </p>
                      <Meter
                        value={session.enrolled / session.capacity}
                        label={occupancyLabel}
                        thresholds={{ warning: 0, danger: 0 }}
                        size="sm"
                      />
                    </div>
                  )}
                  <p className="flex items-start gap-2 border-t border-line pt-3 text-small text-muted">
                    <UserCog className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                    {session.detail || 'Formateur, salle et horaires à définir.'}
                  </p>
                  {sessionActions && <SessionActionBar>{sessionActions(session)}</SessionActionBar>}
                </li>
              ))}
            </ul>
          </section>
        ),
      )}
    </div>
  )
}

function SessionActionBar({ children }) {
  if (!children) return null
  return (
    <div className="mt-auto border-t border-line pt-3">
      <div className="-ml-3.5 flex flex-wrap gap-y-1">{children}</div>
    </div>
  )
}

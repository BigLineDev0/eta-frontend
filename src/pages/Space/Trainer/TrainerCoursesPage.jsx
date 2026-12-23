import { BookOpen } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Panel, PanelEmpty } from '@/components/app/Panel'
import { SpaceHeader } from '@/components/app/SpaceHeader'
import { StatusPill } from '@/components/app/StatusPill'
import { env } from '@/config/env'
import { SPACE_ROUTES } from '@/config/routes'
import { COURSE_STATUSES, labelOf, PROPOSAL_STATUSES } from '@/config/statusLabels'
import { useAsync } from '@/hooks/useAsync'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { listCourses, listProposals } from '@/services/organizationService'
import PendingScreen from '../PendingScreen'
import { SpaceLoad } from '../SpaceLoad'

/**
 * Formations enseignées par le formateur : il en consulte le contenu officiel et propose des
 * modifications, que le responsable ou l'administrateur relit avant de les appliquer.
 */
export default function TrainerCoursesPage() {
  useDocumentMeta({ title: 'Contenu des formations · Espace formateur' })
  if (!env.liveSpaces) return <PendingScreen space="trainer" title="Contenu des formations" />
  return <LiveCourses />
}

function LiveCourses() {
  const query = useAsync(() => Promise.all([listCourses(), listProposals()]), 'trainer:courses')
  return (
    <div className="flex flex-col gap-6">
      <SpaceHeader title="Contenu des formations" />
      <SpaceLoad query={query}>
        {([courses, proposals]) =>
          courses.length === 0 ? (
            <Panel>
              <PanelEmpty>Aucune formation : vous n’êtes affecté à aucune session en cours ou à venir.</PanelEmpty>
            </Panel>
          ) : (
            <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {courses.map((course) => {
                const pending = proposals.find((item) => item.course.id === course.id && item.status === 'pending')
                const status = labelOf(COURSE_STATUSES, course.status)
                return (
                  <li key={course.id} className="flex">
                    <Link
                      to={SPACE_ROUTES.trainer.course(course.id)}
                      className="flex flex-1 flex-col gap-4 rounded-xl border border-line bg-white p-5 transition-[border-color,box-shadow] hover:border-blue-200 hover:shadow-sm"
                    >
                      <span className="flex items-start justify-between gap-3">
                        <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-blue-100 text-blue-800">
                          <BookOpen className="size-5" aria-hidden="true" />
                        </span>
                        <StatusPill tone={status.tone}>{status.label}</StatusPill>
                      </span>
                      <span className="flex flex-col gap-1">
                        <span className="text-body font-semibold text-text">{course.title}</span>
                        <span className="text-small text-muted">Code {course.code}</span>
                      </span>
                      {pending && (
                        <StatusPill tone={PROPOSAL_STATUSES.pending.tone} className="self-start">
                          Proposition {PROPOSAL_STATUSES.pending.label.toLowerCase()}
                        </StatusPill>
                      )}
                    </Link>
                  </li>
                )
              })}
            </ul>
          )
        }
      </SpaceLoad>
    </div>
  )
}

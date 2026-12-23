import { CircleCheck, CircleDot, ExternalLink, FileText, Link2, Lock, PlayCircle, PenLine } from 'lucide-react'
import { useState } from 'react'
import { ModuleTrack } from '@/components/app/ModuleTrack'
import { useNotify } from '@/components/app/notifyContext'
import { Panel } from '@/components/app/Panel'
import { SpaceHeader } from '@/components/app/SpaceHeader'
import { StatusPill } from '@/components/app/StatusPill'
import { CheckboxField } from '@/components/ui/form/Inputs'
import { env } from '@/config/env'
import { RESOURCE_KINDS } from '@/config/statusLabels'
import { resourcesFor } from '@/demo/fixtures'
import { programProgress } from '@/demo/selectors'
import { formatDate } from '@/demo/time'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { getMyProgram, setLessonDone } from '@/services/learnerService'
import { cn } from '@/utils/cn'
import { LearnerLoad } from './LearnerLoad'
import { useLearnerQuery } from './useLearnerQuery'
import { useLearnerSpace } from './useLearnerSpace'

/** Icône par type de ressource (codes du prototype et de l'API). */
const RESOURCE_ICONS = { pdf: FileText, document: FileText, video: PlayCircle, exercice: PenLine, exercise: PenLine, link: Link2 }
const MODULE_STATES = {
  done: { label: 'Validé', tone: 'success' },
  current: { label: 'En cours', tone: 'accent' },
  upcoming: { label: 'À venir', tone: 'neutral' },
}

export default function LearnerCoursePage() {
  useDocumentMeta({ title: 'Ma formation · Espace apprenant' })
  return env.liveSpaces ? <LiveCourse /> : <DemoCourse />
}

/** Prototype : ressources d'exemple, non téléchargeables. */
function DemoCourse() {
  const { promotion, course, session, notify } = useLearnerSpace()
  const progress = programProgress(promotion)
  return (
    <CourseView
      title={course.title}
      description={`${promotion.short} · du ${formatDate(session.start)} au ${formatDate(session.end)}`}
      modules={progress.modules.map((module) => ({
        ...module,
        locked: module.state === 'upcoming',
        resources:
          module.state === 'upcoming'
            ? []
            : resourcesFor(course, module.index).map((resource) => ({
                id: resource.id,
                title: resource.title,
                meta: resource.meta,
                kind: resource.type,
                onClick: () => notify('Ressource d’exemple : le téléchargement sera actif avec la plateforme.'),
              })),
      }))}
    />
  )
}

/** « PDF · 1,2 Mo », « Vidéo », « Lien »… */
function resourceMeta(resource) {
  const parts = [resource.fileType ? resource.fileType.toUpperCase() : (RESOURCE_KINDS[resource.kind] ?? resource.kind)]
  if (resource.fileSize) {
    const size = resource.fileSize / 1_048_576
    parts.push(size >= 1 ? `${size.toFixed(1).replace('.', ',')} Mo` : `${Math.max(1, Math.round(resource.fileSize / 1024))} Ko`)
  }
  return parts.join(' · ')
}

const toResourceItem = (resource) => ({
  id: resource.id,
  title: resource.title,
  meta: resourceMeta(resource),
  kind: resource.kind,
  href: resource.href,
})

/** Espace réel : programme de la session et ressources publiées par le formateur. */
function LiveCourse() {
  const notify = useNotify()
  // Leçons cochées pendant la visite, par-dessus celles du serveur.
  const [lessons, setLessons] = useState({})
  const query = useLearnerQuery('program', async (enrollment) => ({ program: await getMyProgram(enrollment) }))
  return (
    <LearnerLoad query={query}>
      {({ enrollment, program }) => {
        const { session } = enrollment
        const isDone = (module, topic) => lessons[`${module.id}:${topic}`] ?? module.topicsDone.includes(topic)
        const toggle = async (module, topic) => {
          const key = `${module.id}:${topic}`
          const done = !isDone(module, topic)
          setLessons((current) => ({ ...current, [key]: done }))
          try {
            await setLessonDone({ enrollmentId: enrollment.id, moduleId: module.id, topic, done })
          } catch (error) {
            setLessons((current) => ({ ...current, [key]: !done }))
            notify(`Leçon non enregistrée : ${error.message}`)
          }
        }
        const period = session.start && session.end ? ` · du ${formatDate(session.start)} au ${formatDate(session.end)}` : ''
        return (
          <CourseView
            title={enrollment.course.title}
            description={`${enrollment.promotionLabel ?? session.label}${period}`}
            modules={(program?.modules ?? []).map((module) => ({
              ...module,
              locked: module.state === 'upcoming' && module.resources.length === 0,
              resources: module.resources.map(toResourceItem),
            }))}
            lessons={{ isDone, toggle, editable: ['confirmed', 'suspended'].includes(enrollment.status) }}
            otherResources={(program?.otherResources ?? []).map(toResourceItem)}
          />
        )
      }}
    </LearnerLoad>
  )
}

function ResourceItem({ resource }) {
  const Icon = RESOURCE_ICONS[resource.kind] ?? FileText
  const className =
    'flex w-full items-center gap-3 rounded-lg border border-line px-3 py-2.5 text-left transition-colors hover:border-blue-200 hover:bg-blue-100/40'
  const content = (
    <>
      <Icon className="size-5 shrink-0 text-blue-600" aria-hidden="true" />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-small font-medium text-text">{resource.title}</span>
        <span className="text-caption text-muted">{resource.meta}</span>
      </span>
      {resource.href && <ExternalLink className="size-4 shrink-0 text-subtle" aria-hidden="true" />}
    </>
  )
  if (resource.href) {
    return (
      <a href={resource.href} target="_blank" rel="noopener noreferrer" className={className}>
        {content}
        <span className="sr-only"> (s’ouvre dans un nouvel onglet)</span>
      </a>
    )
  }
  return (
    <button type="button" onClick={resource.onClick} className={className}>
      {content}
    </button>
  )
}

/** Leçons d'un module, à cocher une fois étudiées : repère personnel de l'apprenant. */
function LessonList({ module, lessons }) {
  return (
    <ul className="flex flex-col">
      {module.topics.map((topic) => (
        <li key={topic}>
          <CheckboxField
            label={topic}
            checked={lessons.isDone(module, topic)}
            disabled={!lessons.editable}
            onChange={() => lessons.toggle(module, topic)}
          />
        </li>
      ))}
    </ul>
  )
}

function CourseView({ title, description, modules, otherResources = [], lessons = null }) {
  const total = modules.reduce((sum, module) => sum + module.topics.length, 0)
  const done = lessons ? modules.reduce((sum, module) => sum + module.topics.filter((topic) => lessons.isDone(module, topic)).length, 0) : 0
  return (
    <div className="flex flex-col gap-8">
      <SpaceHeader title={title} meta={description} />

      {modules.length > 0 && (
        <Panel title="Progression du programme">
          <ModuleTrack modules={modules} showLabels />
          {lessons && total > 0 && (
            <p className="mt-4 text-small text-muted" aria-live="polite">
              <span className="font-semibold text-text tabular">
                {done} leçon{done > 1 ? 's' : ''} sur {total}
              </span>{' '}
              marquée{done > 1 ? 's' : ''} comme étudiée{done > 1 ? 's' : ''}. C’est votre repère : il ne compte pas dans vos résultats.
            </p>
          )}
        </Panel>
      )}

      <ol className="flex flex-col gap-4">
        {modules.map((module) => {
          const StateIcon = module.state === 'done' ? CircleCheck : module.state === 'current' ? CircleDot : Lock
          return (
            <li
              key={module.index}
              className={cn(
                'rounded-xl border bg-white',
                module.state === 'current' ? 'border-blue-200 shadow-sm ring-1 ring-blue-100' : 'border-line',
              )}
            >
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 p-5 md:px-6">
                <StateIcon
                  className={cn(
                    'size-5 shrink-0',
                    { done: 'text-success', current: 'text-orange-500', upcoming: 'text-disabled' }[module.state],
                  )}
                  aria-hidden="true"
                />
                <div className="flex min-w-0 flex-1 flex-col">
                  <p className="text-caption font-semibold text-muted tabular">Module {module.index + 1}</p>
                  <h2 className="text-h4 font-semibold text-blue-800">{module.title}</h2>
                </div>
                <StatusPill tone={MODULE_STATES[module.state].tone}>{MODULE_STATES[module.state].label}</StatusPill>
              </div>

              <div className="grid grid-cols-1 gap-6 border-t border-line p-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] md:px-6">
                <div className="flex flex-col gap-2">
                  <p className="text-caption font-semibold text-muted">Au programme</p>
                  {lessons && !module.locked && module.topics.length > 0 ? (
                    <LessonList module={module} lessons={lessons} />
                  ) : module.topics.length > 0 ? (
                    <ul className="flex flex-col gap-1.5">
                      {module.topics.map((topic) => (
                        <li key={topic} className="flex items-center gap-2 text-small text-text">
                          <span aria-hidden="true" className="size-1.5 rounded-full bg-blue-800" />
                          {topic}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-small text-muted">Contenu détaillé communiqué par votre formateur.</p>
                  )}
                </div>
                {module.locked ? (
                  <p className="flex items-center gap-2 self-start rounded-lg bg-surface px-4 py-3 text-small text-muted">
                    <Lock className="size-4" aria-hidden="true" />
                    Les ressources s’ouvrent au démarrage du module.
                  </p>
                ) : (
                  <div className="flex flex-col gap-2">
                    <p className="text-caption font-semibold text-muted">Ressources</p>
                    {module.resources.length > 0 ? (
                      <ul className="flex flex-col gap-2">
                        {module.resources.map((resource) => (
                          <li key={resource.id}>
                            <ResourceItem resource={resource} />
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-small text-muted">Aucune ressource publiée pour ce module pour le moment.</p>
                    )}
                  </div>
                )}
              </div>
            </li>
          )
        })}
      </ol>

      {otherResources.length > 0 && (
        <Panel title="Autres ressources">
          <ul className="grid grid-cols-1 gap-2 md:grid-cols-2">
            {otherResources.map((resource) => (
              <li key={resource.id}>
                <ResourceItem resource={resource} />
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </div>
  )
}

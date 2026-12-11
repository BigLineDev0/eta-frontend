import { CircleCheck, CircleDot, FileText, Lock, PlayCircle, PenLine } from 'lucide-react'
import { ModuleTrack } from '@/components/app/ModuleTrack'
import { Panel } from '@/components/app/Panel'
import { SpaceHeader } from '@/components/app/SpaceHeader'
import { StatusPill } from '@/components/app/StatusPill'
import { resourcesFor } from '@/demo/fixtures'
import { programProgress } from '@/demo/selectors'
import { formatDate } from '@/demo/time'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { cn } from '@/utils/cn'
import { useLearnerSpace } from './useLearnerSpace'

const RESOURCE_ICONS = { pdf: FileText, video: PlayCircle, exercice: PenLine }
const MODULE_STATES = {
  done: { label: 'Validé', tone: 'success' },
  current: { label: 'En cours', tone: 'accent' },
  upcoming: { label: 'À venir', tone: 'neutral' },
}

export default function LearnerCoursePage() {
  useDocumentMeta({ title: 'Ma formation · Espace apprenant' })
  const { promotion, course, session, notify } = useLearnerSpace()
  const progress = programProgress(promotion)

  return (
    <div className="flex flex-col gap-8">
      <SpaceHeader
        eyebrow="Ma formation"
        title={course.title}
        description={`${promotion.short} · du ${formatDate(session.start)} au ${formatDate(session.end)}. Supports, vidéos et exercices de chaque module.`}
      />

      <Panel title="Progression du programme">
        <ModuleTrack modules={progress.modules} showLabels />
      </Panel>

      <ol className="flex flex-col gap-4">
        {progress.modules.map((module) => {
          const open = module.state !== 'upcoming'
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

              <div className="grid gap-6 border-t border-line p-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] md:px-6">
                <div className="flex flex-col gap-2">
                  <p className="text-caption font-semibold text-muted">Au programme</p>
                  <ul className="flex flex-col gap-1.5">
                    {module.topics.map((topic) => (
                      <li key={topic} className="flex items-center gap-2 text-small text-text">
                        <span aria-hidden="true" className="size-1.5 rounded-full bg-blue-800" />
                        {topic}
                      </li>
                    ))}
                  </ul>
                </div>
                {open ? (
                  <div className="flex flex-col gap-2">
                    <p className="text-caption font-semibold text-muted">Ressources</p>
                    <ul className="flex flex-col gap-2">
                      {resourcesFor(course, module.index).map((resource) => {
                        const Icon = RESOURCE_ICONS[resource.type]
                        return (
                          <li key={resource.id}>
                            <button
                              type="button"
                              onClick={() => notify('Ressource d’exemple : le téléchargement sera actif avec la plateforme.')}
                              className="flex w-full items-center gap-3 rounded-lg border border-line px-3 py-2.5 text-left transition-colors hover:border-blue-200 hover:bg-blue-100/40"
                            >
                              <Icon className="size-5 shrink-0 text-blue-600" aria-hidden="true" />
                              <span className="flex min-w-0 flex-col">
                                <span className="truncate text-small font-medium text-text">{resource.title}</span>
                                <span className="text-caption text-muted">{resource.meta}</span>
                              </span>
                            </button>
                          </li>
                        )
                      })}
                    </ul>
                  </div>
                ) : (
                  <p className="flex items-center gap-2 self-start rounded-lg bg-surface px-4 py-3 text-small text-muted">
                    <Lock className="size-4" aria-hidden="true" />
                    Les ressources s’ouvrent au démarrage du module.
                  </p>
                )}
              </div>
            </li>
          )
        })}
      </ol>
    </div>
  )
}

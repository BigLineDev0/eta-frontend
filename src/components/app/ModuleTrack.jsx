import { cn } from '@/utils/cn'

/**
 * Progression d'un programme en modules : un segment par module
 * (validé, en cours, à venir), sur fond clair ou foncé.
 */
export function ModuleTrack({ modules, tone = 'light', showLabels = false, compact = false, className }) {
  const dark = tone === 'dark'
  const done = modules.filter((module) => module.state === 'done').length
  const current = modules.find((module) => module.state === 'current')
  return (
    <div className={cn('flex flex-col gap-2.5', className)}>
      <ol
        className="flex gap-1.5"
        aria-label={`Programme : ${done} module${done > 1 ? 's' : ''} validé${done > 1 ? 's' : ''} sur ${modules.length}`}
      >
        {modules.map((module) => (
          <li key={module.index} className="flex min-w-0 flex-1 flex-col gap-2" title={module.title}>
            <span
              className={cn(
                'relative h-2 overflow-hidden rounded-full',
                module.state === 'done' && (dark ? 'bg-white' : 'bg-blue-800'),
                module.state === 'current' && (dark ? 'bg-white/20' : 'bg-blue-100'),
                module.state === 'upcoming' && (dark ? 'bg-white/12' : 'bg-sunken'),
              )}
            >
              {module.state === 'current' && <span className="absolute inset-y-0 left-0 w-1/2 rounded-full bg-orange-500" />}
              <span className="sr-only">
                {module.title} : {module.state === 'done' ? 'validé' : module.state === 'current' ? 'en cours' : 'à venir'}
              </span>
            </span>
            {showLabels && (
              <span className={cn('hidden truncate text-caption md:block', module.state === 'upcoming' ? 'text-subtle' : 'text-text')}>
                {module.title}
              </span>
            )}
          </li>
        ))}
      </ol>
      <p className={cn('text-caption', dark ? 'text-blue-200' : 'text-muted', compact && 'sr-only')}>
        <span className={cn('font-semibold', dark ? 'text-white' : 'text-text')}>
          {done} module{done > 1 ? 's' : ''} validé{done > 1 ? 's' : ''} sur {modules.length}
        </span>
        {current && <> · en cours : {current.title}</>}
      </p>
    </div>
  )
}

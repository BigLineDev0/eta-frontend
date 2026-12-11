import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { cn } from '@/utils/cn'

/**
 * Bloc de contenu des espaces : surface blanche, filet fin, rayon 12.
 * `action` : { label, to } pour un lien « Tout voir » en en-tête ; `flush` : contenu sans marge intérieure.
 */
export function Panel({
  title,
  description,
  action,
  headerExtra,
  flush = false,
  as: Component = 'section',
  className,
  bodyClassName,
  children,
  id,
}) {
  const headingId = id ? `${id}-title` : undefined
  return (
    <Component aria-labelledby={headingId} className={cn('flex flex-col rounded-xl border border-line bg-white', className)}>
      {(title || action || headerExtra) && (
        <header className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 px-5 pt-5 md:px-6 md:pt-6">
          <div className="flex min-w-0 flex-col gap-1">
            {title && (
              <h2 id={headingId} className="text-h4 font-semibold text-blue-800">
                {title}
              </h2>
            )}
            {description && <p className="text-small text-muted">{description}</p>}
          </div>
          {headerExtra}
          {action && (
            <Link
              to={action.to}
              className="group inline-flex items-center gap-1.5 rounded-sm text-small font-semibold text-blue-600 hover:text-blue-800"
            >
              {action.label}
              <ArrowRight className="size-3.5 transition-transform duration-300 group-hover:translate-x-0.5" aria-hidden="true" />
            </Link>
          )}
        </header>
      )}
      <div className={cn('flex flex-1 flex-col', !flush && 'p-5 md:p-6', bodyClassName)}>{children}</div>
    </Component>
  )
}

/** Ligne vide d'un panneau (rien à faire, rien à afficher). */
export function PanelEmpty({ icon: Icon, children }) {
  return (
    <p className="flex flex-1 items-center gap-3 rounded-lg bg-surface px-4 py-5 text-small text-muted">
      {Icon && <Icon className="size-5 shrink-0 text-success" aria-hidden="true" />}
      {children}
    </p>
  )
}

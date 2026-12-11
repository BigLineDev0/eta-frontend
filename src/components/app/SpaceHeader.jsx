import { cn } from '@/utils/cn'

/** En-tête des pages d'un espace : surtitre, titre Montserrat, description, actions à droite. */
export function SpaceHeader({ eyebrow, title, description, actions, className }) {
  return (
    <header className={cn('flex flex-col gap-5 md:flex-row md:items-end md:justify-between', className)}>
      <div className="flex min-w-0 flex-col gap-2">
        {eyebrow && <p className="text-overline font-semibold tracking-[0.12em] text-orange-700 uppercase">{eyebrow}</p>}
        <h1 className="font-display text-h2 font-extrabold text-blue-800">{title}</h1>
        {description && <p className="max-w-[68ch] text-body text-muted">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-3">{actions}</div>}
    </header>
  )
}

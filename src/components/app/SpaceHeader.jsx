import { useLocation } from 'react-router-dom'
import { Breadcrumb } from '@/components/common/Breadcrumb'
import { cn } from '@/utils/cn'
import { useSpaceShell } from './shell/spaceShellContext'

/** Fil d'Ariane déduit du menu : Accueil › module (s'il s'agit d'une fiche) › page courante. */
function useCrumbs(title) {
  const { home, items } = useSpaceShell()
  const { pathname } = useLocation()
  if (!home) return null
  const homeLabel = items.find((item) => item.to === home)?.label ?? 'Tableau de bord'
  if (pathname === home) return [{ label: 'Accueil', to: home }, { label: homeLabel }]
  const module = items
    .filter((item) => item.to !== home && (pathname === item.to || pathname.startsWith(`${item.to}/`)))
    .sort((a, b) => b.to.length - a.to.length)[0]
  const crumbs = [{ label: 'Accueil', to: home }]
  if (module && module.to !== pathname) crumbs.push({ label: module.label, to: module.to })
  crumbs.push({ label: typeof title === 'string' ? title : (module?.label ?? '') })
  return crumbs
}

/** En-tête des pages d'un espace : fil d'Ariane, titre, description, actions à droite. `meta` : état ou référence. */
export function SpaceHeader({ title, meta, description, actions, className }) {
  const crumbs = useCrumbs(title)
  return (
    <header className={cn('flex flex-col gap-4 md:flex-row md:items-end md:justify-between', className)}>
      <div className="flex min-w-0 flex-col gap-2">
        {crumbs && <Breadcrumb items={crumbs} />}
        <h1 className="font-display text-h3 font-extrabold text-blue-900 md:text-[1.875rem] md:leading-10">{title}</h1>
        {meta && <p className="text-small font-medium text-text">{meta}</p>}
        {description && <p className="max-w-[76ch] text-body text-muted">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-3">{actions}</div>}
    </header>
  )
}

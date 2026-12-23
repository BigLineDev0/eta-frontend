import { LogOut } from 'lucide-react'
import { Link, NavLink } from 'react-router-dom'
import symbolPng from '@/assets/brand/logo-symbole-couleur.png'
import symbolWebp from '@/assets/brand/logo-symbole-couleur.webp'
import { Logo } from '@/components/common/Logo'
import { ROUTES } from '@/config/routes'
import { cn } from '@/utils/cn'
import { Avatar } from '../Avatar'

const SPACE_LABELS = { learner: 'Espace apprenant', trainer: 'Espace formateur', team: 'Espace équipe' }

/** Entrées regroupées par thème (`group`), dans l'ordre de la navigation. */
function groupsOf(items) {
  const groups = []
  for (const item of items) {
    const last = groups.at(-1)
    if (last && last.title === (item.group ?? null)) last.items.push(item)
    else groups.push({ title: item.group ?? null, items: [item] })
  }
  return groups
}

/**
 * Barre latérale des espaces : logo (lien vers le site de l'académie), navigation par thème, utilisateur
 * connecté en bas.
 * Elle tient dans la hauteur de l'écran : les lignes se resserrent sur les écrans bas (`short:`). Si la
 * place manque malgré tout, la liste glisse sans barre de défilement et s'estompe au bord.
 * `collapsed` (grand écran) : icônes seules, libellé en infobulle et pour les lecteurs d'écran ; le logo
 * cède la place au symbole officiel, sur fond blanc, sans retouche.
 */
export function Sidebar({ profile, profileTo, items, onNavigate, onSignOut, signOutLabel = 'Se déconnecter', collapsed = false }) {
  return (
    <div className="on-dark flex h-full flex-col bg-blue-900 text-white">
      <div className={cn('flex h-[72px] shrink-0 items-center border-b border-white/10', collapsed ? 'justify-center px-2' : 'px-5')}>
        <Link
          to={ROUTES.home}
          onClick={onNavigate}
          aria-label="Elite Tech Academy : site de l’académie"
          title={collapsed ? 'Site de l’académie' : undefined}
          className="rounded-md"
        >
          {collapsed ? (
            <span className="grid size-11 place-items-center rounded-lg bg-white">
              <picture>
                <source srcSet={symbolWebp} type="image/webp" />
                <img src={symbolPng} width={107} height={96} alt="" className="h-8 w-auto" decoding="async" />
              </picture>
            </span>
          ) : (
            <Logo variant="white" linked={false} />
          )}
        </Link>
      </div>

      <nav
        aria-label={SPACE_LABELS[profile.space]}
        className={cn('nav-fade min-h-0 flex-1 py-3 short:py-2', collapsed ? 'px-2' : 'px-3')}
        data-lenis-prevent
      >
        {groupsOf(items).map((group, index) => (
          <div
            key={group.title ?? 'main'}
            className={cn(index > 0 && (collapsed ? 'mt-2 border-t border-white/10 pt-2' : 'mt-4 short:mt-2'))}
          >
            {group.title && !collapsed && (
              <p className="px-3 pb-1.5 text-[0.6875rem] font-semibold tracking-[0.12em] text-blue-200/80 uppercase short:pb-1">
                {group.title}
              </p>
            )}
            <ul className="flex flex-col gap-0.5 short:gap-0">
              {group.items.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    onClick={onNavigate}
                    title={collapsed ? item.label : undefined}
                    className={({ isActive }) =>
                      cn(
                        'relative flex h-9 items-center gap-3 rounded-md text-small transition-colors duration-150 short:h-8',
                        collapsed ? 'justify-center px-0' : 'px-3',
                        isActive
                          ? 'bg-white/12 font-semibold text-white before:absolute before:inset-y-2 before:left-0 before:w-[3px] before:rounded-r-full before:bg-orange-500'
                          : 'text-blue-100 hover:bg-white/8 hover:text-white',
                      )
                    }
                  >
                    <item.icon className="size-[18px] shrink-0" aria-hidden="true" />
                    <span className={collapsed ? 'sr-only' : 'truncate'}>{item.label}</span>
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div
        className={cn('mb-3 flex shrink-0 items-center gap-1 rounded-lg bg-white/8 p-1 short:mb-2', collapsed ? 'mx-2 flex-col' : 'mx-3')}
      >
        <Link
          to={profileTo}
          onClick={onNavigate}
          title={collapsed ? `Mon profil · ${profile.name}` : 'Mon profil'}
          className={cn('flex min-w-0 items-center gap-3 rounded-md p-1.5 transition-colors hover:bg-white/10', !collapsed && 'flex-1')}
        >
          <Avatar name={profile.name} photo={profile.photo} size="sm" inverse />
          <span className={collapsed ? 'sr-only' : 'flex min-w-0 flex-col'}>
            <span className="truncate text-small font-semibold text-white">{profile.name}</span>
            <span className="text-caption leading-tight text-blue-200">{profile.title}</span>
          </span>
        </Link>
        <button
          type="button"
          onClick={onSignOut}
          aria-label={signOutLabel}
          title={signOutLabel}
          className="grid size-9 shrink-0 place-items-center rounded-md text-blue-200 transition-colors hover:bg-white/10 hover:text-white"
        >
          <LogOut className="size-[18px]" aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}

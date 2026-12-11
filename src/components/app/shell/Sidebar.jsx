import { ArrowUpRight, LogOut } from 'lucide-react'
import { Link, NavLink } from 'react-router-dom'
import { Logo } from '@/components/common/Logo'
import { ROUTES } from '@/config/routes'
import { navFor } from '@/demo/profiles'
import { cn } from '@/utils/cn'
import { Avatar } from '../Avatar'

const SPACE_LABELS = { learner: 'Espace apprenant', trainer: 'Espace formateur', team: 'Espace équipe' }

/**
 * Barre latérale des espaces : bleu nuit de la marque, logo blanc officiel,
 * carte profil en verre dépoli, navigation (repère orange sur l'entrée active).
 */
export function Sidebar({ profile, onNavigate, onSignOut }) {
  const items = navFor(profile)

  return (
    <div className="on-dark flex h-full flex-col bg-blue-900 text-white">
      <div className="flex items-center px-5 pt-5 pb-4">
        <Link to={profile.home} onClick={onNavigate} aria-label={`${SPACE_LABELS[profile.space]} : accueil`} className="rounded-md">
          <Logo variant="white" linked={false} />
        </Link>
      </div>

      <div className="glass-dark mx-4 flex items-center gap-3 rounded-xl p-3">
        <Avatar name={profile.name} inverse />
        <div className="flex min-w-0 flex-col">
          <p className="truncate text-small font-semibold text-white">{profile.name}</p>
          <p className="truncate text-caption text-blue-200">{profile.title}</p>
        </div>
      </div>

      <nav aria-label={SPACE_LABELS[profile.space]} className="mt-6 flex-1 overflow-y-auto px-3" data-lenis-prevent>
        <p className="px-3 pb-2 text-overline font-semibold tracking-[0.12em] text-blue-200/80 uppercase">{SPACE_LABELS[profile.space]}</p>
        <ul className="flex flex-col gap-0.5">
          {items.map((item) => (
            <li key={item.to}>
              <NavLink
                to={item.to}
                end={item.end}
                onClick={onNavigate}
                className={({ isActive }) =>
                  cn(
                    'group relative flex h-11 items-center gap-3 rounded-md px-3 text-small transition-colors duration-200',
                    isActive ? 'bg-white/10 font-semibold text-white' : 'font-medium text-blue-200 hover:bg-white/5 hover:text-white',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <span
                      aria-hidden="true"
                      className={cn(
                        'absolute top-2.5 bottom-2.5 left-0 w-0.5 rounded-full bg-orange-500 transition-opacity',
                        isActive ? 'opacity-100' : 'opacity-0',
                      )}
                    />
                    <item.icon
                      className={cn('size-[18px] shrink-0', isActive ? 'text-orange-400' : 'text-blue-200 group-hover:text-white')}
                      aria-hidden="true"
                    />
                    {item.label}
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <div className="flex flex-col gap-1 border-t border-white/10 px-3 py-4">
        <Link
          to={ROUTES.home}
          className="flex h-10 items-center gap-3 rounded-md px-3 text-small text-blue-200 transition-colors hover:bg-white/5 hover:text-white"
        >
          <ArrowUpRight className="size-4" aria-hidden="true" />
          Retour au site
        </Link>
        <button
          type="button"
          onClick={onSignOut}
          className="flex h-10 items-center gap-3 rounded-md px-3 text-left text-small text-blue-200 transition-colors hover:bg-white/5 hover:text-white"
        >
          <LogOut className="size-4" aria-hidden="true" />
          Changer de profil
        </button>
      </div>
    </div>
  )
}

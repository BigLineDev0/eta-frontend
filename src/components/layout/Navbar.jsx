import { LayoutDashboard, Menu, X } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { NavLink, useLocation, useMatches } from 'react-router-dom'
import { Logo } from '@/components/common/Logo'
import { Button } from '@/components/ui/Button'
import { ROUTES } from '@/config/routes'
import { MAIN_NAV } from '@/config/site'
import { useScrolled } from '@/hooks/useScrolled'
import { cn } from '@/utils/cn'
import { MobileMenu } from './MobileMenu'
import { useVisitor } from './useVisitor'

/** Entrées de la barre desktop (l'accueil reste accessible par le logo et le menu mobile). */
const DESKTOP_NAV = MAIN_NAV.filter((item) => !item.mobileOnly)

const EASE = 'duration-500 ease-out-soft'

/**
 * Liens principaux avec un repère de survol qui glisse d'un lien à l'autre
 * (souris et clavier). Le lien actif est souligné en orange.
 */
function NavLinks({ light }) {
  const [hover, setHover] = useState({ left: 0, width: 0, visible: false })

  const track = (event) => {
    const { offsetLeft, offsetWidth } = event.currentTarget
    setHover({ left: offsetLeft, width: offsetWidth, visible: true })
  }
  const hide = () => setHover((previous) => ({ ...previous, visible: false }))

  return (
    <ul className="relative flex items-center gap-1" onMouseLeave={hide}>
      <li
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute inset-y-1 left-0 rounded-md transition-[transform,width,opacity,background-color] duration-300 ease-out-soft',
          light ? 'bg-white/14' : 'bg-blue-800/[0.07]',
          hover.visible ? 'opacity-100' : 'opacity-0',
        )}
        style={{ width: hover.width, transform: `translateX(${hover.left}px)` }}
      />
      {DESKTOP_NAV.map((item) => (
        <li key={item.to} className="relative">
          <NavLink
            to={item.to}
            end={item.end}
            onMouseEnter={track}
            onFocus={track}
            onBlur={hide}
            className={({ isActive }) =>
              cn(
                'relative inline-flex h-11 items-center rounded-md px-3 text-[0.9375rem] transition-colors duration-300 xl:px-4',
                light
                  ? isActive
                    ? 'font-semibold text-white'
                    : 'font-medium text-white/80 hover:text-white'
                  : isActive
                    ? 'font-semibold text-blue-800'
                    : 'font-medium text-text hover:text-blue-800',
              )
            }
          >
            {({ isActive }) => (
              <>
                {item.label}
                <span
                  aria-hidden="true"
                  className={cn(
                    'absolute inset-x-3 bottom-1.5 h-0.5 xl:inset-x-4 origin-left rounded-full bg-orange-500 transition-transform duration-300 ease-out-soft',
                    isActive ? 'scale-x-100' : 'scale-x-0',
                  )}
                />
              </>
            )}
          </NavLink>
        </li>
      ))}
    </ul>
  )
}

/**
 * Boutons de compte : « Se connecter » et « S'inscrire » pour un visiteur, « Mon espace » pour une
 * personne connectée. Pendant la lecture de la session, la place est réservée sans rien afficher.
 */
function HeaderAccount({ light }) {
  const visitor = useVisitor()
  if (visitor.state === 'member') {
    return (
      <div className="hidden xs:block">
        <Button variant={light ? 'inverse' : 'primary'} to={visitor.home} icon={LayoutDashboard} iconPosition="left">
          Mon espace
        </Button>
      </div>
    )
  }
  const hidden = visitor.state === 'checking' && 'invisible'
  return (
    <>
      {/* Conteneurs dédiés : la visibilité responsive ne doit pas entrer en conflit avec le display du bouton. */}
      <div className={cn('hidden lg:block', hidden)} aria-hidden={hidden ? true : undefined}>
        <Button variant={light ? 'light' : 'secondary'} to={ROUTES.login} tabIndex={hidden ? -1 : undefined}>
          Se connecter
        </Button>
      </div>
      <div className={cn('hidden xs:block', hidden)} aria-hidden={hidden ? true : undefined}>
        <Button variant={light ? 'inverse' : 'primary'} to={ROUTES.preRegistration} tabIndex={hidden ? -1 : undefined}>
          S’inscrire
        </Button>
      </div>
    </>
  )
}

/*
 * Header public, fixe.
 * - En haut de page : transparent, posé sur la première section (qui remonte dessous).
 *   Sur une bannière bleue (route `handle.headerOnDark`), logo et liens passent en blanc.
 * - Au défilement : la barre se détache en capsule flottante de verre dépoli
 *   (marge, rétrécissement, rayon 12, flou et ombre animés).
 * Navigation dès 900 px (« Se connecter » dès 1100 px) ; en dessous : logo, « S'inscrire » (dès 380 px) et menu.
 * Une personne connectée voit « Mon espace » à la place des deux boutons.
 */
export function Navbar() {
  const scrolled = useScrolled(24)
  const matches = useMatches()
  const onDarkRoute = matches.some((match) => match.handle?.headerOnDark)
  const { pathname } = useLocation()
  const toggleRef = useRef(null)
  // Le menu est ouvert « pour une page » : toute navigation le referme sans effet de bord.
  const [openedOn, setOpenedOn] = useState(null)
  const menuOpen = openedOn === pathname

  const floating = scrolled && !menuOpen
  const light = onDarkRoute && !scrolled && !menuOpen

  const closeMenu = useCallback(() => setOpenedOn(null), [])

  // Ferme le menu si l'écran repasse en navigation complète.
  useEffect(() => {
    const media = window.matchMedia('(min-width: 900px)')
    const onChange = (event) => event.matches && setOpenedOn(null)
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])

  return (
    <header className="fixed inset-x-0 top-0 z-50">
      <div
        className={cn(
          'border-b transition-[padding,background-color,border-color]',
          EASE,
          menuOpen ? 'border-line bg-white' : 'border-transparent',
          floating ? 'px-3 pt-3 md:px-4' : 'px-0 pt-0',
        )}
      >
        <div
          className={cn(
            'mx-auto border transition-[max-width,background-color,border-color,box-shadow,border-radius,backdrop-filter]',
            EASE,
            floating
              ? 'glass-nav max-w-[1180px] rounded-xl'
              : 'max-w-[1248px] rounded-none border-transparent bg-transparent shadow-none backdrop-blur-none',
          )}
        >
          <div
            className={cn(
              'flex items-center justify-between gap-6 transition-[height,padding]',
              EASE,
              floating ? 'h-[68px] px-3 md:px-5' : 'h-20 px-4 md:px-6',
            )}
          >
            <Logo variant="adaptive" onDark={light} />

            <nav aria-label="Navigation principale" className="hidden nav:block">
              <NavLinks light={light} />
            </nav>

            <div className="flex items-center gap-3">
              <HeaderAccount light={light} />
              <button
                ref={toggleRef}
                type="button"
                onClick={() => setOpenedOn(menuOpen ? null : pathname)}
                aria-expanded={menuOpen}
                aria-controls="mobile-menu"
                aria-label={menuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
                className={cn(
                  'grid size-11 place-items-center rounded-md border transition-colors duration-300 nav:hidden',
                  light
                    ? 'border-white/40 bg-white/10 text-white hover:border-white'
                    : 'border-line-strong bg-white text-blue-800 hover:border-blue-800',
                )}
              >
                {menuOpen ? <X className="size-5" aria-hidden="true" /> : <Menu className="size-5" aria-hidden="true" />}
              </button>
            </div>
          </div>
        </div>
      </div>

      <MobileMenu open={menuOpen} onClose={closeMenu} returnFocusRef={toggleRef} />
    </header>
  )
}

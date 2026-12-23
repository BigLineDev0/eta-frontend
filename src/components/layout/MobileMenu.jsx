import { AnimatePresence, m } from 'framer-motion'
import { ArrowRight, LayoutDashboard, LogOut } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { NavLink } from 'react-router-dom'
import { useSmoothScroll } from '@/animations/smoothScrollContext'
import { EASE_OUT } from '@/animations/variants'
import { Button } from '@/components/ui/Button'
import { ROUTES } from '@/config/routes'
import { MAIN_NAV, SITE } from '@/config/site'
import { cn } from '@/utils/cn'
import { useVisitor } from './useVisitor'

/** Boutons de compte du menu mobile, selon que la personne est connectée ou non. */
function MenuAccount({ onClose }) {
  const visitor = useVisitor()
  if (visitor.state === 'checking') return <div className="mt-8 h-[116px]" aria-hidden="true" />
  if (visitor.state === 'member') {
    const logout = () => {
      onClose()
      visitor.logout()
    }
    return (
      <div className="mt-8 flex flex-col gap-3">
        <Button variant="primary" size="lg" to={visitor.home} icon={LayoutDashboard} iconPosition="left" fullWidth>
          Mon espace
        </Button>
        <Button variant="secondary" size="lg" icon={LogOut} iconPosition="left" onClick={logout} fullWidth>
          Se déconnecter
        </Button>
      </div>
    )
  }
  return (
    <div className="mt-8 flex flex-col gap-3">
      <Button variant="primary" size="lg" to={ROUTES.preRegistration} fullWidth>
        S’inscrire
      </Button>
      <Button variant="secondary" size="lg" to={ROUTES.login} fullWidth>
        Se connecter
      </Button>
    </div>
  )
}

/**
 * Menu mobile (< 900 px) : panneau sous le header, défilement de la page bloqué,
 * fermeture par Échap, focus piégé dans le panneau puis rendu au bouton d'ouverture.
 */
export function MobileMenu({ open, onClose, returnFocusRef }) {
  const panelRef = useRef(null)
  const lenis = useSmoothScroll()

  useEffect(() => {
    if (!open) return undefined
    const returnTarget = returnFocusRef?.current

    lenis?.stop()
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const focusables = () =>
      [returnTarget, ...(panelRef.current?.querySelectorAll('a[href], button:not([disabled])') ?? [])].filter(Boolean)

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose()
        return
      }
      if (event.key !== 'Tab') return
      const items = focusables()
      const first = items[0]
      const last = items[items.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', onKeyDown)
    const focusTimer = window.setTimeout(() => panelRef.current?.querySelector('a[href]')?.focus(), 50)

    return () => {
      window.clearTimeout(focusTimer)
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
      lenis?.start()
      returnTarget?.focus()
    }
  }, [open, onClose, lenis, returnFocusRef])

  return (
    <AnimatePresence>
      {open && (
        <m.div
          id="mobile-menu"
          ref={panelRef}
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.28, ease: EASE_OUT }}
          className="fixed inset-x-0 top-20 bottom-0 overflow-y-auto overscroll-contain bg-white nav:hidden"
          data-lenis-prevent
        >
          <nav aria-label="Navigation mobile" className="container-page flex min-h-full flex-col pt-4 pb-8">
            <ul className="flex flex-col">
              {MAIN_NAV.map((item, index) => (
                <m.li
                  key={item.to}
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.05 + index * 0.05, duration: 0.3, ease: EASE_OUT }}
                  className="border-b border-line"
                >
                  <NavLink
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      cn(
                        'flex min-h-14 items-center justify-between text-h4 transition-colors',
                        isActive ? 'font-semibold text-blue-800' : 'font-medium text-text hover:text-blue-800',
                      )
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <span className="flex items-center gap-3">
                          <span aria-hidden="true" className={cn('h-5 w-0.5', isActive ? 'bg-orange-500' : 'bg-transparent')} />
                          {item.label}
                        </span>
                        <ArrowRight className="size-4 text-subtle" aria-hidden="true" />
                      </>
                    )}
                  </NavLink>
                </m.li>
              ))}
            </ul>

            <MenuAccount onClose={onClose} />

            <p className="mt-auto pt-10 text-caption text-muted">
              {SITE.name} · {SITE.tagline}
            </p>
          </nav>
        </m.div>
      )}
    </AnimatePresence>
  )
}

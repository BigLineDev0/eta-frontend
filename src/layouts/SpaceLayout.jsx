import { AnimatePresence, m } from 'framer-motion'
import { FlaskConical, Menu } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { EASE_OUT } from '@/animations/variants'
import { RoleSwitcher } from '@/components/app/shell/RoleSwitcher'
import { Sidebar } from '@/components/app/shell/Sidebar'
import { Toast } from '@/components/app/Toast'
import { ROUTES, SPACE_ROUTES } from '@/config/routes'
import { DemoProvider } from '@/demo/DemoProvider'
import { useDemo } from '@/demo/demoContext'
import { navFor, SPACE_NAV } from '@/demo/profiles'

const SPACE_PATHS = { learner: '/espace/apprenant', trainer: '/espace/formateur', team: '/espace/equipe' }

/** Module de l'espace équipe interdit au rôle courant (ex. Finances pour la responsable pédagogique). */
function isForbidden(profile, pathname) {
  if (profile.space !== 'team') return false
  const allowed = navFor(profile)
  const module = SPACE_NAV.team.filter((item) => item.to !== SPACE_ROUTES.team.home).find((item) => pathname.startsWith(item.to))
  if (module) return !allowed.includes(module)
  return pathname === SPACE_ROUTES.team.home && !allowed.some((item) => item.to === SPACE_ROUTES.team.home)
}

function Shell() {
  const { profile, setProfileId } = useDemo()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [drawerOpenOn, setDrawerOpenOn] = useState(null)
  const drawerOpen = drawerOpenOn === pathname
  const closeDrawer = useCallback(() => setDrawerOpenOn(null), [])

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  useEffect(() => {
    if (!drawerOpen) return undefined
    const onKey = (event) => event.key === 'Escape' && closeDrawer()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [drawerOpen, closeDrawer])

  if (!profile) return <Navigate to={ROUTES.login} replace />
  if (!pathname.startsWith(SPACE_PATHS[profile.space]) || isForbidden(profile, pathname)) return <Navigate to={profile.home} replace />

  const signOut = () => {
    setProfileId(null)
    navigate(ROUTES.login)
  }

  return (
    <div className="min-h-dvh bg-surface lg:grid lg:grid-cols-[272px_minmax(0,1fr)]">
      <a
        href="#contenu-espace"
        className="fixed top-3 left-3 z-[70] -translate-y-20 rounded-md bg-blue-800 px-4 py-3 text-small font-semibold text-white transition-transform focus:translate-y-0"
      >
        Aller au contenu
      </a>

      <aside className="sticky top-0 hidden h-dvh lg:block">
        <Sidebar profile={profile} onSignOut={signOut} />
      </aside>

      <AnimatePresence>
        {drawerOpen && (
          <div className="fixed inset-0 z-[60] lg:hidden">
            <m.div
              className="absolute inset-0 bg-blue-900/50 backdrop-blur-[2px]"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={closeDrawer}
            />
            <m.aside
              role="dialog"
              aria-modal="true"
              aria-label="Menu de l’espace"
              className="absolute inset-y-0 left-0 w-[min(300px,86vw)] shadow-lg"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.32, ease: EASE_OUT }}
            >
              <Sidebar profile={profile} onNavigate={closeDrawer} onSignOut={signOut} />
            </m.aside>
          </div>
        )}
      </AnimatePresence>

      <div className="flex min-w-0 flex-col">
        <header className="glass-nav sticky top-0 z-40 border-b border-line/70 shadow-none">
          <div className="mx-auto flex h-16 max-w-[1320px] items-center justify-between gap-3 px-4 md:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setDrawerOpenOn(pathname)}
                aria-label="Ouvrir le menu de l’espace"
                aria-expanded={drawerOpen}
                className="grid size-10 shrink-0 place-items-center rounded-md border border-line bg-white text-blue-800 lg:hidden"
              >
                <Menu className="size-5" aria-hidden="true" />
              </button>
              <p className="inline-flex min-w-0 items-center gap-2 rounded-sm bg-orange-100 px-2.5 py-1 text-caption font-semibold text-orange-700">
                <FlaskConical className="size-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">
                  Prototype<span className="hidden md:inline"> · données d’exemple fictives</span>
                </span>
              </p>
            </div>
            <RoleSwitcher />
          </div>
        </header>

        <main id="contenu-espace" tabIndex={-1} className="mx-auto w-full max-w-[1320px] flex-1 px-4 py-6 outline-none md:px-8 md:py-10">
          <Outlet />
        </main>
      </div>

      <Toast />
    </div>
  )
}

/** Layout des espaces privés (prototype) : magasin de démonstration + cadre applicatif. */
export function SpaceLayout() {
  return (
    <DemoProvider>
      <Shell />
    </DemoProvider>
  )
}

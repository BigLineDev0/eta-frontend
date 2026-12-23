import { AnimatePresence, m } from 'framer-motion'
import { Menu, PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { EASE_OUT } from '@/animations/variants'
import { useAuth } from '@/auth/authContext'
import { isAllowedPath, navForUser, profileOf, profilePath } from '@/auth/spaces'
import { GlobalSearch } from '@/components/app/shell/GlobalSearch'
import { NotificationCenter } from '@/components/app/shell/NotificationCenter'
import { ProfileMenu } from '@/components/app/shell/ProfileMenu'
import { RoleSwitcher } from '@/components/app/shell/RoleSwitcher'
import { Sidebar } from '@/components/app/shell/Sidebar'
import { SpaceShellContext } from '@/components/app/shell/spaceShellContext'
import { NotifyContext } from '@/components/app/notifyContext'
import { PageLoader, RouteProgress } from '@/components/common/Loaders'
import { Toast, ToastView } from '@/components/app/Toast'
import { env } from '@/config/env'
import { ROUTES, SPACE_ROUTES } from '@/config/routes'
import { DemoProvider } from '@/demo/DemoProvider'
import { useDemo } from '@/demo/demoContext'
import { navFor, SPACE_NAV } from '@/demo/profiles'
import { useStoredToggle } from '@/hooks/useStoredToggle'
import { cn } from '@/utils/cn'

const SPACE_PATHS = { learner: '/espace/apprenant', trainer: '/espace/formateur', team: '/espace/equipe' }

/** Module de l'espace équipe interdit au rôle courant (ex. Finances pour la responsable pédagogique). */
function isForbidden(profile, pathname) {
  if (profile.space !== 'team') return false
  const allowed = navFor(profile)
  const module = SPACE_NAV.team.filter((item) => item.to !== SPACE_ROUTES.team.home).find((item) => pathname.startsWith(item.to))
  if (module) return !allowed.includes(module)
  return pathname === SPACE_ROUTES.team.home && !allowed.some((item) => item.to === SPACE_ROUTES.team.home)
}

/**
 * Cadre applicatif commun : barre latérale (fixe en grand écran, tiroir en mobile), barre supérieure
 * (recherche, notifications, compte) et contenu. `tools` : éléments propres au mode, avant le compte.
 */
function Frame({ profile, profileTo, items, search, tools, onSignOut, signOutLabel, footer }) {
  const { pathname } = useLocation()
  const shell = useMemo(() => ({ home: profile.home, items }), [profile.home, items])
  const [drawerOpenOn, setDrawerOpenOn] = useState(null)
  const drawerOpen = drawerOpenOn === pathname
  const closeDrawer = useCallback(() => setDrawerOpenOn(null), [])
  // Grand écran : menu large ou réduit aux icônes, au choix de l'utilisateur, mémorisé sur l'appareil.
  const [collapsed, toggleCollapsed] = useStoredToggle('eta.space.sidebar-collapsed')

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

  const sidebar = (onNavigate, compact = false) => (
    <Sidebar
      collapsed={compact}
      profile={profile}
      profileTo={profileTo}
      items={items}
      onNavigate={onNavigate}
      onSignOut={onSignOut}
      signOutLabel={signOutLabel}
    />
  )

  return (
    <div
      className={cn(
        'min-h-dvh bg-surface lg:grid lg:transition-[grid-template-columns] lg:duration-300 lg:ease-out motion-reduce:transition-none',
        collapsed ? 'lg:grid-cols-[76px_minmax(0,1fr)]' : 'lg:grid-cols-[256px_minmax(0,1fr)]',
      )}
    >
      <RouteProgress />
      <a
        href="#contenu-espace"
        className="fixed top-3 left-3 z-[70] -translate-y-20 rounded-md bg-blue-800 px-4 py-3 text-small font-semibold text-white transition-transform focus:translate-y-0"
      >
        Aller au contenu
      </a>

      <aside id="menu-espace" className="sticky top-0 hidden h-dvh overflow-hidden lg:block">
        {sidebar(undefined, collapsed)}
      </aside>

      <AnimatePresence>
        {drawerOpen && (
          <div className="fixed inset-0 z-[60] lg:hidden">
            <m.div
              className="absolute inset-0 bg-blue-900/50"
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
              {sidebar(closeDrawer)}
            </m.aside>
          </div>
        )}
      </AnimatePresence>

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-40 border-b border-line bg-white">
          <div className="flex h-[72px] items-center gap-3 px-3 md:gap-4 md:px-8">
            <button
              type="button"
              onClick={() => setDrawerOpenOn(pathname)}
              aria-label="Ouvrir le menu de l’espace"
              aria-expanded={drawerOpen}
              className="grid size-10 shrink-0 place-items-center rounded-md text-blue-800 transition-colors hover:bg-surface lg:hidden"
            >
              <Menu className="size-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={toggleCollapsed}
              aria-controls="menu-espace"
              aria-expanded={!collapsed}
              aria-label={collapsed ? 'Agrandir le menu' : 'Réduire le menu'}
              title={collapsed ? 'Agrandir le menu' : 'Réduire le menu'}
              className="hidden size-10 shrink-0 place-items-center rounded-md text-blue-800 transition-colors hover:bg-surface lg:grid"
            >
              {collapsed ? (
                <PanelLeftOpen className="size-5" aria-hidden="true" />
              ) : (
                <PanelLeftClose className="size-5" aria-hidden="true" />
              )}
            </button>
            <GlobalSearch key={profile.home} space={profile.space} items={items} {...search} />
            <div className="ml-auto flex shrink-0 items-center gap-1 md:gap-2">
              {tools}
              <ProfileMenu profile={profile} profileTo={profileTo} onSignOut={onSignOut} signOutLabel={signOutLabel} />
            </div>
          </div>
        </header>

        <main id="contenu-espace" tabIndex={-1} className="mx-auto w-full max-w-[1320px] flex-1 px-4 py-6 outline-none md:px-8 md:py-8">
          <SpaceShellContext.Provider value={shell}>
            <Outlet />
          </SpaceShellContext.Provider>
        </main>
      </div>

      {footer}
    </div>
  )
}

/** Prototype : profil de démonstration, données d'exemple en mémoire. */
function DemoShell() {
  const { profile, setProfileId } = useDemo()
  const { pathname } = useLocation()
  const navigate = useNavigate()

  if (!profile) return <Navigate to={ROUTES.login} replace />
  if (!pathname.startsWith(SPACE_PATHS[profile.space]) || isForbidden(profile, pathname)) return <Navigate to={profile.home} replace />

  const signOut = () => {
    setProfileId(null)
    navigate(ROUTES.login)
  }

  return (
    <Frame
      profile={profile}
      profileTo={`${SPACE_PATHS[profile.space]}/profil`}
      items={navFor(profile)}
      search={{ live: false }}
      tools={
        <>
          <p
            title="Données d’exemple fictives"
            className="hidden rounded-sm bg-orange-100 px-2 py-1 text-caption font-semibold text-orange-700 sm:block"
          >
            Prototype
          </p>
          <RoleSwitcher />
        </>
      }
      onSignOut={signOut}
      signOutLabel="Quitter le prototype"
      footer={<Toast />}
    />
  )
}

/** Session réelle : profil et droits renvoyés par l'API (`auth/me/`). */
function LiveShell() {
  const auth = useAuth()
  const { pathname, search } = useLocation()
  const navigate = useNavigate()
  const [toast, setToast] = useState(null)
  const notify = useCallback((message) => setToast({ id: Date.now(), message }), [])
  const dismissToast = useCallback(() => setToast(null), [])

  if (auth.status === 'loading') return <PageLoader />
  if (auth.status !== 'authenticated') {
    const expired = auth.expired ? '&expired=1' : ''
    return <Navigate to={`${ROUTES.login}?next=${encodeURIComponent(pathname + search)}${expired}`} replace />
  }
  const { user } = auth
  // Page d'arrivée hors des écrans ouverts (profil incomplet) : pas de redirection en boucle.
  if (!isAllowedPath(user, user.home)) return <Navigate to={ROUTES.home} replace />
  if (!isAllowedPath(user, pathname)) return <Navigate to={user.home} replace />

  const profile = profileOf(user)
  const signOut = async () => {
    await auth.logout()
    navigate(ROUTES.login, { replace: true })
  }

  return (
    <NotifyContext.Provider value={notify}>
      <Frame
        profile={profile}
        profileTo={profilePath(user)}
        items={navForUser(user)}
        search={{ permissions: user.permissions }}
        tools={<NotificationCenter />}
        onSignOut={signOut}
        signOutLabel="Se déconnecter"
        footer={<ToastView toast={toast} onDismiss={dismissToast} />}
      />
    </NotifyContext.Provider>
  )
}

/** Layout des espaces privés : session réelle (API) ou prototype de démonstration. */
export function SpaceLayout() {
  if (env.liveSpaces) return <LiveShell />
  return (
    <DemoProvider>
      <DemoShell />
    </DemoProvider>
  )
}

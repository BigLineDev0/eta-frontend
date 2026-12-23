import { Outlet, useMatches } from 'react-router-dom'
import { SmoothScrollProvider } from '@/animations/SmoothScrollProvider'
import { FinalCta } from '@/components/layout/FinalCta'
import { FloatingHelp } from '@/components/layout/FloatingHelp'
import { Footer } from '@/components/layout/Footer'
import { Navbar } from '@/components/layout/Navbar'
import { RouteProgress } from '@/components/common/Loaders'

/**
 * Layout du site public : lien d'évitement, header fixe, contenu, CTA final, footer, boutons
 * flottants (remonter en haut, orientation).
 * Une route peut masquer le CTA final avec `handle: { hideFinalCta: true }`.
 */
export function PublicLayout() {
  const matches = useMatches()
  const hideFinalCta = matches.some((match) => match.handle?.hideFinalCta)

  return (
    <SmoothScrollProvider>
      <a
        href="#contenu"
        className="fixed top-3 left-3 z-[70] -translate-y-20 rounded-md bg-blue-800 px-4 py-3 text-small font-semibold text-white transition-transform focus:translate-y-0"
      >
        Aller au contenu
      </a>
      <RouteProgress />
      <Navbar />
      <main id="contenu" tabIndex={-1} className="pt-20 outline-none">
        <Outlet />
      </main>
      {!hideFinalCta && <FinalCta />}
      <Footer />
      <FloatingHelp />
    </SmoothScrollProvider>
  )
}

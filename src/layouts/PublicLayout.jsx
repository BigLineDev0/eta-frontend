import { Outlet, useMatches, useNavigation } from 'react-router-dom'
import { SmoothScrollProvider } from '@/animations/SmoothScrollProvider'
import { FinalCta } from '@/components/layout/FinalCta'
import { Footer } from '@/components/layout/Footer'
import { Navbar } from '@/components/layout/Navbar'
import { cn } from '@/utils/cn'

/** Barre de progression pendant le chargement d'une page (code splitting). */
function NavigationProgress() {
  const navigation = useNavigation()
  const loading = navigation.state === 'loading'
  return (
    <div
      aria-hidden="true"
      className={cn(
        'fixed inset-x-0 top-0 z-[60] h-1 origin-left bg-orange-500 transition-transform duration-500 ease-out-soft',
        loading ? 'scale-x-75' : 'scale-x-0 duration-150',
      )}
    />
  )
}

/**
 * Layout du site public : lien d'évitement, header fixe, contenu, CTA final, footer.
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
      <NavigationProgress />
      <Navbar />
      <main id="contenu" tabIndex={-1} className="pt-20 outline-none">
        <Outlet />
      </main>
      {!hideFinalCta && <FinalCta />}
      <Footer />
    </SmoothScrollProvider>
  )
}

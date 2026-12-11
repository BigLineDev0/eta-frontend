import Lenis from 'lenis'
import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { SmoothScrollContext } from './smoothScrollContext'

/**
 * Défilement fluide (Lenis), lié au cycle de vie React.
 * - Désactivé si l'utilisateur préfère réduire les animations (défilement natif).
 * - Défilement natif conservé sur écrans tactiles (syncTouch désactivé par défaut).
 * - Remonte en haut de page à chaque changement de route.
 */
export function SmoothScrollProvider({ children }) {
  const [lenis, setLenis] = useState(null)
  const { pathname } = useLocation()

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    let instance = null

    const setup = () => {
      instance?.destroy()
      instance = null
      if (!media.matches) {
        instance = new Lenis({ autoRaf: true, duration: 1.1, anchors: { offset: -96 } })
      }
      setLenis(instance)
    }

    setup()
    media.addEventListener('change', setup)
    return () => {
      media.removeEventListener('change', setup)
      instance?.destroy()
    }
  }, [])

  useEffect(() => {
    if (lenis) lenis.scrollTo(0, { immediate: true, force: true })
    else window.scrollTo(0, 0)
  }, [pathname, lenis])

  return <SmoothScrollContext.Provider value={lenis}>{children}</SmoothScrollContext.Provider>
}

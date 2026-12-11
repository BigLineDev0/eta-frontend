import { useReducedMotion } from 'framer-motion'
import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Logique d'un carrousel accessible.
 * - Défilement automatique (interval ms) piloté par la fin de l'animation de progression
 *   (onProgressEnd) : la barre visible et le changement de slide restent synchronisés,
 *   y compris après une pause. Suspendu au survol, au focus clavier,
 *   onglet masqué, sur demande de l'utilisateur, et désactivé si « réduire les animations ».
 * - Navigation précédente / suivante / directe, flèches clavier, balayage tactile.
 */
export function useCarousel(length, { interval = 7000 } = {}) {
  const prefersReducedMotion = useReducedMotion()
  const [index, setIndex] = useState(0)
  const [userPaused, setUserPaused] = useState(false)
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const [pageHidden, setPageHidden] = useState(false)
  const touchStartX = useRef(null)

  const autoplayEnabled = !prefersReducedMotion && !userPaused
  const isPlaying = autoplayEnabled && !hovered && !focused && !pageHidden

  const goTo = useCallback((next) => setIndex(((next % length) + length) % length), [length])
  const next = useCallback(() => setIndex((current) => (current + 1) % length), [length])
  const previous = useCallback(() => setIndex((current) => (current - 1 + length) % length), [length])

  useEffect(() => {
    const onVisibility = () => setPageHidden(document.hidden)
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [])

  const regionProps = {
    onMouseEnter: () => setHovered(true),
    onMouseLeave: () => setHovered(false),
    onFocus: (event) => {
      if (event.target.matches(':focus-visible')) setFocused(true)
    },
    onBlur: (event) => {
      if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false)
    },
    onKeyDown: (event) => {
      if (event.key === 'ArrowRight') {
        event.preventDefault()
        next()
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault()
        previous()
      }
    },
    onTouchStart: (event) => {
      touchStartX.current = event.touches[0]?.clientX ?? null
    },
    onTouchEnd: (event) => {
      if (touchStartX.current === null) return
      const delta = (event.changedTouches[0]?.clientX ?? touchStartX.current) - touchStartX.current
      if (Math.abs(delta) > 50) (delta < 0 ? next : previous)()
      touchStartX.current = null
    },
  }

  return {
    index,
    goTo,
    next,
    previous,
    isPlaying,
    autoplayEnabled,
    canAutoplay: !prefersReducedMotion,
    togglePlay: () => setUserPaused((paused) => !paused),
    onProgressEnd: () => length > 1 && next(),
    interval,
    regionProps,
  }
}

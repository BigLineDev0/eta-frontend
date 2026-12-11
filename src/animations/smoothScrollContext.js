import { createContext, useContext } from 'react'

export const SmoothScrollContext = createContext(null)

/** Instance Lenis courante (null si désactivé), ex. pour bloquer le défilement. */
export function useSmoothScroll() {
  return useContext(SmoothScrollContext)
}

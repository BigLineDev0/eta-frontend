import { useEffect, useSyncExternalStore } from 'react'
import { loadSiteContent, siteContentSnapshot, subscribeSiteContent } from '@/services/siteContentService'

/** Contenus éditoriaux du site public, publiés par l'administration (valeurs par défaut en attendant). */
export function useSiteContent() {
  useEffect(() => loadSiteContent(), [])
  return useSyncExternalStore(subscribeSiteContent, siteContentSnapshot)
}

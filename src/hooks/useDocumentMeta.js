import { useEffect } from 'react'
import { PAGE_META } from '@/config/pageMeta'
import { SITE } from '@/config/site'
import { useSiteContent } from '@/hooks/useSiteContent'

function setMeta(selector, attribute, value) {
  let element = document.head.querySelector(selector)
  if (!element) {
    element = document.createElement('meta')
    const [, key, name] = selector.match(/\[(\w+)="([^"]+)"\]/) ?? []
    if (key) element.setAttribute(key, name)
    document.head.appendChild(element)
  }
  element.setAttribute(attribute, value)
}

/**
 * Titre et description de la page (SEO de base, partage social).
 * Une seule balise de chaque type est conservée et mise à jour.
 * `page` : clé d'une page publique dont l'administration peut remplacer le titre et la description
 * (« Contenus du site » → Référencement, WEB-006). Les valeurs passées ici restent celles par défaut.
 */
export function useDocumentMeta({ page, title: defaultTitle, description: defaultDescription } = {}) {
  const override = useSiteContent().seo[page]
  const title = override?.title || defaultTitle || PAGE_META[page]?.title
  const description = override?.description || defaultDescription || PAGE_META[page]?.description
  useEffect(() => {
    const fullTitle = title ? `${title} | ${SITE.name}` : `${SITE.name} | ${SITE.tagline}`
    const finalDescription = description || SITE.description
    document.title = fullTitle
    setMeta('meta[name="description"]', 'content', finalDescription)
    setMeta('meta[property="og:title"]', 'content', fullTitle)
    setMeta('meta[property="og:description"]', 'content', finalDescription)
  }, [title, description])
}

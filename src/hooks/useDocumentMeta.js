import { useEffect } from 'react'
import { SITE } from '@/config/site'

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
 */
export function useDocumentMeta({ title, description } = {}) {
  useEffect(() => {
    const fullTitle = title ? `${title} | ${SITE.name}` : `${SITE.name} | ${SITE.tagline}`
    const finalDescription = description || SITE.description
    document.title = fullTitle
    setMeta('meta[name="description"]', 'content', finalDescription)
    setMeta('meta[property="og:title"]', 'content', fullTitle)
    setMeta('meta[property="og:description"]', 'content', finalDescription)
  }, [title, description])
}

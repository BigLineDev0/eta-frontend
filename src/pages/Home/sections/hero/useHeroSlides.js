import { useMemo } from 'react'
import { HERO_FALLBACK_IMAGES, HERO_FOCUS, HERO_SLIDES } from '@/data/heroSlides'
import { useSiteContent } from '@/hooks/useSiteContent'

const action = (label, to) => (label && to ? { label, to } : null)

/** Diapositive de l'API → forme des diapositives par défaut. */
function fromApi(slide, position) {
  return {
    id: `slide-${slide.id}`,
    kind: slide.kind,
    eyebrow: slide.eyebrow,
    title: slide.title,
    text: slide.text,
    primary: action(slide.primaryLabel, slide.primaryLink),
    secondary: action(slide.secondaryLabel, slide.secondaryLink),
    image: {
      src: slide.image || HERO_FALLBACK_IMAGES[position % HERO_FALLBACK_IMAGES.length],
      alt: slide.image ? slide.imageAlt : '',
      position: HERO_FOCUS[slide.imageFocus] ?? 'center',
    },
    card: slide.cardTitle ? { eyebrow: slide.cardEyebrow, title: slide.cardTitle } : null,
  }
}

/**
 * Diapositives de l'accueil : celles publiées par l'administration, sinon celles par défaut ;
 * plus l'état des candidatures (sessions ouvertes à la préinscription), `null` tant qu'il est inconnu.
 */
export function useHeroSlides() {
  const { slides, applications } = useSiteContent()
  const list = useMemo(() => (slides.length ? slides.map(fromApi) : HERO_SLIDES), [slides])
  return { slides: list, applications }
}

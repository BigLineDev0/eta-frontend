import { m } from 'framer-motion'
import { EASE_OUT } from '@/animations/variants'
import { Container } from '@/components/ui/Container'
import { SITE } from '@/config/site'
import { HERO_SLIDES } from '@/data/heroSlides'
import { useCarousel } from '@/hooks/useCarousel'
import { CarouselControls } from './CarouselControls'
import { HeroSlideContent } from './HeroSlideContent'
import { HeroVisual } from './HeroVisual'

/**
 * Héro de la page d'accueil : carrousel de trois slides (texte + visuel).
 * Accessibilité : rôle carrousel, slides inactives inertes, annonces vocales
 * uniquement lorsque le défilement automatique est arrêté, flèches clavier.
 */
export function HeroCarousel() {
  const carousel = useCarousel(HERO_SLIDES.length)

  return (
    <section
      aria-roledescription="carrousel"
      aria-label="Présentation de l’académie"
      className="relative -mt-20 overflow-hidden bg-surface pt-20"
      {...carousel.regionProps}
    >
      <h1 className="sr-only">
        {SITE.name} : {SITE.tagline}
      </h1>

      <Container className="relative grid items-center gap-12 py-12 md:py-16 lg:min-h-[680px] lg:grid-cols-12 lg:gap-8 lg:py-20">
        <div className="flex flex-col gap-10 lg:col-span-7 lg:pr-8">
          <div className="grid" aria-live={carousel.isPlaying ? 'off' : 'polite'}>
            {HERO_SLIDES.map((slide, position) => (
              <HeroSlideContent
                key={slide.id}
                slide={slide}
                active={position === carousel.index}
                position={position + 1}
                total={HERO_SLIDES.length}
              />
            ))}
          </div>
          <m.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6, duration: 0.6, ease: EASE_OUT }}>
            <CarouselControls slides={HERO_SLIDES} carousel={carousel} />
          </m.div>
        </div>

        <m.div
          className="lg:col-span-5"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: EASE_OUT, delay: 0.1 }}
        >
          <HeroVisual slides={HERO_SLIDES} index={carousel.index} />
        </m.div>
      </Container>
    </section>
  )
}

import { m } from 'framer-motion'
import { EASE_OUT } from '@/animations/variants'
import { Container } from '@/components/ui/Container'
import { SITE } from '@/config/site'
import { useCarousel } from '@/hooks/useCarousel'
import { CarouselControls } from './CarouselControls'
import { HeroBackground } from './HeroBackground'
import { HeroFloatingCard } from './HeroFloatingCard'
import { HeroSlideContent } from './HeroSlideContent'
import { useHeroSlides } from './useHeroSlides'

/**
 * Héro de la page d'accueil (décision du 21/12/2026) : photo plein cadre sous voile bleu ETA, texte à
 * gauche, carte sombre en bas à droite, barre basse (tirets de progression, compteur, précédent / suivant).
 * Diapositives administrables dans « Contenus du site » ; celle des candidatures suit les sessions ouvertes.
 * Accessibilité : rôle carrousel, diapositives inactives inertes, annonces vocales uniquement lorsque le
 * défilement automatique est arrêté, flèches clavier, pause.
 */
export function HeroCarousel() {
  const { slides, applications } = useHeroSlides()
  const carousel = useCarousel(slides.length)
  const index = Math.min(carousel.index, slides.length - 1)
  const slide = slides[index]

  return (
    <section
      aria-roledescription="carrousel"
      aria-label="Présentation de l’académie"
      className="relative -mt-20 overflow-hidden bg-blue-800 pt-20"
      {...carousel.regionProps}
    >
      <h1 className="sr-only">
        {SITE.name} : {SITE.tagline}
      </h1>
      <HeroBackground slide={slide} priority={index === 0} />

      <Container className="relative">
        <div className="relative flex min-h-[600px] flex-col md:min-h-[640px] lg:min-h-[700px]">
          <div className="flex flex-1 items-center py-14 md:py-20">
            <div className="grid w-full max-w-[720px]" aria-live={carousel.isPlaying ? 'off' : 'polite'}>
              {slides.map((item, position) => (
                <HeroSlideContent
                  key={item.id}
                  slide={item}
                  applications={applications}
                  active={position === index}
                  position={position + 1}
                  total={slides.length}
                />
              ))}
            </div>
          </div>

          <div className="absolute right-0 bottom-28 hidden lg:block">
            <HeroFloatingCard slide={slide} />
          </div>

          <m.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6, duration: 0.6, ease: EASE_OUT }}>
            <CarouselControls slides={slides} carousel={{ ...carousel, index }} />
          </m.div>
        </div>
      </Container>
    </section>
  )
}

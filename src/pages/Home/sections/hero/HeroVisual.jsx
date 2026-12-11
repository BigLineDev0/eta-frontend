import { AnimatePresence, m } from 'framer-motion'
import { MonitorSmartphone } from 'lucide-react'
import { EASE_OUT } from '@/animations/variants'
import { getIcon } from '@/components/common/icons'
import { Media } from '@/components/ui/Media'
import { HeroGlassCard } from './HeroGlassCard'

/**
 * Visuel du héro : photo 4:5 (4:3 sur mobile), rayon 12.
 * Deux cartes de verre au maximum
 * (une seule sur tablette, posée sous la photo sur mobile).
 */
export function HeroVisual({ slides, index }) {
  const slide = slides[index]

  return (
    <div className="relative mx-auto w-full max-w-[480px] lg:mr-0 lg:max-w-[460px]">
      <div className="relative">
        <div className="relative overflow-hidden rounded-xl bg-blue-100 shadow-lg">
          <div className="relative aspect-[4/3] md:aspect-[4/5]">
            <AnimatePresence initial={false}>
              <m.div
                key={slide.id}
                className="absolute inset-0"
                initial={{ opacity: 0, scale: 1.04 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.8, ease: EASE_OUT }}
              >
                <Media
                  image={slide.image}
                  ratio="auto"
                  priority={index === 0}
                  className="size-full"
                  sizes="(min-width: 1100px) 460px, 90vw"
                />
              </m.div>
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Carte 1 : propre à chaque slide. Sous la photo sur mobile, flottante dès 768 px. */}
      <div className="relative mt-8 md:absolute md:bottom-10 md:-left-12 md:mt-0 lg:-left-16">
        <AnimatePresence mode="wait" initial={false}>
          <m.div
            key={slide.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.4, ease: EASE_OUT }}
          >
            <HeroGlassCard icon={getIcon(slide.highlight.icon)} title={slide.highlight.title} text={slide.highlight.text} />
          </m.div>
        </AnimatePresence>
      </div>

      {/* Carte 2 : modalités, uniquement sur grand écran */}
      <div className="absolute top-10 -right-10 hidden xl:block">
        <HeroGlassCard icon={MonitorSmartphone} title="Présentiel, en ligne ou hybride" text="Selon la formation choisie" />
      </div>
    </div>
  )
}

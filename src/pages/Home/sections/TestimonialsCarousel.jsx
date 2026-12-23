import { useReducedMotion } from 'framer-motion'
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { TestimonialCard } from '@/components/common/TestimonialCard'
import { cn } from '@/utils/cn'

const roundButton =
  'grid size-11 place-items-center rounded-full border border-white/40 text-white transition-colors hover:border-white hover:bg-white/10 disabled:pointer-events-none disabled:opacity-40'
const INTERVAL = 6000

/**
 * Témoignages en carrousel, au-delà de trois : les cartes restent alignées (trois sur grand écran, deux sur
 * tablette, une sur mobile) et défilent une à une. Défilement natif (balayage tactile, molette, clavier),
 * boutons précédent / suivant, positions, et défilement automatique suspendu au survol, au focus, onglet
 * masqué, sur demande, et absent si « réduire les animations » est activé.
 */
export function TestimonialsCarousel({ testimonials }) {
  const trackRef = useRef(null)
  const prefersReducedMotion = useReducedMotion()
  const [position, setPosition] = useState({ index: 0, count: 1 })
  const [userPaused, setUserPaused] = useState(false)
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const [pageHidden, setPageHidden] = useState(false)

  const metrics = useCallback(() => {
    const track = trackRef.current
    const card = track?.firstElementChild
    if (!track || !card) return null
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0
    const step = card.getBoundingClientRect().width + gap
    const perView = Math.max(1, Math.round((track.clientWidth + gap) / step))
    return { track, step, count: Math.max(1, testimonials.length - perView + 1) }
  }, [testimonials.length])

  const measure = useCallback(() => {
    const m = metrics()
    if (!m) return
    const index = Math.min(m.count - 1, Math.round(m.track.scrollLeft / m.step))
    setPosition((current) => (current.index === index && current.count === m.count ? current : { index, count: m.count }))
  }, [metrics])

  const goTo = useCallback(
    (target) => {
      const m = metrics()
      if (!m) return
      const index = ((target % m.count) + m.count) % m.count
      m.track.scrollTo({ left: index * m.step, behavior: prefersReducedMotion ? 'auto' : 'smooth' })
    },
    [metrics, prefersReducedMotion],
  )

  useEffect(() => {
    const track = trackRef.current
    if (!track) return undefined
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(track)
    track.addEventListener('scroll', measure, { passive: true })
    const onVisibility = () => setPageHidden(document.hidden)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      observer.disconnect()
      track.removeEventListener('scroll', measure)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [measure])

  const autoplay = !prefersReducedMotion && !userPaused
  const playing = autoplay && !hovered && !focused && !pageHidden && position.count > 1
  useEffect(() => {
    if (!playing) return undefined
    const timer = window.setInterval(() => goTo(position.index + 1), INTERVAL)
    return () => window.clearInterval(timer)
  }, [playing, goTo, position.index])

  const single = position.count <= 1

  return (
    <div
      className="mt-12"
      role="region"
      aria-roledescription="carrousel"
      aria-label="Témoignages d’apprenants"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={(event) => event.target.matches(':focus-visible') && setFocused(true)}
      onBlur={(event) => !event.currentTarget.contains(event.relatedTarget) && setFocused(false)}
    >
      <ul
        ref={trackRef}
        tabIndex={0}
        aria-live={playing ? 'off' : 'polite'}
        onKeyDown={(event) => {
          if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
            event.preventDefault()
            goTo(position.index + (event.key === 'ArrowRight' ? 1 : -1))
          }
        }}
        className="-my-2 flex snap-x snap-mandatory gap-5 overflow-x-auto overscroll-x-contain py-2 [scrollbar-width:none] focus-visible:outline-offset-4 lg:gap-6 [&::-webkit-scrollbar]:hidden"
      >
        {testimonials.map((testimonial, index) => (
          <li
            key={testimonial.id}
            aria-roledescription="témoignage"
            aria-label={`${index + 1} sur ${testimonials.length}`}
            className="shrink-0 basis-full snap-start md:basis-[calc((100%-1.25rem)/2)] lg:basis-[calc((100%-3rem)/3)]"
          >
            <TestimonialCard testimonial={testimonial} />
          </li>
        ))}
      </ul>

      {!single && (
        <div className="mt-8 flex items-center justify-between gap-4">
          <ol className="flex items-center gap-2" aria-label="Choisir la position du carrousel">
            {Array.from({ length: position.count }, (_, index) => (
              <li key={index}>
                <button
                  type="button"
                  onClick={() => goTo(index)}
                  aria-label={`Afficher à partir du témoignage ${index + 1}`}
                  aria-current={index === position.index ? 'true' : undefined}
                  className="grid h-11 place-items-center px-1"
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      'block h-1.5 rounded-full transition-[width,background-color] duration-300',
                      index === position.index ? 'w-8 bg-orange-400' : 'w-4 bg-white/30 hover:bg-white/60',
                    )}
                  />
                </button>
              </li>
            ))}
          </ol>
          <div className="flex items-center gap-2">
            {!prefersReducedMotion && (
              <button
                type="button"
                onClick={() => setUserPaused((paused) => !paused)}
                className="grid size-11 place-items-center rounded-full text-white/80 transition-colors hover:bg-white/10 hover:text-white"
                aria-label={autoplay ? 'Mettre en pause le défilement automatique' : 'Reprendre le défilement automatique'}
              >
                {autoplay ? <Pause className="size-4" aria-hidden="true" /> : <Play className="size-4" aria-hidden="true" />}
              </button>
            )}
            <button type="button" onClick={() => goTo(position.index - 1)} className={roundButton} aria-label="Témoignage précédent">
              <ChevronLeft className="size-5" aria-hidden="true" />
            </button>
            <button type="button" onClick={() => goTo(position.index + 1)} className={roundButton} aria-label="Témoignage suivant">
              <ChevronRight className="size-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

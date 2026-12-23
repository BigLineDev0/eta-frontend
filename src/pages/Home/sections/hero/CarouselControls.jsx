import { ArrowDown, ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react'
import { cn } from '@/utils/cn'

const roundButton =
  'grid size-11 place-items-center rounded-full border border-white/40 text-white transition-colors hover:border-white hover:bg-white/10'

/**
 * Barre basse du diaporama : invitation à descendre, tirets de progression (l'actif en orange,
 * il matérialise le défilement automatique), compteur, pause, précédent et suivant.
 */
export function CarouselControls({ slides, carousel }) {
  const { index, goTo, next, previous, isPlaying, autoplayEnabled, canAutoplay, togglePlay, interval, onProgressEnd } = carousel

  return (
    <div className="flex items-center gap-3 border-t border-white/15 py-5 md:gap-6">
      <a href="#formations" className="group hidden items-center gap-3 text-small font-semibold text-white md:flex">
        <span className="grid size-11 place-items-center rounded-full border border-white/40 transition-colors group-hover:border-orange-500 group-hover:bg-orange-500 group-hover:text-ink">
          <ArrowDown className="size-4" aria-hidden="true" />
        </span>
        Votre prochaine étape commence ici
      </a>

      {slides.length < 2 ? (
        <span className="flex-1" />
      ) : (
        <>
          <ol className="flex flex-1 items-center gap-1.5 md:justify-center md:gap-2" aria-label="Choisir une diapositive">
            {slides.map((slide, position) => {
              const active = position === index
              return (
                <li key={slide.id}>
                  <button
                    type="button"
                    onClick={() => goTo(position)}
                    aria-label={`Diapositive ${position + 1} : ${slide.eyebrow || slide.title}`}
                    aria-current={active ? 'true' : undefined}
                    className="group flex h-11 items-center"
                  >
                    <span
                      className={cn(
                        'relative h-1 overflow-hidden rounded-full transition-[width,background-color] duration-300',
                        active ? 'w-10 bg-white/30 md:w-12' : 'w-5 bg-white/30 group-hover:bg-white/60 md:w-6',
                      )}
                    >
                      {active && (
                        <span
                          key={`${slide.id}-${index}`}
                          onAnimationEnd={onProgressEnd}
                          className={cn(
                            'absolute inset-y-0 left-0 bg-orange-500',
                            autoplayEnabled ? 'animate-[carousel-progress_linear_forwards]' : 'w-full',
                          )}
                          style={
                            autoplayEnabled
                              ? { animationDuration: `${interval}ms`, animationPlayState: isPlaying ? 'running' : 'paused' }
                              : undefined
                          }
                        />
                      )}
                    </span>
                  </button>
                </li>
              )
            })}
          </ol>

          <p className="hidden text-small font-semibold whitespace-nowrap text-white/70 tabular xs:block" aria-hidden="true">
            <span className="text-white">{String(index + 1).padStart(2, '0')}</span> / {String(slides.length).padStart(2, '0')}
          </p>

          <div className="flex items-center gap-2">
            {canAutoplay && (
              <button
                type="button"
                onClick={togglePlay}
                className="grid size-11 place-items-center rounded-full text-white/80 transition-colors hover:bg-white/10 hover:text-white"
                aria-label={autoplayEnabled ? 'Mettre en pause le défilement automatique' : 'Reprendre le défilement automatique'}
              >
                {autoplayEnabled ? <Pause className="size-4" aria-hidden="true" /> : <Play className="size-4" aria-hidden="true" />}
              </button>
            )}
            <button type="button" onClick={previous} className={roundButton} aria-label="Diapositive précédente">
              <ChevronLeft className="size-5" aria-hidden="true" />
            </button>
            <button type="button" onClick={next} className={roundButton} aria-label="Diapositive suivante">
              <ChevronRight className="size-5" aria-hidden="true" />
            </button>
          </div>
        </>
      )}
    </div>
  )
}

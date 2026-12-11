import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react'
import { cn } from '@/utils/cn'

const iconBase = 'grid place-items-center rounded-md text-blue-800 transition-colors'
const iconButton = `${iconBase} size-11 border border-line-strong bg-white hover:border-blue-800 hover:bg-surface`
const pauseButton = `${iconBase} size-11 hover:bg-white`

/**
 * Contrôles du carrousel : précédent, indicateurs (avec progression), suivant, pause.
 * La barre de progression de l'indicateur actif matérialise le défilement automatique.
 */
export function CarouselControls({ slides, carousel }) {
  const { index, goTo, next, previous, isPlaying, autoplayEnabled, canAutoplay, togglePlay, interval, onProgressEnd } = carousel

  return (
    <div className="flex flex-wrap items-center gap-4">
      <div className="flex items-center gap-2">
        <button type="button" onClick={previous} className={iconButton} aria-label="Diapositive précédente">
          <ChevronLeft className="size-5" aria-hidden="true" />
        </button>
        <button type="button" onClick={next} className={iconButton} aria-label="Diapositive suivante">
          <ChevronRight className="size-5" aria-hidden="true" />
        </button>
      </div>

      <ol className="flex items-center gap-2" aria-label="Choisir une diapositive">
        {slides.map((slide, position) => {
          const active = position === index
          return (
            <li key={slide.id}>
              <button
                type="button"
                onClick={() => goTo(position)}
                aria-label={`Diapositive ${position + 1} : ${slide.eyebrow}`}
                aria-current={active ? 'true' : undefined}
                className="group flex h-11 items-center"
              >
                <span
                  className={cn(
                    'relative h-1 overflow-hidden rounded-full transition-[width,background-color] duration-300',
                    active ? 'w-12 bg-line-strong' : 'w-6 bg-line-strong group-hover:bg-subtle',
                  )}
                >
                  {active && (
                    <span
                      key={`${slide.id}-${index}`}
                      onAnimationEnd={onProgressEnd}
                      className={cn(
                        'absolute inset-y-0 left-0 bg-blue-800',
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

      {canAutoplay && (
        <button
          type="button"
          onClick={togglePlay}
          className={pauseButton}
          aria-label={autoplayEnabled ? 'Mettre en pause le défilement automatique' : 'Reprendre le défilement automatique'}
        >
          {autoplayEnabled ? <Pause className="size-4" aria-hidden="true" /> : <Play className="size-4" aria-hidden="true" />}
        </button>
      )}

      <p className="ml-auto hidden text-caption font-medium text-muted tabular xs:block" aria-hidden="true">
        <span className="text-blue-800">{String(index + 1).padStart(2, '0')}</span> / {String(slides.length).padStart(2, '0')}
      </p>
    </div>
  )
}

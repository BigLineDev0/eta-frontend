import { Play } from 'lucide-react'
import { useState } from 'react'
import { Media } from '@/components/ui/Media'
import { cn } from '@/utils/cn'

/**
 * Bloc média 16:9.
 * - Avec `youtubeId` : façade à chargement différé, la vidéo YouTube (mode « nocookie »)
 *   n'est chargée qu'au clic.
 * - Sans `youtubeId` : la photo seule, sans bouton de lecture.
 */
export function VideoBlock({ youtubeId, title, poster, className }) {
  const [playing, setPlaying] = useState(false)
  const frame = cn('relative overflow-hidden rounded-xl bg-blue-800 shadow-lg', className)

  if (!youtubeId) {
    return <Media image={poster} ratio="16/9" className={frame} />
  }

  return (
    <div className={frame}>
      {playing ? (
        <iframe
          className="aspect-video w-full"
          src={`https://www.youtube-nocookie.com/embed/${youtubeId}?autoplay=1&rel=0`}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
        />
      ) : (
        <div className="relative">
          <Media image={poster} ratio="16/9" />
          <div aria-hidden="true" className="absolute inset-0 bg-linear-to-t from-blue-900/60 via-blue-800/10 to-transparent" />
          <div className="absolute inset-0 grid place-items-center">
            <button
              type="button"
              onClick={() => setPlaying(true)}
              aria-label={`Lire la vidéo : ${title}`}
              className="group grid size-18 place-items-center rounded-full bg-white text-blue-800 shadow-lg transition-transform duration-300 hover:scale-105"
            >
              <span aria-hidden="true" className="grid size-14 place-items-center rounded-full bg-orange-500 text-ink">
                <Play className="ml-0.5 size-6 fill-current" />
              </span>
            </button>
          </div>
          <p className="absolute inset-x-0 bottom-0 p-4 text-small font-semibold text-white md:p-5">{title}</p>
        </div>
      )}
    </div>
  )
}

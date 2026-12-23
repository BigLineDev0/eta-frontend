import { CalendarDays, MapPin } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Media } from '@/components/ui/Media'
import { ROUTES } from '@/config/routes'
import { NEWS_KINDS, formatEventWhen, formatNewsDay } from './newsFormat'

/** Carte d'une actualité ou d'un événement : toute la carte mène à la page de détail. */
export function NewsCard({ item }) {
  const event = item.kind === 'event'
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-lg border border-line bg-white shadow-sm transition-shadow duration-300 hover:shadow-lift">
      {item.image && (
        <Media
          image={{ src: item.image, alt: item.imageAlt }}
          ratio="16/9"
          compact
          imgClassName="transition-transform duration-700 ease-out-soft group-hover:scale-[1.03]"
        />
      )}
      <div className="flex flex-1 flex-col gap-3 p-6">
        <p className="flex flex-wrap items-center gap-x-3 text-overline font-semibold tracking-[0.12em] uppercase">
          <span className={event ? 'text-orange-700' : 'text-blue-600'}>{NEWS_KINDS[item.kind]}</span>
          {!event && <span className="text-subtle">{formatNewsDay(item.publishedAt)}</span>}
        </p>
        <h3 className="text-h3 font-semibold text-blue-800">
          <Link to={ROUTES.newsItem(item.slug)} className="rounded-sm after:absolute after:inset-0 after:content-['']">
            {item.title}
          </Link>
        </h3>
        <p className="text-body text-muted">{item.summary}</p>
        {event && (
          <ul className="mt-auto flex flex-col gap-1.5 pt-2 text-caption text-muted">
            <li className="flex items-center gap-2">
              <CalendarDays className="size-3.5 shrink-0 text-orange-700" aria-hidden="true" />
              <span className="first-letter:uppercase">{formatEventWhen(item.eventStart, item.eventEnd)}</span>
            </li>
            {item.location && (
              <li className="flex items-center gap-2">
                <MapPin className="size-3.5 shrink-0 text-orange-700" aria-hidden="true" />
                {item.location}
              </li>
            )}
          </ul>
        )}
      </div>
    </article>
  )
}

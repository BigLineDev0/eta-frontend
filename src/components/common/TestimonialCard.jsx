import { Quote } from 'lucide-react'
import { cn } from '@/utils/cn'
import { initials } from '@/utils/format'

/** Carte témoignage d'apprenant, en verre dépoli (sections sombres). `featured` : citation en grand. */
export function TestimonialCard({ testimonial, featured = false }) {
  const { name, course, quote, avatar } = testimonial
  return (
    <figure
      className={cn(
        'glass-dark flex h-full flex-col gap-6 rounded-xl p-7 transition-[background-color,translate] duration-500 ease-out-soft hover:-translate-y-1 hover:bg-white/10 md:p-8',
        featured && 'lg:p-10',
      )}
    >
      <Quote className="size-8 fill-orange-400 text-orange-400" aria-hidden="true" />
      <blockquote className={cn('flex-1 text-white', featured ? 'font-display text-h3 font-bold' : 'text-body')}>
        <p>« {quote} »</p>
      </blockquote>
      <figcaption className="flex items-center gap-3 border-t border-white/12 pt-5">
        {avatar ? (
          <img src={avatar} alt="" width={48} height={48} loading="lazy" className="size-12 rounded-full object-cover" />
        ) : (
          <span
            aria-hidden="true"
            className="grid size-12 place-items-center rounded-full border border-white/20 bg-white/10 text-small font-semibold text-white"
          >
            {initials(name)}
          </span>
        )}
        <span className="flex flex-col">
          <span className="text-small font-semibold text-white">{name}</span>
          <span className="text-caption text-blue-200">{course}</span>
        </span>
      </figcaption>
    </figure>
  )
}

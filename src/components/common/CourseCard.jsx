import { m } from 'framer-motion'
import { ArrowRight, Clock, GraduationCap, MapPin } from 'lucide-react'
import { Link } from 'react-router-dom'
import { cardHover } from '@/animations/variants'
import { Media } from '@/components/ui/Media'
import { ROUTES } from '@/config/routes'
import { categoryLabelOf, getModeLabel } from '@/services/courseService'
import { DynamicIcon } from './icons'

/**
 * Carte formation (DS) : filet bicolore 4 px en tête, image 16:10, padding 24,
 * rayon 8, bordure + ombre légère ; au survol : élévation et léger zoom de l'image.
 * Toute la carte est cliquable via le lien du titre (zone étendue).
 */
export function CourseCard({ course, headingLevel = 'h3' }) {
  const Heading = headingLevel
  const modes = course.deliveryModes.map(getModeLabel).join(' · ')

  return (
    <m.article
      initial="rest"
      whileHover="hover"
      animate="rest"
      variants={cardHover}
      className="group relative flex h-full flex-col overflow-hidden rounded-lg border border-line bg-white shadow-sm transition-shadow duration-300 hover:shadow-lift"
    >
      <div className="relative overflow-hidden">
        <Media
          image={course.image}
          ratio="16/10"
          compact
          imgClassName="transition-transform duration-700 ease-out-soft group-hover:scale-[1.04]"
        />
        <span className="absolute top-4 left-4 grid size-10 place-items-center rounded-lg bg-white text-blue-800 shadow-md">
          <DynamicIcon name={course.icon} className="size-5" />
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-6">
        <p className="flex flex-wrap items-center gap-x-2 text-overline font-semibold tracking-[0.12em] text-blue-600 uppercase">
          <span>{categoryLabelOf(course)}</span>
          {course.formatLabel && (
            <>
              <span aria-hidden="true" className="text-line-strong">
                ·
              </span>
              <span className="text-orange-700">{course.formatLabel}</span>
            </>
          )}
        </p>
        <Heading className="text-h3 font-semibold text-blue-800">
          <Link to={ROUTES.courseDetail(course.slug)} className="rounded-sm after:absolute after:inset-0 after:content-['']">
            {course.title}
          </Link>
        </Heading>
        <p className="text-body text-muted">{course.summary}</p>

        <ul className="mt-1 flex flex-col gap-1.5 text-caption text-muted">
          {course.duration && (
            <li className="flex items-center gap-2">
              <Clock className="size-3.5 text-blue-600" aria-hidden="true" />
              Durée indicative : {course.duration}
              {course.hours ? ` · ${course.hours} h` : ''}
            </li>
          )}
          {course.level && (
            <li className="flex items-center gap-2">
              <GraduationCap className="size-3.5 text-blue-600" aria-hidden="true" />
              {course.level}
            </li>
          )}
          <li className="flex items-center gap-2">
            <MapPin className="size-3.5 text-blue-600" aria-hidden="true" />
            {modes}
          </li>
        </ul>

        <span className="mt-auto inline-flex items-center gap-2 pt-4 text-small font-semibold text-blue-800" aria-hidden="true">
          Découvrir la formation
          <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
        </span>
      </div>
    </m.article>
  )
}

import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { RevealGroup, RevealItem } from '@/animations/Reveal'
import { DynamicIcon } from '@/components/common/icons'
import { ROUTES } from '@/config/routes'

/** Grille des filières (référentiel du catalogue) : pictogramme, objectif, nombre de formations publiées. */
export function FilieresGrid({ filieres }) {
  return (
    <RevealGroup as="ul" className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
      {filieres.map((filiere) => (
        <RevealItem as="li" key={filiere.id}>
          <article className="group relative flex h-full flex-col gap-4 rounded-lg border border-line bg-white p-6 shadow-sm transition-shadow duration-300 hover:shadow-lift">
            <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 rounded-t-lg bg-linear-to-r from-blue-800 to-orange-500" />
            <span className="grid size-12 place-items-center rounded-lg bg-blue-100 text-blue-800">
              <DynamicIcon name={filiere.icon} className="size-6" />
            </span>
            <h3 className="text-h3 font-semibold text-blue-800">
              <Link to={ROUTES.filiere(filiere.id)} className="rounded-sm after:absolute after:inset-0 after:content-['']">
                {filiere.label}
              </Link>
            </h3>
            {filiere.objective && <p className="text-body text-muted">{filiere.objective}</p>}
            <span className="mt-auto flex items-center justify-between gap-3 pt-2 text-small font-semibold text-blue-800">
              {filiere.coursesCount ? `${filiere.coursesCount} formation${filiere.coursesCount > 1 ? 's' : ''}` : ''}
              <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
            </span>
          </article>
        </RevealItem>
      ))}
    </RevealGroup>
  )
}

import { ArrowRight, FileText } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Reveal } from '@/animations/Reveal'
import { DynamicIcon } from '@/components/common/icons'
import { ROUTES } from '@/config/routes'

/** Programme non encore saisi : la brochure ne détaille pas les modules de chaque formation. */
export function ProgramOnRequest() {
  return (
    <div className="flex items-start gap-4 rounded-lg border border-line bg-surface p-5">
      <FileText className="mt-0.5 size-5 shrink-0 text-blue-600" aria-hidden="true" />
      <div className="flex flex-col gap-1">
        <p className="text-body font-semibold text-blue-800">Programme détaillé communiqué sur demande</p>
        <p className="text-small text-muted">
          Contactez-nous ou préinscrivez-vous : l’équipe pédagogique vous transmet le contenu module par module et vous oriente selon votre
          niveau.
        </p>
      </div>
    </div>
  )
}

/** Encadré « La filière » : objectif, débouchés et lien vers la page de la filière. */
export function FiliereBlock({ filiere }) {
  return (
    <Reveal as="section" aria-labelledby="filiere-block-title" className="rounded-xl border border-blue-100 bg-blue-100/40 p-6 md:p-8">
      <div className="flex items-start gap-4">
        <span className="grid size-12 shrink-0 place-items-center rounded-lg bg-blue-800 text-white">
          <DynamicIcon name={filiere.icon} className="size-6" />
        </span>
        <div className="flex flex-col gap-2">
          <p className="text-overline font-semibold tracking-[0.12em] text-orange-700 uppercase">La filière</p>
          <h2 id="filiere-block-title" className="text-h3 font-bold text-blue-800">
            {filiere.label}
          </h2>
          {filiere.objective && <p className="text-body text-text">{filiere.objective}</p>}
        </div>
      </div>
      {filiere.outcomes?.length > 0 && (
        <div className="mt-6">
          <p className="text-small font-semibold text-blue-800">Débouchés visés</p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {filiere.outcomes.map((item) => (
              <li key={item} className="rounded-md border border-line bg-white px-3 py-1.5 text-small text-text">
                {item}
              </li>
            ))}
          </ul>
        </div>
      )}
      <Link
        to={ROUTES.filiere(filiere.id)}
        className="mt-6 inline-flex items-center gap-2 text-small font-semibold text-blue-800 underline-offset-4 hover:underline"
      >
        Toutes les formations et les parcours de la filière
        <ArrowRight className="size-4" aria-hidden="true" />
      </Link>
    </Reveal>
  )
}

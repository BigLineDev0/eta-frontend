import { ArrowRight, Clock, Mail, MapPin, Phone } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { SectionHeading } from '@/components/ui/SectionHeading'
import { ROUTES } from '@/config/routes'
import { useSiteContent } from '@/hooks/useSiteContent'

const ITEMS = [
  { key: 'address', icon: MapPin, label: 'Adresse' },
  { key: 'phone', icon: Phone, label: 'Téléphone', href: (value) => `tel:${value.replace(/\s/g, '')}` },
  { key: 'secondaryPhone', icon: Phone, label: 'Autre numéro', href: (value) => `tel:${value.replace(/\s/g, '')}` },
  { key: 'email', icon: Mail, label: 'E-mail', href: (value) => `mailto:${value}` },
  { key: 'openingHours', icon: Clock, label: 'Horaires d’accueil' },
]

/** Coordonnées officielles (config/site.js). Une coordonnée non renseignée n'est pas affichée. */
export function ContactDetails() {
  const CONTACT = useSiteContent().contact
  return (
    <div className="flex flex-col gap-8">
      <SectionHeading eyebrow="Nos coordonnées" title="Nous joindre" />
      <ul className="flex flex-col gap-3">
        {ITEMS.filter(({ key }) => CONTACT[key]).map(({ key, icon: Icon, label, href }) => {
          const value = CONTACT[key]
          return (
            <li key={key} className="flex items-start gap-4 rounded-lg border border-line bg-white p-5">
              <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-blue-100 text-blue-800">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <div className="flex flex-col gap-1.5">
                <p className="text-small font-semibold text-blue-800">{label}</p>
                {href ? (
                  <a href={href(value)} className="text-body text-text hover:text-blue-600">
                    {value}
                  </a>
                ) : (
                  <p className="text-body text-text">{value}</p>
                )}
              </div>
            </li>
          )
        })}
      </ul>

      <div className="relative overflow-hidden rounded-lg bg-blue-800 p-6 on-dark">
        <p className="text-h4 font-semibold text-white">Vous souhaitez rejoindre une formation ?</p>
        <p className="mt-1 text-small text-blue-200">
          La préinscription est le moyen le plus rapide pour être recontacté par l’équipe des admissions.
        </p>
        <Button to={ROUTES.preRegistration} variant="accent" className="mt-5" icon={ArrowRight}>
          Faire une préinscription
        </Button>
      </div>
    </div>
  )
}

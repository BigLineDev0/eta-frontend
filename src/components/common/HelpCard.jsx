import { ArrowRight, Mail, Phone } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { ROUTES } from '@/config/routes'
import { useSiteContent } from '@/hooks/useSiteContent'
import { cn } from '@/utils/cn'

/** Carte « Une autre question ? » : coordonnées directes de l'équipe et lien vers le contact. */
export function HelpCard({ title = 'Une autre question ?', text = 'L’équipe vous répond directement.', surface = 'surface', className }) {
  const CONTACT = useSiteContent().contact
  return (
    <div
      className={cn('flex flex-col gap-5 rounded-xl border border-line p-6', surface === 'white' ? 'bg-white' : 'bg-surface', className)}
    >
      <div className="flex flex-col gap-1">
        <p className="text-h4 font-semibold text-blue-800">{title}</p>
        <p className="text-small text-muted">{text}</p>
      </div>
      <ul className="flex flex-col gap-3 text-small">
        {CONTACT.phone && (
          <li>
            <a
              href={`tel:${CONTACT.phone.replace(/\s/g, '')}`}
              className="inline-flex flex-wrap items-center gap-x-3 gap-y-1 font-semibold text-text hover:text-blue-600"
            >
              <span className="grid size-9 place-items-center rounded-lg bg-white text-blue-800 shadow-sm">
                <Phone className="size-4" aria-hidden="true" />
              </span>
              {CONTACT.phone}
              {CONTACT.openingHours && <span className="font-normal text-muted">({CONTACT.openingHours})</span>}
            </a>
          </li>
        )}
        {CONTACT.email && (
          <li>
            <a
              href={`mailto:${CONTACT.email}`}
              className="inline-flex items-center gap-3 font-semibold break-all text-text hover:text-blue-600"
            >
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-white text-blue-800 shadow-sm">
                <Mail className="size-4" aria-hidden="true" />
              </span>
              {CONTACT.email}
            </a>
          </li>
        )}
      </ul>
      <Button to={ROUTES.contact} variant="secondary" icon={ArrowRight} className="self-start">
        Écrire à l’équipe
      </Button>
    </div>
  )
}

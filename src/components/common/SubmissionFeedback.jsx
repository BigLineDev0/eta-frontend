import { CircleCheck, Mail, Phone } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { CONTACT } from '@/config/site'

/**
 * Écran affiché après la soumission d'un formulaire.
 * - `delivered: true` : la demande a été reçue par le serveur.
 * - sinon (site non relié au serveur) : la demande est prête dans la messagerie
 *   du visiteur (`result.mailto`), qui finalise l'envoi en un clic.
 */
export function SubmissionFeedback({ result, successTitle, successText, onReset, resetLabel = 'Envoyer une autre demande', children }) {
  const delivered = result?.delivered

  return (
    <div role="status" className="flex flex-col items-start gap-5">
      <span className="grid size-12 place-items-center rounded-full bg-success-bg text-success">
        {delivered ? <CircleCheck className="size-6" aria-hidden="true" /> : <Mail className="size-6" aria-hidden="true" />}
      </span>
      {delivered ? (
        <>
          <h2 className="text-h3 font-semibold text-blue-800">{successTitle}</h2>
          <p className="text-body text-muted">{successText}</p>
        </>
      ) : (
        <>
          <h2 className="text-h3 font-semibold text-blue-800">Dernière étape : envoyez votre demande</h2>
          <p className="text-body text-muted">
            Votre demande est prête. Elle s’ouvre dans votre messagerie, déjà rédigée et adressée à notre équipe : il ne vous reste qu’à
            cliquer sur « Envoyer ».
          </p>
          <Button href={result?.mailto} size="lg" icon={Mail} iconPosition="left">
            Ouvrir ma messagerie
          </Button>
          {CONTACT.phone && (
            <p className="flex flex-wrap items-center gap-2 text-small text-muted">
              <Phone className="size-4 text-blue-600" aria-hidden="true" />
              Vous préférez nous appeler ?
              <a href={`tel:${CONTACT.phone.replace(/\s/g, '')}`} className="font-semibold text-blue-600 hover:text-blue-800">
                {CONTACT.phone}
              </a>
              {CONTACT.openingHours && <span>({CONTACT.openingHours})</span>}
            </p>
          )}
        </>
      )}
      {children}
      {onReset && (
        <Button variant={delivered ? 'secondary' : 'ghost'} onClick={onReset}>
          {resetLabel}
        </Button>
      )}
    </div>
  )
}

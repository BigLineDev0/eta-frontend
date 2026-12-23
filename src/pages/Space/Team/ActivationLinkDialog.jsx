import { Copy, KeyRound, Mail } from 'lucide-react'
import { useRef, useState } from 'react'
import { Dialog } from '@/components/app/Dialog'
import { useNotify } from '@/components/app/notifyContext'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { controlClasses } from '@/components/ui/form/controlClasses'
import { useSubmit } from '@/hooks/useSubmit'
import { getActivationLink, sendActivationEmail } from '@/services/accountsService'
import { ActionError } from './teamLive'

/** Résultat réel de l'envoi, renvoyé par le serveur : un e-mail non parti n'est jamais annoncé comme envoyé. */
function DeliveryNotice({ delivery, email }) {
  if (delivery === 'sent')
    return (
      <Alert tone="success" title="E-mail envoyé">
        {email ? `Le message d’activation est parti vers ${email}.` : 'Le message d’activation est parti.'}
      </Alert>
    )
  if (delivery === 'not_configured')
    return (
      <Alert tone="warning" title="E-mail non envoyé">
        Aucun serveur d’envoi n’est encore configuré pour la plateforme. Transmettez le lien d’activation ci-dessous.
      </Alert>
    )
  if (delivery === 'failed')
    return (
      <Alert tone="error" title="E-mail non envoyé">
        Le serveur d’envoi n’a pas répondu. Réessayez plus tard ou transmettez le lien d’activation.
      </Alert>
    )
  return null
}

/**
 * Activation d'un compte : e-mail de validation, ou lien à transmettre soi-même (WhatsApp, SMS…).
 * `delivery` : résultat de l'e-mail envoyé à la création. Le lien n'est demandé qu'au clic : chaque remise
 * est journalisée par le serveur, et le lien n'est jamais conservé par l'interface.
 */
export function ActivationLinkDialog({ account, intro, delivery: initialDelivery = null, onClose }) {
  const notify = useNotify()
  const field = useRef(null)
  const [result, setResult] = useState(null)
  const [delivery, setDelivery] = useState(initialDelivery)
  const mail = useSubmit()
  const link = useSubmit()
  const busy = mail.saving || link.saving

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(result.link)
      notify('Lien copié : collez-le dans votre message.')
    } catch {
      // Presse-papiers indisponible (adresse non sécurisée) : le lien est sélectionné pour une copie manuelle.
      field.current?.select()
      notify('Copie automatique impossible : le lien est sélectionné, copiez-le avec Ctrl+C.')
    }
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title="Activation du compte"
      description={account.fullName}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Fermer
          </Button>
          <Button
            variant={delivery === null ? 'primary' : 'secondary'}
            icon={Mail}
            iconPosition="left"
            loading={mail.saving}
            disabled={busy}
            onClick={() => mail.run(async () => setDelivery(await sendActivationEmail(account.id)))}
          >
            {delivery === null ? 'Envoyer l’e-mail' : 'Renvoyer l’e-mail'}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-5">
        {intro && <p className="text-small text-muted">{intro}</p>}
        <DeliveryNotice delivery={delivery} email={account.email} />
        <p className="text-small text-muted">
          L’e-mail d’activation contient un lien personnel : {account.firstName ?? account.fullName} y choisit son mot de passe, ce qui
          valide son adresse et ouvre son compte.
        </p>
        <ActionError error={mail.failure} />

        <section aria-labelledby="activation-link-title" className="flex flex-col gap-3 border-t border-line pt-5">
          <h3 id="activation-link-title" className="text-small font-semibold text-text">
            Lien d’activation à transmettre vous-même
          </h3>
          <p className="text-small text-muted">
            Envoyez-le uniquement à cette personne{account.phone ? `, par exemple au ${account.phone}` : ''}, par WhatsApp ou SMS.
          </p>
          {result ? (
            <>
              <div className="flex gap-2">
                <input
                  id="activation-link"
                  ref={field}
                  readOnly
                  aria-label="Lien à transmettre"
                  value={result.link}
                  onFocus={(event) => event.target.select()}
                  className={controlClasses(false)}
                />
                <Button icon={Copy} iconPosition="left" onClick={copy} className="shrink-0">
                  Copier
                </Button>
              </div>
              <p className="text-caption text-muted">
                Valable {result.validity}, une seule fois. Passé ce délai, obtenez un nouveau lien ou renvoyez l’e-mail.
              </p>
            </>
          ) : (
            <Button
              variant="secondary"
              size="sm"
              icon={KeyRound}
              iconPosition="left"
              loading={link.saving}
              disabled={busy}
              className="self-start"
              onClick={() => link.run(async () => setResult(await getActivationLink(account.id)))}
            >
              Obtenir le lien
            </Button>
          )}
          <ActionError error={link.failure} />
        </section>
      </div>
    </Dialog>
  )
}

import { ArrowRight, LockKeyhole } from 'lucide-react'
import { MessagePage } from '@/components/common/MessagePage'
import { Button } from '@/components/ui/Button'
import { ROUTES } from '@/config/routes'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'

/**
 * Entrée « Se connecter ». Les espaces privés relèvent de la phase 4 :
 * la page l'indique clairement plutôt que d'afficher un faux formulaire de connexion.
 */
export default function LoginPlaceholderPage() {
  useDocumentMeta({ title: 'Se connecter' })
  return (
    <MessagePage
      icon={LockKeyhole}
      eyebrow="Espaces apprenant et formateur"
      title="Les espaces personnels arrivent bientôt."
      description="La connexion aux espaces apprenant, formateur et administration sera ouverte prochainement. Les accès sont communiqués aux apprenants après la confirmation de leur inscription."
    >
      <Button to={ROUTES.preRegistration} icon={ArrowRight}>
        Faire une préinscription
      </Button>
      <Button to={ROUTES.contact} variant="secondary">
        Nous contacter
      </Button>
    </MessagePage>
  )
}

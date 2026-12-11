import { Compass } from 'lucide-react'
import { MessagePage } from '@/components/common/MessagePage'
import { Button } from '@/components/ui/Button'
import { ROUTES } from '@/config/routes'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'

export default function NotFoundPage() {
  useDocumentMeta({ title: 'Page introuvable' })
  return (
    <MessagePage
      icon={Compass}
      eyebrow="Erreur 404"
      title="Cette page est introuvable."
      description="Le lien est peut-être incorrect, ou la page a été déplacée. Reprenez depuis l’accueil ou consultez nos formations."
    >
      <Button to={ROUTES.home}>Retour à l’accueil</Button>
      <Button to={ROUTES.courses} variant="secondary">
        Voir les formations
      </Button>
    </MessagePage>
  )
}

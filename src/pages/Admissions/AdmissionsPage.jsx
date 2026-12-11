import { ArrowRight } from 'lucide-react'
import banner from '@/assets/images/photos/banniere-admissions.webp'
import { PageHeader } from '@/components/common/PageHeader'
import { Button } from '@/components/ui/Button'
import { ROUTES } from '@/config/routes'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { AdmissionFaqSection } from './sections/AdmissionFaqSection'
import { PricingSection } from './sections/PricingSection'
import { ProcessSection } from './sections/ProcessSection'
import { RequirementsSection } from './sections/RequirementsSection'

export default function AdmissionsPage() {
  useDocumentMeta({
    title: 'Admissions et tarifs',
    description:
      'Parcours d’admission, tarifs des formations, prérequis et modalités : tout pour rejoindre ELITE TECH ACADEMY à Mbour, au Sénégal.',
  })

  return (
    <>
      <PageHeader
        eyebrow="Admissions"
        title="Rejoindre l’académie, en toute clarté."
        description="Les étapes, les tarifs et les prérequis de chaque formation : tout ce qu’il faut savoir avant de vous lancer, sans mauvaise surprise."
        image={{ src: banner, position: 'center 30%' }}
      >
        <div className="flex flex-col gap-3 pt-2 sm:flex-row">
          <Button variant="accent" size="lg" to={ROUTES.preRegistration} icon={ArrowRight}>
            Faire une préinscription
          </Button>
          <Button variant="light" size="lg" href="#tarifs">
            Voir les tarifs
          </Button>
        </div>
      </PageHeader>
      <ProcessSection />
      <PricingSection />
      <RequirementsSection />
      <AdmissionFaqSection />
    </>
  )
}

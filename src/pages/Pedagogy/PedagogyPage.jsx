import banner from '@/assets/images/photos/banniere-pedagogie.webp'
import { PageHeader } from '@/components/common/PageHeader'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { AttestationSection } from './sections/AttestationSection'
import { JourneySection } from './sections/JourneySection'
import { PrinciplesSection } from './sections/PrinciplesSection'
import { SupportSection } from './sections/SupportSection'

export default function PedagogyPage() {
  useDocumentMeta({ page: 'pedagogy' })

  return (
    <>
      <PageHeader
        eyebrow="Notre pédagogie"
        title="Apprendre avec méthode, pratiquer avec confiance."
        description="Des cours structurés, beaucoup de pratique et un suivi attentif de chaque apprenant : notre façon de transformer chaque notion travaillée en compétence maîtrisée."
        image={{ src: banner, position: 'center 30%' }}
      />
      <PrinciplesSection />
      <JourneySection />
      <SupportSection />
      <AttestationSection />
    </>
  )
}

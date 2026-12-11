import banner from '@/assets/images/photos/banniere-a-propos.webp'
import { PageHeader } from '@/components/common/PageHeader'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { MISSION } from '@/data/institution'
import { AudienceSection } from './sections/AudienceSection'
import { HistorySection } from './sections/HistorySection'
import { KeyFactsSection } from './sections/KeyFactsSection'
import { PillarsSection } from './sections/PillarsSection'
import { TeamSection } from './sections/TeamSection'
import { ValuesSection } from './sections/ValuesSection'

export default function AboutPage() {
  useDocumentMeta({
    title: 'À propos',
    description:
      'Histoire, mission, équipe et valeurs de ELITE TECH ACADEMY, académie de formation informatique et technologique à Mbour, au Sénégal.',
  })

  return (
    <>
      <PageHeader
        eyebrow="À propos"
        title="Former l’élite technologique de demain."
        description={MISSION.text}
        image={{ src: banner, position: 'center 35%' }}
      />
      <KeyFactsSection />
      <HistorySection />
      <PillarsSection />
      <TeamSection />
      <ValuesSection />
      <AudienceSection />
    </>
  )
}

import banner from '@/assets/images/photos/banniere-a-propos.webp'
import { PageHeader } from '@/components/common/PageHeader'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { useSiteContent } from '@/hooks/useSiteContent'
import { textOf } from '@/services/siteContentService'
import { AudienceSection } from './sections/AudienceSection'
import { HistorySection } from './sections/HistorySection'
import { KeyFactsSection } from './sections/KeyFactsSection'
import { PillarsSection } from './sections/PillarsSection'
import { TeamSection } from './sections/TeamSection'
import { ValuesSection } from './sections/ValuesSection'

export default function AboutPage() {
  const { texts } = useSiteContent()
  useDocumentMeta({ page: 'about' })

  return (
    <>
      <PageHeader
        eyebrow="À propos"
        title="Former l’élite technologique de demain."
        description={textOf(texts.mission)}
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

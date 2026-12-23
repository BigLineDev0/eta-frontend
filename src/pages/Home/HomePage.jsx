import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { AboutPreviewSection } from './sections/AboutPreviewSection'
import { AdmissionSection } from './sections/AdmissionSection'
import { CoursesPreviewSection } from './sections/CoursesPreviewSection'
import { EngagementSection } from './sections/EngagementSection'
import { FaqSection } from './sections/FaqSection'
import { HeroCarousel } from './sections/hero/HeroCarousel'
import { TestimonialsSection } from './sections/TestimonialsSection'

/** Page d'accueil. Le CTA final et le footer sont fournis par le layout. */
export default function HomePage() {
  useDocumentMeta({ page: 'home' })

  return (
    <>
      <HeroCarousel />
      <EngagementSection />
      <AboutPreviewSection />
      <CoursesPreviewSection />
      <TestimonialsSection />
      <AdmissionSection />
      <FaqSection />
    </>
  )
}

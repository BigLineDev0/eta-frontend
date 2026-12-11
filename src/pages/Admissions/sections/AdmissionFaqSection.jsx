import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Reveal } from '@/animations/Reveal'
import { FaqAccordion } from '@/components/common/FaqAccordion'
import { HelpCard } from '@/components/common/HelpCard'
import { Container } from '@/components/ui/Container'
import { SectionHeading } from '@/components/ui/SectionHeading'
import { ROUTES } from '@/config/routes'
import { ADMISSION_FAQ_IDS } from '@/data/admissions'
import { faqByIds } from '@/data/faq'

const ITEMS = faqByIds(ADMISSION_FAQ_IDS)

/** Questions d'admission (reprises de la FAQ générale). */
export function AdmissionFaqSection() {
  return (
    <section aria-labelledby="admission-faq-title" className="section-y bg-surface">
      <Container className="grid gap-12 lg:grid-cols-12 lg:gap-16">
        <Reveal className="lg:col-span-5">
          <div className="flex flex-col gap-8 lg:sticky lg:top-32">
            <SectionHeading
              id="admission-faq-title"
              eyebrow="Avant de vous inscrire"
              title="Vos questions sur l’admission."
              description="Engagement, orientation, paiement : les réponses aux questions que l’on nous pose le plus avant une inscription."
            />
            <HelpCard surface="white" />
          </div>
        </Reveal>
        <Reveal className="flex flex-col gap-6 lg:col-span-7" delay={0.1}>
          <FaqAccordion items={ITEMS} openFirst />
          <Link
            to={ROUTES.faq}
            className="group inline-flex items-center gap-2 self-start rounded-sm text-small font-semibold text-blue-800 hover:text-blue-600"
          >
            Toutes les questions fréquentes
            <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
          </Link>
        </Reveal>
      </Container>
    </section>
  )
}

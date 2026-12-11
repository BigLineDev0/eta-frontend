import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Reveal } from '@/animations/Reveal'
import { FaqAccordion } from '@/components/common/FaqAccordion'
import { HelpCard } from '@/components/common/HelpCard'
import { Container } from '@/components/ui/Container'
import { SectionHeading } from '@/components/ui/SectionHeading'
import { ROUTES } from '@/config/routes'
import { FAQ_HOME } from '@/data/faq'

/** Questions fréquentes (sélection) : aide collante à gauche, accordéon à droite, lien vers la FAQ complète. */
export function FaqSection() {
  return (
    <section aria-labelledby="faq-title" className="section-y bg-white">
      <Container className="grid gap-12 lg:grid-cols-12 lg:gap-16">
        <Reveal className="lg:col-span-5">
          <div className="flex flex-col gap-8 lg:sticky lg:top-32">
            <SectionHeading
              id="faq-title"
              eyebrow="Questions fréquentes"
              title="Les réponses avant de vous lancer."
              description="Formations, durée, tarifs, inscription : l’essentiel pour préparer votre projet."
            />
            <HelpCard />
          </div>
        </Reveal>

        <Reveal className="flex flex-col gap-6 lg:col-span-7" delay={0.1}>
          <FaqAccordion items={FAQ_HOME} openFirst />
          <Link
            to={ROUTES.faq}
            className="group inline-flex items-center gap-2 self-start rounded-sm text-small font-semibold text-blue-800 hover:text-blue-600"
          >
            Voir toutes les questions
            <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
          </Link>
        </Reveal>
      </Container>
    </section>
  )
}

import { ArrowRight } from 'lucide-react'
import { Reveal, RevealGroup, RevealItem } from '@/animations/Reveal'
import { Button } from '@/components/ui/Button'
import { Container } from '@/components/ui/Container'
import { SectionHeading } from '@/components/ui/SectionHeading'
import { ROUTES } from '@/config/routes'
import { ADMISSION_STEPS } from '@/data/institution'

/** « Comment nous rejoindre » : le parcours d'admission (cahier des charges §8.1, parcours A). */
export function AdmissionSection() {
  return (
    <section aria-labelledby="admission-title" className="section-y bg-surface">
      <Container>
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <Reveal>
            <SectionHeading
              id="admission-title"
              eyebrow="Admission"
              title="Rejoindre l’académie, étape par étape."
              description="Une préinscription en ligne suffit pour démarrer. L’équipe des admissions vous accompagne ensuite jusqu’à votre première séance."
            />
          </Reveal>
          <Reveal delay={0.1} className="shrink-0">
            <Button to={ROUTES.preRegistration} icon={ArrowRight}>
              Faire une préinscription
            </Button>
          </Reveal>
        </div>

        <RevealGroup as="ol" className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
          {ADMISSION_STEPS.map((step, index) => (
            <RevealItem as="li" key={step.title} className="flex flex-col gap-4 rounded-lg border border-line bg-white p-6 shadow-sm">
              <span className="grid size-10 place-items-center rounded-full bg-blue-800 text-small font-bold text-white tabular">
                {index + 1}
              </span>
              <h3 className="text-h4 font-semibold text-blue-800">{step.title}</h3>
              <p className="text-small text-muted">{step.text}</p>
            </RevealItem>
          ))}
        </RevealGroup>
      </Container>
    </section>
  )
}

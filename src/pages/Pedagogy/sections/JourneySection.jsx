import { m } from 'framer-motion'
import { ArrowRight } from 'lucide-react'
import { Reveal, RevealGroup, RevealItem } from '@/animations/Reveal'
import { EASE_OUT } from '@/animations/variants'
import { Button } from '@/components/ui/Button'
import { Container } from '@/components/ui/Container'
import { SectionHeading } from '@/components/ui/SectionHeading'
import { ROUTES } from '@/config/routes'
import { LEARNING_JOURNEY } from '@/data/pedagogy'

/**
 * Déroulement d'une formation : frise horizontale dès 1100 px (le trait se trace à l'entrée
 * dans l'écran), liste verticale reliée en dessous.
 */
export function JourneySection() {
  return (
    <section aria-labelledby="journey-title" className="section-y bg-surface">
      <Container>
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <Reveal>
            <SectionHeading
              id="journey-title"
              eyebrow="Le parcours"
              title="Le déroulement d’une formation."
              description="Cinq temps forts, de votre arrivée dans la session jusqu’au bilan final."
            />
          </Reveal>
          <Reveal delay={0.1} className="shrink-0">
            <Button to={ROUTES.courses} variant="secondary" icon={ArrowRight}>
              Voir les programmes
            </Button>
          </Reveal>
        </div>

        <div className="relative mt-14">
          {/* Trait de la frise (desktop) : se trace de gauche à droite. */}
          <div aria-hidden="true" className="absolute top-5 right-[10%] left-[10%] hidden h-px bg-line-strong lg:block">
            <m.span
              className="absolute inset-0 origin-left bg-blue-800"
              initial={{ scaleX: 0 }}
              whileInView={{ scaleX: 1 }}
              viewport={{ once: true, amount: 'all' }}
              transition={{ duration: 1.4, ease: EASE_OUT, delay: 0.2 }}
            />
          </div>

          <RevealGroup as="ol" stagger={0.12} className="relative grid grid-cols-1 gap-0 lg:grid-cols-5 lg:gap-6">
            {LEARNING_JOURNEY.map((step, index) => {
              const last = index === LEARNING_JOURNEY.length - 1
              return (
                <RevealItem
                  as="li"
                  key={step.title}
                  className="relative flex gap-5 pb-10 last:pb-0 lg:flex-col lg:items-center lg:pb-0 lg:text-center"
                >
                  {/* Trait vertical (mobile/tablette). */}
                  {!last && <span aria-hidden="true" className="absolute top-10 bottom-0 left-5 w-px bg-line-strong lg:hidden" />}
                  <span
                    className={`relative z-10 grid size-10 shrink-0 place-items-center rounded-full text-small font-bold tabular ring-8 ring-surface ${
                      last ? 'bg-orange-500 text-white' : 'bg-blue-800 text-white'
                    }`}
                  >
                    {index + 1}
                  </span>
                  <div className="flex flex-col gap-2 pt-1.5 lg:pt-0">
                    <h3 className="text-h4 font-semibold text-blue-800">{step.title}</h3>
                    <p className="max-w-[46ch] text-small text-muted lg:max-w-none">{step.text}</p>
                  </div>
                </RevealItem>
              )
            })}
          </RevealGroup>
        </div>
      </Container>
    </section>
  )
}

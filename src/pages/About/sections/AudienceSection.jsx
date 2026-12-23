import { CircleCheck } from 'lucide-react'
import { Reveal } from '@/animations/Reveal'
import { Container } from '@/components/ui/Container'
import { SectionHeading } from '@/components/ui/SectionHeading'
import { AUDIENCES } from '@/data/institution'
import { DELIVERY_MODES } from '@/data/courses'

/** Publics accueillis et modalités d'apprentissage. */
export function AudienceSection() {
  return (
    <section aria-labelledby="audience-title" className="section-y bg-surface">
      <Container className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16">
        <Reveal className="lg:col-span-5">
          <SectionHeading
            id="audience-title"
            eyebrow="Pour qui ?"
            title="Une académie ouverte à tous les profils motivés."
            description="Que vous découvriez le numérique ou souhaitiez vous perfectionner, nos parcours s’adaptent à votre point de départ et à vos objectifs."
          />
        </Reveal>

        <Reveal className="flex flex-col gap-8 lg:col-span-7" delay={0.1}>
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {AUDIENCES.map((audience) => (
              <li key={audience} className="flex items-center gap-3 rounded-lg border border-line bg-white px-4 py-3.5 text-body text-text">
                <CircleCheck className="size-5 shrink-0 text-blue-600" aria-hidden="true" />
                {audience}
              </li>
            ))}
          </ul>

          <div className="rounded-lg border border-line bg-white p-6">
            <h3 className="text-h4 font-semibold text-blue-800">Trois façons d’apprendre</h3>
            <p className="mt-1 text-small text-muted">Selon la formation et vos contraintes.</p>
            <ul className="mt-4 flex flex-wrap gap-2">
              {DELIVERY_MODES.map((mode) => (
                <li key={mode.id} className="rounded-md bg-blue-100 px-3 py-1.5 text-small font-semibold text-blue-800">
                  {mode.label}
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
      </Container>
    </section>
  )
}

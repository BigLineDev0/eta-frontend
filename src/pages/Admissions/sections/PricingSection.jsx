import { ArrowRight, CalendarRange, MessageCircle } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Reveal, RevealGroup, RevealItem } from '@/animations/Reveal'
import classPhoto from '@/assets/images/photos/hero-apprenante-classe.webp'
import { Button } from '@/components/ui/Button'
import { Container } from '@/components/ui/Container'
import { SectionHeading } from '@/components/ui/SectionHeading'
import { ROUTES } from '@/config/routes'
import { useCourses } from '@/hooks/useCourses'
import { formatFcfa } from '@/utils/format'

function CourseLinks({ courses }) {
  return (
    <ul className="flex flex-col">
      {courses.map((course) => (
        <li key={course.id} className="border-t border-white/12">
          <Link
            to={ROUTES.courseDetail(course.slug)}
            className="group flex items-center justify-between gap-4 rounded-sm py-3 text-small font-medium text-white/90 transition-colors hover:text-white"
          >
            {course.title}
            <ArrowRight
              className="size-4 shrink-0 text-orange-400 transition-transform duration-300 group-hover:translate-x-1"
              aria-hidden="true"
            />
          </Link>
        </li>
      ))}
    </ul>
  )
}

/** Tarifs en vigueur (données du catalogue) : section bleu nuit, cartes en verre dépoli. */
export function PricingSection() {
  const { data: courses } = useCourses()
  const priced = (courses ?? []).filter((course) => course.pricing)
  const onRequest = (courses ?? []).filter((course) => !course.pricing)
  const reference = priced[0]?.pricing

  return (
    <section
      id="tarifs"
      aria-labelledby="pricing-title"
      className="section-y on-dark relative isolate scroll-mt-24 overflow-hidden bg-blue-900"
    >
      <img src={classPhoto} alt="" aria-hidden="true" loading="lazy" className="absolute inset-0 -z-10 size-full object-cover opacity-25" />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-b from-blue-900/95 via-blue-900/85 to-blue-900" />

      <Container>
        <Reveal>
          <SectionHeading
            id="pricing-title"
            tone="light"
            eyebrow="Tarifs"
            title="Des tarifs clairs, réglés au mois."
            description="Les montants en vigueur, sans frais cachés. Un échéancier vous est remis à l’inscription."
          />
        </Reveal>

        <RevealGroup stagger={0.12} className="mt-12 grid grid-cols-1 gap-5 lg:grid-cols-12 lg:gap-6">
          {reference && (
            <RevealItem className="glass-dark flex flex-col gap-8 rounded-xl p-7 md:p-9 lg:col-span-7">
              <div className="flex flex-col gap-2">
                <p className="text-overline font-semibold tracking-[0.12em] text-orange-400 uppercase">Formations professionnelles</p>
                <h3 className="text-h3 font-semibold text-white">Un parcours complet, réglé mois par mois.</h3>
              </div>

              <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1 rounded-lg border border-white/12 bg-white/5 p-5">
                  <dt className="text-small text-blue-200">Frais d’inscription</dt>
                  <dd className="font-display text-h2 font-extrabold text-white tabular">{formatFcfa(reference.registrationFee)}</dd>
                  <dd className="text-caption text-blue-200">Réglés une seule fois</dd>
                </div>
                <div className="flex flex-col gap-1 rounded-lg border border-orange-400/40 bg-orange-500/10 p-5">
                  <dt className="text-small text-blue-200">Mensualité</dt>
                  <dd className="font-display text-h2 font-extrabold text-white tabular">{formatFcfa(reference.monthlyFee)}</dd>
                  <dd className="text-caption text-blue-200">Par mois de formation</dd>
                </div>
              </dl>

              <p className="flex items-center gap-3 text-small text-blue-100">
                <CalendarRange className="size-5 shrink-0 text-orange-400" aria-hidden="true" />
                Durée habituelle : {priced[0].duration}
              </p>

              <CourseLinks courses={priced} />
            </RevealItem>
          )}

          <RevealItem className="glass-dark flex flex-col gap-8 rounded-xl p-7 md:p-9 lg:col-span-5">
            <div className="flex flex-col gap-2">
              <p className="text-overline font-semibold tracking-[0.12em] text-orange-400 uppercase">Renforcement et initiation</p>
              <h3 className="text-h3 font-semibold text-white">Un tarif ajusté à votre formule.</h3>
            </div>
            <p className="text-body text-blue-100">
              Le contenu et le rythme de ces accompagnements se définissent avec vous. Le tarif vous est communiqué une fois la formule
              arrêtée ensemble.
            </p>
            <CourseLinks courses={onRequest} />
            <Button variant="inverse" to={ROUTES.contact} icon={MessageCircle} iconPosition="left" className="mt-auto self-start">
              Demander un tarif
            </Button>
          </RevealItem>
        </RevealGroup>

        <Reveal as="p" className="mt-8 max-w-[72ch] text-small text-blue-200">
          Tarifs en vigueur, susceptibles d’évoluer. Les moyens de paiement acceptés vous sont précisés lors de l’échange avec l’équipe.
        </Reveal>
      </Container>
    </section>
  )
}

import { MessageSquareQuote } from 'lucide-react'
import { Reveal, RevealGroup, RevealItem } from '@/animations/Reveal'
import backdrop from '@/assets/images/photos/banniere-formations.webp'
import { TestimonialCard } from '@/components/common/TestimonialCard'
import { Button } from '@/components/ui/Button'
import { Container } from '@/components/ui/Container'
import { SectionHeading } from '@/components/ui/SectionHeading'
import { ROUTES } from '@/config/routes'
import { CONTACT, SITE } from '@/config/site'
import { useAsync } from '@/hooks/useAsync'
import { getTestimonials } from '@/services/testimonialService'
import { cn } from '@/utils/cn'
import { buildMailto } from '@/utils/mailto'

const SHARE_LINK = buildMailto({
  to: CONTACT.email,
  subject: `Mon témoignage — ${SITE.name}`,
  lines: [
    ['Prénom et nom', ' '],
    ['Formation suivie', ' '],
    ['', 'Mon témoignage :'],
  ],
})

/** Appel à témoignages : affiché tant qu'aucun témoignage n'est publié. */
function ShareInvitation() {
  return (
    <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-16">
      <Reveal className="lg:col-span-6">
        <SectionHeading
          id="testimonials-title"
          tone="light"
          eyebrow="Témoignages"
          title="Votre réussite, racontée par vous."
          description={`Cet espace donne la parole aux apprenants de ${SITE.name}. Chaque témoignage est publié sous le nom de son auteur, avec son accord.`}
        />
      </Reveal>
      <Reveal className="lg:col-span-6" delay={0.1}>
        <div className="glass-dark flex flex-col gap-6 rounded-xl p-7 md:p-10">
          <span className="grid size-12 place-items-center rounded-lg border border-white/15 bg-white/10 text-orange-400">
            <MessageSquareQuote className="size-6" aria-hidden="true" />
          </span>
          <div className="flex flex-col gap-2">
            <h3 className="text-h3 font-semibold text-white">Vous avez suivi une formation chez nous ?</h3>
            <p className="text-body text-blue-100">
              Racontez ce que vous avez appris et ce que la formation a changé pour vous. Votre expérience aidera les futurs apprenants à
              choisir leur parcours.
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button href={SHARE_LINK} variant="inverse" size="lg">
              Partager mon témoignage
            </Button>
            <Button to={ROUTES.contact} variant="light" size="lg">
              Nous contacter
            </Button>
          </div>
        </div>
      </Reveal>
    </div>
  )
}

/**
 * Témoignages : section bleu nuit, photo d'apprenants assombrie en fond,
 * cartes en verre dépoli. Le premier témoignage est mis en avant.
 * Sans témoignage publié (data/testimonials.js), un appel à témoignages s'affiche.
 */
export function TestimonialsSection() {
  const { data: testimonials, isLoading } = useAsync(getTestimonials, 'testimonials')
  const hasTestimonials = testimonials?.length > 0

  return (
    <section aria-labelledby="testimonials-title" className="section-y on-dark relative isolate overflow-hidden bg-blue-900">
      <img src={backdrop} alt="" aria-hidden="true" loading="lazy" className="absolute inset-0 -z-10 size-full object-cover opacity-30" />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-br from-blue-900/95 via-blue-900/80 to-blue-800/90" />

      <Container>
        {isLoading ? (
          <div className="min-h-[320px]" />
        ) : hasTestimonials ? (
          <>
            <Reveal>
              <SectionHeading
                id="testimonials-title"
                tone="light"
                eyebrow="Témoignages"
                title="Ils ont suivi nos formations."
                description="Des apprenants racontent leur parcours à l’académie, avec leurs mots."
              />
            </Reveal>
            <RevealGroup as="ul" stagger={0.1} className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-3 lg:gap-6">
              {testimonials.map((testimonial, index) => (
                <RevealItem
                  as="li"
                  key={testimonial.id}
                  className={cn(index === 0 && testimonials.length >= 3 && 'md:col-span-2 lg:row-span-2')}
                >
                  <TestimonialCard testimonial={testimonial} featured={index === 0 && testimonials.length >= 3} />
                </RevealItem>
              ))}
            </RevealGroup>
          </>
        ) : (
          <ShareInvitation />
        )}
      </Container>
    </section>
  )
}

import { ArrowRight } from 'lucide-react'
import { Reveal } from '@/animations/Reveal'
import { Button } from '@/components/ui/Button'
import { Container } from '@/components/ui/Container'
import { ROUTES } from '@/config/routes'

/**
 * Bandeau d'appel final (brief), placé juste avant le footer.
 * Compact : une ligne titre + texte, une ligne d'actions.
 */
export function FinalCta() {
  return (
    <section aria-labelledby="final-cta-title" className="bg-white pt-4 pb-16 lg:pb-20">
      <Container>
        <Reveal className="on-dark relative overflow-hidden rounded-xl bg-blue-800 px-6 py-10 sm:px-10 lg:px-14 lg:py-12">
          <div className="relative flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex max-w-[620px] flex-col gap-3">
              <h2 id="final-cta-title" className="font-display text-h2 font-extrabold text-white">
                Votre prochaine étape commence ici.
              </h2>
              <p className="text-lead text-blue-200">
                Rejoignez ELITE TECH ACADEMY et donnez une nouvelle dimension à vos compétences numériques.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button variant="accent" size="lg" to={ROUTES.preRegistration} icon={ArrowRight}>
                Je m’inscris
              </Button>
              <Button variant="light" size="lg" to={ROUTES.contact}>
                Nous contacter
              </Button>
            </div>
          </div>
        </Reveal>
      </Container>
    </section>
  )
}

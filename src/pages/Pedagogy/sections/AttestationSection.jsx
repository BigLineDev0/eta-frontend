import { ArrowRight, Check, Fingerprint } from 'lucide-react'
import { Reveal } from '@/animations/Reveal'
import logoWebp from '@/assets/brand/logo-horizontal-couleur.webp'
import { Button } from '@/components/ui/Button'
import { Container } from '@/components/ui/Container'
import { SectionHeading } from '@/components/ui/SectionHeading'
import { ROUTES } from '@/config/routes'
import { ATTESTATION } from '@/data/pedagogy'

/**
 * Attestation : conditions d'obtention à gauche, à droite le contenu du document
 * (libellés uniquement, aucune donnée d'apprenant).
 */
export function AttestationSection() {
  return (
    <section aria-labelledby="attestation-title" className="section-y bg-white">
      <Container className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-16">
        <Reveal className="flex flex-col gap-8 lg:col-span-6">
          <SectionHeading id="attestation-title" eyebrow={ATTESTATION.eyebrow} title={ATTESTATION.title} description={ATTESTATION.text} />
          <div className="flex flex-col gap-4">
            <p className="text-small font-semibold text-text">Conditions de délivrance</p>
            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {ATTESTATION.conditions.map((condition) => (
                <li key={condition} className="flex items-start gap-3 text-body text-text">
                  <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-blue-100 text-blue-800">
                    <Check className="size-3.5" strokeWidth={3} aria-hidden="true" />
                  </span>
                  {condition}
                </li>
              ))}
            </ul>
          </div>
          <Button to={ROUTES.certificateVerification} icon={ArrowRight} className="self-start">
            Vérifier une attestation
          </Button>
        </Reveal>

        <Reveal delay={0.12} className="lg:col-span-6">
          <div className="relative mx-auto max-w-[480px]">
            {/* Feuille arrière : donne l'épaisseur d'un document papier. */}
            <div aria-hidden="true" className="absolute inset-0 translate-x-3 translate-y-3 rounded-xl border border-line bg-sunken" />
            <div className="relative flex flex-col gap-6 rounded-xl border border-line bg-white p-7 shadow-lift md:p-9">
              <div className="flex items-center justify-between gap-4 border-b border-line pb-5">
                <img src={logoWebp} alt="ELITE TECH ACADEMY" width={320} height={112} className="h-11 w-auto" loading="lazy" />
                <span className="text-overline font-semibold tracking-[0.14em] text-muted uppercase">Attestation</span>
              </div>
              <p className="text-small font-semibold text-blue-800">Ce que mentionne chaque attestation</p>
              <ul className="flex flex-col">
                {ATTESTATION.fields.map((field, index) => {
                  const reference = index === ATTESTATION.fields.length - 1
                  return (
                    <li key={field} className="flex items-center gap-4 border-b border-dashed border-line py-3 last:border-b-0">
                      <span className="flex items-center gap-3 text-small text-text">
                        {reference ? (
                          <Fingerprint className="size-4 shrink-0 text-orange-500" aria-hidden="true" />
                        ) : (
                          <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-blue-800" />
                        )}
                        <span className={reference ? 'font-semibold text-blue-800' : undefined}>{field}</span>
                      </span>
                      <span aria-hidden="true" className="h-2 min-w-6 flex-1 rounded-full bg-sunken" />
                    </li>
                  )
                })}
              </ul>
            </div>
          </div>
        </Reveal>
      </Container>
    </section>
  )
}

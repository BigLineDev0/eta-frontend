import { RevealGroup, RevealItem } from '@/animations/Reveal'
import { Container } from '@/components/ui/Container'
import { SITE } from '@/config/site'
import { COURSES, DELIVERY_MODES } from '@/data/courses'

const FACTS = [
  { value: String(SITE.foundedYear), label: 'Création, sous le nom Groupe Codeur' },
  { value: String(COURSES.length), label: 'Parcours de formation' },
  { value: String(DELIVERY_MODES.length), label: 'Formats : présentiel, en ligne, hybride' },
  { value: 'Mbour', label: 'Notre implantation au Sénégal' },
]

/**
 * Repères chiffrés, tous vérifiables (config/site.js, data/courses.js).
 * Barre de verre dépoli qui chevauche le bas de la bannière.
 */
export function KeyFactsSection() {
  return (
    <section aria-label="L’académie en quelques repères" className="relative z-10 -mt-10 md:-mt-14">
      <Container>
        <RevealGroup
          as="dl"
          className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-white/70 bg-line/70 shadow-lg backdrop-blur-xl lg:grid-cols-4"
        >
          {FACTS.map((fact) => (
            <RevealItem key={fact.label} className="flex flex-col gap-1.5 bg-white/88 p-5 md:p-7">
              <dt className="order-2 text-small text-muted">{fact.label}</dt>
              <dd className="order-1 font-display text-h2 font-extrabold text-blue-800 tabular">{fact.value}</dd>
            </RevealItem>
          ))}
        </RevealGroup>
      </Container>
    </section>
  )
}

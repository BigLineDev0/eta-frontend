import { Reveal, RevealGroup, RevealItem } from '@/animations/Reveal'
import { DynamicIcon } from '@/components/common/icons'
import { Container } from '@/components/ui/Container'
import { SectionHeading } from '@/components/ui/SectionHeading'
import { VALUES } from '@/data/institution'

/** Les sept valeurs : grille de 4 colonnes dont la première cellule porte le titre. */
export function ValuesSection() {
  return (
    <section aria-labelledby="values-title" className="section-y bg-white">
      <Container>
        <RevealGroup
          as="ul"
          className="grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-4"
        >
          <Reveal as="li" className="flex flex-col justify-center gap-4 bg-blue-800 p-8 sm:col-span-2 lg:col-span-1">
            <SectionHeading
              id="values-title"
              eyebrow="Nos valeurs"
              title="Ce en quoi nous croyons."
              tone="light"
              titleClassName="text-h3 lg:text-h2"
            />
          </Reveal>
          {VALUES.map((value) => (
            <RevealItem
              as="li"
              key={value.id}
              className="group flex flex-col gap-3 bg-white p-6 transition-colors duration-300 hover:bg-surface md:p-8"
            >
              <DynamicIcon name={value.icon} className="size-6 text-blue-600 transition-colors group-hover:text-orange-700" />
              <h3 className="text-h4 font-semibold text-blue-800">{value.title}</h3>
              <p className="text-small text-muted">{value.text}</p>
            </RevealItem>
          ))}
        </RevealGroup>
      </Container>
    </section>
  )
}

import { Compass, Eye, Target } from 'lucide-react'
import { Reveal, RevealGroup, RevealItem } from '@/animations/Reveal'
import groupPhoto from '@/assets/images/photos/hero-groupe-projet.webp'
import { Container } from '@/components/ui/Container'
import { SectionHeading } from '@/components/ui/SectionHeading'
import { useSiteContent } from '@/hooks/useSiteContent'
import { textOf } from '@/services/siteContentService'

const PILLARS = [
  { key: 'mission', icon: Target },
  { key: 'vision', icon: Eye },
  { key: 'approach', icon: Compass },
]

/**
 * Mission, vision, approche : section bleu nuit, photo d'apprenants assombrie en fond
 * et cartes en verre dépoli posées dessus.
 */
export function PillarsSection() {
  const { texts } = useSiteContent()
  const pillars = PILLARS.map(({ key, icon }) => ({ icon, title: texts[key].title, text: textOf(texts[key]) }))
  return (
    <section aria-labelledby="pillars-title" className="section-y on-dark relative isolate overflow-hidden bg-blue-900">
      <img src={groupPhoto} alt="" aria-hidden="true" loading="lazy" className="absolute inset-0 -z-10 size-full object-cover opacity-35" />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-b from-blue-900/95 via-blue-900/80 to-blue-900/95" />

      <Container>
        <Reveal>
          <SectionHeading
            id="pillars-title"
            tone="light"
            eyebrow="Ce qui nous guide"
            title="Une mission claire, une méthode exigeante."
            description="Trois engagements structurent chacune de nos formations, du premier cours au projet final."
          />
        </Reveal>

        <RevealGroup as="ul" stagger={0.1} className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-3 lg:gap-6">
          {pillars.map(({ title, text, icon: Icon }) => (
            <RevealItem
              as="li"
              key={title}
              className="glass-dark flex flex-col gap-5 rounded-xl p-7 transition-[background-color,translate] duration-500 ease-out-soft hover:-translate-y-1 hover:bg-white/10 md:p-8"
            >
              <span className="grid size-12 place-items-center rounded-lg border border-white/15 bg-white/10 text-orange-400">
                <Icon className="size-6" aria-hidden="true" />
              </span>
              <h3 className="text-h3 font-semibold text-white">{title}</h3>
              <p className="text-body text-blue-100">{text}</p>
            </RevealItem>
          ))}
        </RevealGroup>
      </Container>
    </section>
  )
}

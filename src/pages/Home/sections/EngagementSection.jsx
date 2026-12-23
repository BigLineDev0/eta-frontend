import { Reveal, RevealGroup, RevealItem } from '@/animations/Reveal'
import { DynamicIcon } from '@/components/common/icons'
import { Container } from '@/components/ui/Container'
import { SectionHeading } from '@/components/ui/SectionHeading'
import { ENGAGEMENT } from '@/data/institution'
import { useSiteContent } from '@/hooks/useSiteContent'

/**
 * « Notre engagement » : composition éditoriale. Titre à gauche, texte à droite,
 * puis trois piliers séparés par des filets (pas de cartes : la section respire).
 */
export function EngagementSection() {
  const engagement = useSiteContent().texts.engagement
  return (
    <section aria-labelledby="engagement-title" className="section-y bg-white">
      <Container>
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
          <Reveal className="lg:col-span-6">
            <SectionHeading id="engagement-title" eyebrow={ENGAGEMENT.eyebrow} title={engagement.title} />
          </Reveal>
          <Reveal className="flex flex-col gap-5 lg:col-span-6 lg:pt-10" delay={0.1}>
            {engagement.paragraphs.map((paragraph, index) => (
              <p key={index} className={index === 0 ? 'text-lead text-text' : 'text-body text-muted'}>
                {paragraph}
              </p>
            ))}
          </Reveal>
        </div>

        <RevealGroup as="ul" className="mt-12 grid grid-cols-1 border-t border-line md:mt-16 md:grid-cols-3">
          {ENGAGEMENT.pillars.map((pillar, index) => (
            <RevealItem
              as="li"
              key={pillar.title}
              className="flex gap-4 border-b border-line py-8 md:flex-col md:border-b-0 md:py-10 md:pr-8 md:not-first:border-l md:not-first:pl-8"
            >
              <span className="grid size-12 shrink-0 place-items-center rounded-lg bg-blue-100 text-blue-800">
                <DynamicIcon name={pillar.icon} className="size-6" />
              </span>
              <div className="flex flex-col gap-2">
                <p className="text-overline font-semibold text-orange-700 tabular">0{index + 1}</p>
                <h3 className="text-h3 font-semibold text-blue-800">{pillar.title}</h3>
                <p className="text-body text-muted">{pillar.text}</p>
              </div>
            </RevealItem>
          ))}
        </RevealGroup>
      </Container>
    </section>
  )
}

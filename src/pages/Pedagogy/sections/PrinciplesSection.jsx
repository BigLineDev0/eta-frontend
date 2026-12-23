import { Reveal, RevealGroup, RevealItem } from '@/animations/Reveal'
import { DynamicIcon } from '@/components/common/icons'
import { Container } from '@/components/ui/Container'
import { SectionHeading } from '@/components/ui/SectionHeading'
import { PEDAGOGY_PRINCIPLES } from '@/data/pedagogy'

/** Les principes de la méthode : lignes éditoriales, titre à gauche, explication et repères à droite. */
export function PrinciplesSection() {
  return (
    <section aria-labelledby="principles-title" className="section-y bg-white">
      <Container>
        <Reveal>
          <SectionHeading
            id="principles-title"
            eyebrow="Notre méthode"
            title="Quatre principes, dans chaque formation."
            description="Du premier cours au projet final, la même exigence : comprendre, pratiquer, être suivi."
          />
        </Reveal>

        <RevealGroup as="ul" stagger={0.1} className="mt-12 border-b border-line">
          {PEDAGOGY_PRINCIPLES.map((principle, index) => (
            <RevealItem
              as="li"
              key={principle.id}
              className="group grid grid-cols-1 gap-5 border-t border-line py-8 md:grid-cols-12 md:gap-8 md:py-10"
            >
              <div className="flex items-center gap-5 md:col-span-5">
                <span className="grid size-14 shrink-0 place-items-center rounded-lg bg-blue-100 text-blue-800 transition-colors duration-500 ease-out-soft group-hover:bg-blue-800 group-hover:text-white">
                  <DynamicIcon name={principle.icon} className="size-6" />
                </span>
                <div className="flex flex-col gap-1">
                  <span className="text-caption font-semibold text-orange-700 tabular">0{index + 1}</span>
                  <h3 className="text-h3 font-semibold text-blue-800">{principle.title}</h3>
                </div>
              </div>
              <div className="flex flex-col gap-4 md:col-span-7">
                <p className="max-w-[62ch] text-body text-muted">{principle.text}</p>
                <ul className="flex flex-wrap gap-2" aria-label={`Repères : ${principle.title}`}>
                  {principle.tags.map((tag) => (
                    <li key={tag} className="rounded-md border border-line bg-surface px-3 py-1 text-caption font-medium text-text">
                      {tag}
                    </li>
                  ))}
                </ul>
              </div>
            </RevealItem>
          ))}
        </RevealGroup>
      </Container>
    </section>
  )
}

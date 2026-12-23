import { m, useReducedMotion, useScroll, useSpring } from 'framer-motion'
import { useRef } from 'react'
import { Reveal, RevealGroup, RevealItem } from '@/animations/Reveal'
import { Container } from '@/components/ui/Container'
import { SectionHeading } from '@/components/ui/SectionHeading'
import { HISTORY } from '@/data/institution'
import { useSiteContent } from '@/hooks/useSiteContent'
import { textOf } from '@/services/siteContentService'
import { cn } from '@/utils/cn'

/**
 * Notre histoire : récit à gauche (collant), frise chronologique à droite.
 * Le trait de la frise se remplit au fil du défilement (statique si l'utilisateur
 * a demandé de réduire les animations).
 */
export function HistorySection() {
  const timelineRef = useRef(null)
  const reduceMotion = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: timelineRef, offset: ['start 75%', 'end 55%'] })
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 30, mass: 0.4 })
  const { texts } = useSiteContent()
  const history = texts.history
  // Le cap de l'académie reprend sa vision, modifiable dans « Contenus du site ».
  const milestones = HISTORY.milestones.map((milestone) =>
    milestone.period === 'Notre cap' ? { ...milestone, text: textOf(texts.vision) } : milestone,
  )

  return (
    <section aria-labelledby="history-title" className="section-y bg-white">
      <Container className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16">
        <Reveal className="lg:col-span-5">
          <div className="flex flex-col gap-6 lg:sticky lg:top-32">
            <SectionHeading id="history-title" eyebrow={HISTORY.eyebrow} title={history.title} />
            {history.paragraphs.map((paragraph, index) => (
              <p key={index} className={index === 0 ? 'text-lead text-text' : 'text-body text-muted'}>
                {paragraph}
              </p>
            ))}
          </div>
        </Reveal>

        <div ref={timelineRef} className="relative lg:col-span-7">
          {/* Trait de la frise : fond gris, remplissage bleu piloté par le défilement. */}
          <span aria-hidden="true" className="absolute top-4 bottom-4 left-[19px] w-0.5 rounded-full bg-line" />
          <m.span
            aria-hidden="true"
            className="absolute top-4 bottom-4 left-[19px] w-0.5 origin-top rounded-full bg-blue-800"
            style={{ scaleY: reduceMotion ? 1 : progress }}
          />

          <RevealGroup as="ol" stagger={0.12} className="relative flex flex-col gap-6">
            {milestones.map((milestone) => (
              <RevealItem as="li" key={milestone.title} className="relative pl-14">
                <span
                  aria-hidden="true"
                  className={cn(
                    'absolute top-5 left-0 grid size-10 place-items-center rounded-full border-2 bg-white',
                    milestone.current ? 'border-blue-800' : 'border-line-strong',
                  )}
                >
                  <span className={cn('size-2.5 rounded-full', milestone.current ? 'bg-orange-500' : 'bg-blue-800')} />
                </span>
                <article
                  className={cn(
                    'flex flex-col gap-2 rounded-xl border p-6 transition-[box-shadow,translate] duration-500 ease-out-soft hover:-translate-y-0.5 hover:shadow-md md:p-7',
                    milestone.current ? 'border-blue-200 bg-surface' : 'border-line bg-white',
                  )}
                >
                  <p className="text-overline font-semibold tracking-[0.12em] text-orange-700 uppercase">{milestone.period}</p>
                  <h3 className="text-h3 font-semibold text-blue-800">{milestone.title}</h3>
                  <p className="text-body text-muted">{milestone.text}</p>
                </article>
              </RevealItem>
            ))}
          </RevealGroup>
        </div>
      </Container>
    </section>
  )
}

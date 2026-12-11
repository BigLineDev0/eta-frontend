import { m } from 'framer-motion'
import { ArrowRight } from 'lucide-react'
import { EASE_OUT } from '@/animations/variants'
import { Button } from '@/components/ui/Button'
import { Eyebrow } from '@/components/ui/Eyebrow'

const item = {
  hidden: { opacity: 0, y: 18 },
  visible: (order) => ({ opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE_OUT, delay: 0.12 + order * 0.08 } }),
  exit: { opacity: 0, y: -8, transition: { duration: 0.25, ease: 'easeIn' } },
}

/**
 * Texte d'une slide. Toutes les slides sont empilées dans la même cellule de grille :
 * la hauteur reste stable d'une slide à l'autre (pas de saut de mise en page).
 */
export function HeroSlideContent({ slide, active, position, total }) {
  const state = active ? 'visible' : 'exit'
  return (
    <div
      role="group"
      aria-roledescription="diapositive"
      aria-label={`${position} sur ${total}`}
      aria-hidden={!active}
      inert={!active}
      className="col-start-1 row-start-1 flex flex-col gap-6"
    >
      <m.div custom={0} variants={item} initial="hidden" animate={state}>
        <Eyebrow>{slide.eyebrow}</Eyebrow>
      </m.div>
      <m.h2
        custom={1}
        variants={item}
        initial="hidden"
        animate={state}
        className="max-w-[18ch] font-display text-display font-extrabold text-blue-800"
      >
        {slide.title}
      </m.h2>
      <m.p custom={2} variants={item} initial="hidden" animate={state} className="max-w-[48ch] text-lead text-muted">
        {slide.text}
      </m.p>
      <m.div custom={3} variants={item} initial="hidden" animate={state} className="flex flex-col gap-3 pt-2 xs:flex-row xs:flex-wrap">
        {slide.actions.map((action, index) => (
          <Button key={action.label} to={action.to} variant={action.variant} size="lg" icon={index === 0 ? ArrowRight : undefined}>
            {action.label}
          </Button>
        ))}
      </m.div>
    </div>
  )
}

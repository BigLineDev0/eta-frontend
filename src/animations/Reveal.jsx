import { m } from 'framer-motion'
import { fadeUp, staggerContainer } from './variants'

// 'some' : déclenche dès qu'une partie du bloc est visible. Un seuil en pourcentage
// ne serait jamais atteint par un bloc plus haut que l'écran (ex. un long formulaire).
const VIEWPORT = { once: true, amount: 'some', margin: '0px 0px -48px 0px' }

/**
 * Apparition progressive d'un bloc à son entrée dans la fenêtre.
 * `as` permet de choisir l'élément HTML rendu (div, section, li, ul…).
 */
export function Reveal({ as = 'div', variants = fadeUp, delay = 0, className, children, ...rest }) {
  const Component = m[as] ?? m.div
  return (
    <Component
      className={className}
      variants={variants}
      initial="hidden"
      whileInView="visible"
      viewport={VIEWPORT}
      transition={delay ? { delay } : undefined}
      {...rest}
    >
      {children}
    </Component>
  )
}

/** Conteneur qui échelonne l'apparition de ses enfants <RevealItem>. */
export function RevealGroup({ as = 'div', stagger = 0.08, className, children, ...rest }) {
  const Component = m[as] ?? m.div
  return (
    <Component
      className={className}
      variants={staggerContainer(stagger)}
      initial="hidden"
      whileInView="visible"
      viewport={VIEWPORT}
      {...rest}
    >
      {children}
    </Component>
  )
}

export function RevealItem({ as = 'div', variants = fadeUp, className, children, ...rest }) {
  const Component = m[as] ?? m.div
  return (
    <Component className={className} variants={variants} {...rest}>
      {children}
    </Component>
  )
}

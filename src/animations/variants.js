/**
 * Variantes Framer Motion partagées.
 * Courtes (≤ 0,7 s), déplacements faibles (≤ 24 px), courbe douce.
 * MotionConfig reducedMotion="user" neutralise les transformations si l'utilisateur
 * a activé « réduire les animations ».
 */
export const EASE_OUT = [0.22, 1, 0.36, 1]

export const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE_OUT } },
}

export const fadeIn = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.6, ease: EASE_OUT } },
}

export const staggerContainer = (stagger = 0.08, delayChildren = 0) => ({
  hidden: {},
  visible: { transition: { staggerChildren: stagger, delayChildren } },
})

/** Survol des cartes : légère élévation. */
export const cardHover = {
  rest: { y: 0 },
  hover: { y: -4, transition: { duration: 0.3, ease: EASE_OUT } },
}

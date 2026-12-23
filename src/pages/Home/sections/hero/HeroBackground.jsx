import { AnimatePresence, m } from 'framer-motion'

/**
 * Photo plein cadre de la diapositive active, en fondu, sous un voile bleu ETA (#003088) dense à gauche
 * pour la lisibilité du texte, et un dégradé bas pour la barre de navigation.
 */
export function HeroBackground({ slide, priority }) {
  return (
    <div aria-hidden="true" className="absolute inset-0 bg-blue-800">
      <AnimatePresence initial={false}>
        <m.img
          key={slide.id}
          src={slide.image.src}
          alt=""
          fetchPriority={priority ? 'high' : undefined}
          decoding="async"
          className="absolute inset-0 size-full object-cover"
          style={{ objectPosition: slide.image.position ?? 'center' }}
          initial={{ opacity: 0, scale: 1.04 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        />
      </AnimatePresence>
      <div className="absolute inset-0 bg-blue-800/80 lg:bg-transparent lg:bg-linear-to-r lg:from-blue-800 lg:via-blue-800/75 lg:to-blue-800/10" />
      <div className="absolute inset-x-0 bottom-0 h-48 bg-linear-to-t from-blue-900/80 to-transparent" />
    </div>
  )
}

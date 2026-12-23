import { AnimatePresence, m } from 'framer-motion'

/** Carte sombre posée en bas à droite de la photo (grand écran) : surtitre et phrase soulignée d'orange. */
export function HeroFloatingCard({ slide }) {
  return (
    <AnimatePresence mode="wait" initial={false}>
      {slide.card && (
        <m.div
          key={slide.id}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="w-[300px] rounded-xl bg-blue-900/90 p-6 shadow-lg backdrop-blur-sm"
        >
          {slide.card.eyebrow && (
            <p className="text-overline font-semibold tracking-[0.14em] text-white/70 uppercase">{slide.card.eyebrow}</p>
          )}
          <p className="mt-2 text-h3 font-bold text-white">{slide.card.title}</p>
          <span aria-hidden="true" className="mt-4 block h-0.5 w-12 bg-orange-500" />
        </m.div>
      )}
    </AnimatePresence>
  )
}

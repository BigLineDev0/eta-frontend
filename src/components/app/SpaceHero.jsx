import { m } from 'framer-motion'
import { EASE_OUT } from '@/animations/variants'
import { cn } from '@/utils/cn'

/**
 * Bandeau d'accueil d'un espace : bleu nuit, photo de l'académie très atténuée,
 * salutation à gauche, carte en verre dépoli à droite (prochaine échéance clé).
 */
export function SpaceHero({ eyebrow, title, description, children, aside, image, className }) {
  return (
    <section className={cn('on-dark relative isolate overflow-hidden rounded-xl bg-blue-900 text-white', className)}>
      {image && <img src={image} alt="" aria-hidden="true" className="absolute inset-0 -z-10 size-full object-cover opacity-20" />}
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-r from-blue-900 via-blue-900/92 to-blue-900/70" />
      <div className="grid gap-8 p-6 md:p-8 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-center lg:gap-10 lg:p-10">
        <m.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: EASE_OUT }}
          className="flex min-w-0 flex-col gap-3"
        >
          {eyebrow && <p className="text-small font-medium text-blue-200">{eyebrow}</p>}
          <h1 className="font-display text-h1 font-extrabold text-white">{title}</h1>
          {description && <p className="max-w-[60ch] text-body text-blue-100">{description}</p>}
          {children && <div className="mt-3">{children}</div>}
        </m.div>
        {aside && (
          <m.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: EASE_OUT, delay: 0.1 }}
            className="glass-dark flex flex-col gap-4 rounded-xl p-5 md:p-6"
          >
            {aside}
          </m.div>
        )}
      </div>
    </section>
  )
}

import { Container } from '@/components/ui/Container'
import { Eyebrow } from '@/components/ui/Eyebrow'

/** Gabarit de page courte centrée : erreurs, contenus à venir. */
export function MessagePage({ eyebrow, title, description, icon: Icon, children }) {
  return (
    <section className="relative -mt-20 overflow-hidden bg-surface pt-20">
      <Container className="relative flex min-h-[60vh] flex-col items-center justify-center gap-5 py-20 text-center">
        {Icon && (
          <span className="grid size-14 place-items-center rounded-xl bg-white text-blue-800 shadow-md">
            <Icon className="size-7" aria-hidden="true" />
          </span>
        )}
        {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
        <h1 className="max-w-[22ch] font-display text-h1 font-extrabold text-blue-800">{title}</h1>
        {description && <p className="max-w-[56ch] text-lead text-muted">{description}</p>}
        {children && <div className="mt-3 flex flex-col gap-3 sm:flex-row">{children}</div>}
      </Container>
    </section>
  )
}

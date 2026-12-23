import { m } from 'framer-motion'
import { ArrowDown, ArrowRight, Lock } from 'lucide-react'
import { Link } from 'react-router-dom'
import { EASE_OUT } from '@/animations/variants'
import { Button } from '@/components/ui/Button'
import { ROUTES } from '@/config/routes'
import { formatIsoDate } from '@/utils/format'

const item = {
  hidden: { opacity: 0, y: 18 },
  visible: (order) => ({ opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE_OUT, delay: 0.12 + order * 0.08 } }),
  exit: { opacity: 0, y: -8, transition: { duration: 0.25, ease: 'easeIn' } },
}

/** Ligne d'état d'une diapositive « Candidatures », lue sur les sessions ouvertes (rien d'inventé). */
function applicationsLine(applications) {
  if (!applications) return null
  if (!applications.open) return 'Aucune session n’est ouverte à la préinscription pour le moment.'
  const count = `${applications.sessionsCount} session${applications.sessionsCount > 1 ? 's' : ''} ouverte${applications.sessionsCount > 1 ? 's' : ''}`
  const start = formatIsoDate(applications.nextStartDate)
  return start ? `Préinscriptions ouvertes : ${count}, prochaine rentrée le ${start}.` : `Préinscriptions ouvertes : ${count}.`
}

/** Lien secondaire souligné : ancre de l'accueil (flèche vers le bas) ou page du site. */
function SecondaryLink({ action }) {
  const anchor = action.to.startsWith('#')
  const className =
    'group inline-flex h-13 items-center gap-2 text-[0.9375rem] font-semibold text-white underline decoration-white/40 underline-offset-8 transition-colors hover:decoration-orange-500'
  const Icon = anchor ? ArrowDown : ArrowRight
  const content = (
    <>
      {action.label}
      <Icon className="size-4 transition-transform duration-200 group-hover:translate-y-0.5" aria-hidden="true" />
    </>
  )
  return anchor ? (
    <a href={action.to} className={className}>
      {content}
    </a>
  ) : (
    <Link to={action.to} className={className}>
      {content}
    </Link>
  )
}

/**
 * Texte d'une diapositive, sur la photo. Toutes les diapositives sont empilées dans la même cellule :
 * la hauteur reste stable d'une diapositive à l'autre.
 */
export function HeroSlideContent({ slide, applications, active, position, total }) {
  const state = active ? 'visible' : 'exit'
  const isApplications = slide.kind === 'applications'
  const status = isApplications ? applicationsLine(applications) : null

  let primary = slide.primary && (
    <Button to={slide.primary.to} variant="accent" size="lg" icon={ArrowRight}>
      {slide.primary.label}
    </Button>
  )
  if (isApplications && applications) {
    primary = applications.open ? (
      <Button to={ROUTES.preRegistration} variant="accent" size="lg" icon={ArrowRight}>
        Se préinscrire
      </Button>
    ) : (
      <span
        aria-disabled="true"
        className="inline-flex h-13 items-center gap-2 rounded-md border border-white/30 bg-white/10 px-6 text-[0.9375rem] font-semibold text-white/80"
      >
        <Lock className="size-4" aria-hidden="true" />
        Candidatures fermées
      </span>
    )
  }

  return (
    <div
      role="group"
      aria-roledescription="diapositive"
      aria-label={`${position} sur ${total}`}
      aria-hidden={!active}
      inert={!active}
      className="col-start-1 row-start-1 flex flex-col gap-6"
    >
      {slide.eyebrow && (
        <m.p
          custom={0}
          variants={item}
          initial="hidden"
          animate={state}
          className="flex items-center gap-3 text-overline font-semibold tracking-[0.16em] text-white uppercase"
        >
          <span aria-hidden="true" className="h-0.5 w-10 bg-orange-500" />
          {slide.eyebrow}
        </m.p>
      )}
      <m.h2
        custom={1}
        variants={item}
        initial="hidden"
        animate={state}
        className="max-w-[20ch] font-display text-display font-extrabold text-white"
      >
        {slide.title}
      </m.h2>
      {(slide.text || status) && (
        <m.div custom={2} variants={item} initial="hidden" animate={state} className="flex max-w-[52ch] flex-col gap-2">
          {slide.text && <p className="text-lead text-white/85">{slide.text}</p>}
          {status && <p className="text-body font-semibold text-orange-400">{status}</p>}
        </m.div>
      )}
      <m.div
        custom={3}
        variants={item}
        initial="hidden"
        animate={state}
        className="flex min-h-13 flex-col gap-x-8 gap-y-3 pt-2 xs:flex-row xs:flex-wrap xs:items-center"
      >
        {primary}
        {slide.secondary && <SecondaryLink action={slide.secondary} />}
      </m.div>
    </div>
  )
}

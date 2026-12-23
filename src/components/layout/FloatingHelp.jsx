import { AnimatePresence, m } from 'framer-motion'
import { ArrowUp, BookOpen, ChevronRight, CircleHelp, ClipboardList, Mail, MessageCircle, Phone, X } from 'lucide-react'
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useSmoothScroll } from '@/animations/smoothScrollContext'
import { EASE_OUT } from '@/animations/variants'
import { ROUTES } from '@/config/routes'
import { useDismiss } from '@/hooks/useDismiss'
import { useScrolled } from '@/hooks/useScrolled'
import { useSiteContent } from '@/hooks/useSiteContent'
import { cn } from '@/utils/cn'

const telHref = (value) => `tel:${value.replace(/\s/g, '')}`

/** Raccourcis réels du site, en attendant l'assistant (décision du 22/12/2026). */
const SHORTCUTS = [
  { to: ROUTES.courses, icon: BookOpen, label: 'Trouver une formation', detail: 'Le catalogue, par filière et par format' },
  { to: ROUTES.preRegistration, icon: ClipboardList, label: 'Me préinscrire', detail: 'Le formulaire en ligne' },
  { to: ROUTES.faq, icon: CircleHelp, label: 'Questions fréquentes', detail: 'Inscription, paiement, attestation' },
]

const ROUND =
  'grid size-12 place-items-center rounded-full shadow-lg transition-[background-color,border-color,transform,opacity] duration-200 ' +
  'ease-out-soft hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500'

/**
 * Boutons flottants du site public : remonter en haut (après défilement) et aide à l'orientation.
 * L'assistant qui répondra aux questions n'est pas encore branché : le panneau le dit et propose
 * les pages et les coordonnées réelles de l'académie, sans simuler de conversation.
 */
export function FloatingHelp() {
  const scrolled = useScrolled(600)
  const lenis = useSmoothScroll()
  const { pathname } = useLocation()
  const [openedOn, setOpenedOn] = useState(null)
  const open = openedOn === pathname
  const rootRef = useRef(null)
  const toggleRef = useRef(null)
  const panelId = useId()

  const close = useCallback(() => setOpenedOn(null), [])
  useDismiss(rootRef, open, close)

  // Le focus entre dans le panneau à l'ouverture et revient au bouton à la fermeture.
  const wasOpen = useRef(false)
  useEffect(() => {
    if (open) rootRef.current?.querySelector(`[id="${panelId}"] a, [id="${panelId}"] button`)?.focus()
    else if (wasOpen.current) toggleRef.current?.focus()
    wasOpen.current = open
  }, [open, panelId])

  const toTop = () => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (lenis) lenis.scrollTo(0, { immediate: reduce })
    else window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' })
    document.getElementById('contenu')?.focus({ preventScroll: true })
  }

  return (
    <div ref={rootRef} className="pointer-events-none fixed right-4 bottom-4 z-40 flex flex-col items-end gap-3 sm:right-6 sm:bottom-6">
      <AnimatePresence>{open && <HelpPanel id={panelId} onClose={close} />}</AnimatePresence>

      <button
        type="button"
        onClick={toTop}
        aria-label="Remonter en haut de la page"
        tabIndex={scrolled ? undefined : -1}
        aria-hidden={scrolled ? undefined : true}
        className={cn(
          ROUND,
          'border border-line-strong bg-white text-blue-800 hover:border-blue-800',
          scrolled && !open ? 'pointer-events-auto opacity-100' : 'translate-y-2 opacity-0',
        )}
      >
        <ArrowUp className="size-5" aria-hidden="true" />
      </button>

      <button
        ref={toggleRef}
        type="button"
        onClick={() => setOpenedOn(open ? null : pathname)}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={open ? 'Fermer l’aide' : 'Besoin d’aide ? Ouvrir l’orientation'}
        className={cn(ROUND, 'pointer-events-auto bg-blue-800 text-white hover:bg-blue-900')}
      >
        {open ? <X className="size-5" aria-hidden="true" /> : <MessageCircle className="size-5" aria-hidden="true" />}
      </button>
    </div>
  )
}

function HelpPanel({ id, onClose }) {
  const { contact } = useSiteContent()
  const titleId = `${id}-title`
  const phones = [contact.phone, contact.secondaryPhone].filter(Boolean)

  return (
    <m.section
      id={id}
      role="dialog"
      aria-labelledby={titleId}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 8 }}
      transition={{ duration: 0.2, ease: EASE_OUT }}
      className="pointer-events-auto w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-xl border border-line bg-white shadow-lg"
    >
      <header className="on-dark flex items-start justify-between gap-3 bg-blue-800 px-5 py-4 text-white">
        <div>
          <h2 id={titleId} className="font-display text-h4 font-bold text-white">
            Besoin d’aide pour choisir ?
          </h2>
          <p className="mt-1 text-caption text-blue-200">L’assistant de réponse arrive bientôt. En attendant :</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer"
          className="-mr-2 grid size-9 shrink-0 place-items-center rounded-md text-white/80 transition-colors hover:bg-white/10 hover:text-white"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      </header>

      <ul className="flex flex-col p-2">
        {SHORTCUTS.map(({ to, icon: Icon, label, detail }) => (
          <li key={to}>
            <Link
              to={to}
              onClick={onClose}
              className="group flex items-center gap-3 rounded-md px-3 py-2.5 transition-colors hover:bg-surface"
            >
              <span className="grid size-9 shrink-0 place-items-center rounded-md bg-blue-100 text-blue-800">
                <Icon className="size-4" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-small font-semibold text-ink">{label}</span>
                <span className="block text-caption text-muted">{detail}</span>
              </span>
              <ChevronRight className="size-4 text-muted transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>

      {(phones.length > 0 || contact.email) && (
        <div className="border-t border-line px-5 py-4">
          <p className="text-overline font-semibold text-muted uppercase">Parler à l’équipe</p>
          <div className="mt-2 flex flex-col gap-1.5">
            {phones.map((phone) => (
              <a
                key={phone}
                href={telHref(phone)}
                className="inline-flex items-center gap-2 text-small font-semibold text-blue-600 hover:text-blue-800"
              >
                <Phone className="size-4" aria-hidden="true" />
                {phone}
              </a>
            ))}
            {contact.email && (
              <a
                href={`mailto:${contact.email}`}
                className="inline-flex items-center gap-2 text-small font-semibold text-blue-600 hover:text-blue-800"
              >
                <Mail className="size-4" aria-hidden="true" />
                <span className="truncate">{contact.email}</span>
              </a>
            )}
            {contact.openingHours && <p className="text-caption text-muted">Horaires : {contact.openingHours}</p>}
          </div>
        </div>
      )}
    </m.section>
  )
}

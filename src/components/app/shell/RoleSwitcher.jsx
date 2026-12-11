import { AnimatePresence, m } from 'framer-motion'
import { Check, ChevronDown, Repeat2 } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { EASE_OUT } from '@/animations/variants'
import { useDemo } from '@/demo/demoContext'
import { DEMO_PROFILES } from '@/demo/profiles'
import { cn } from '@/utils/cn'
import { Avatar } from '../Avatar'

/** « Voir en tant que » : change de profil de démonstration sans quitter le prototype. */
export function RoleSwitcher({ className }) {
  const { profile, setProfileId, notify } = useDemo()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const rootRef = useRef(null)
  const menuId = useId()

  useEffect(() => {
    if (!open) return undefined
    const onPointer = (event) => !rootRef.current?.contains(event.target) && setOpen(false)
    const onKey = (event) => event.key === 'Escape' && setOpen(false)
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const choose = (next) => {
    setOpen(false)
    if (next.id === profile.id) return
    setProfileId(next.id)
    navigate(next.home)
    notify(`Vous voyez maintenant l’espace de ${next.name} (${next.title.toLowerCase()}).`)
  }

  return (
    <div ref={rootRef} className={cn('relative', className)}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((value) => !value)}
        className="inline-flex h-10 items-center gap-2 rounded-md border border-line bg-white px-3 text-small font-medium text-text transition-colors hover:border-line-strong hover:text-blue-800"
      >
        <Repeat2 className="size-4 text-orange-500" aria-hidden="true" />
        <span className="hidden sm:inline">Voir en tant que</span>
        <span className="font-semibold text-blue-800">{profile.short}</span>
        <ChevronDown className={cn('size-4 text-muted transition-transform', open && 'rotate-180')} aria-hidden="true" />
      </button>
      <AnimatePresence>
        {open && (
          <m.div
            id={menuId}
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.2, ease: EASE_OUT }}
            className="absolute right-0 z-50 mt-2 w-[min(340px,calc(100vw-2rem))] rounded-xl border border-line bg-white p-2 shadow-lg"
          >
            <p className="px-3 pt-2 pb-2 text-caption text-muted">Profils de démonstration (personnes fictives)</p>
            <ul className="flex flex-col">
              {DEMO_PROFILES.map((item) => {
                const current = item.id === profile.id
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      aria-current={current ? 'true' : undefined}
                      onClick={() => choose(item)}
                      className={cn(
                        'flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors',
                        current ? 'bg-blue-100' : 'hover:bg-surface',
                      )}
                    >
                      <Avatar name={item.name} size="sm" />
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="text-small font-semibold text-text">{item.title}</span>
                        <span className="truncate text-caption text-muted">{item.name}</span>
                      </span>
                      {current && <Check className="size-4 shrink-0 text-blue-800" strokeWidth={3} aria-hidden="true" />}
                    </button>
                  </li>
                )
              })}
            </ul>
          </m.div>
        )}
      </AnimatePresence>
    </div>
  )
}

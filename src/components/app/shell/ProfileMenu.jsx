import { ChevronDown, LogOut, User } from 'lucide-react'
import { useCallback, useId, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useDismiss } from '@/hooks/useDismiss'
import { cn } from '@/utils/cn'
import { Avatar } from '../Avatar'

const ITEM =
  'flex h-10 w-full items-center gap-3 rounded-md px-3 text-left text-small text-text transition-colors hover:bg-surface hover:text-blue-800'

/** Utilisateur connecté, à droite de la barre supérieure : « Mon profil » et déconnexion. */
export function ProfileMenu({ profile, profileTo, onSignOut, signOutLabel = 'Se déconnecter' }) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef(null)
  const buttonRef = useRef(null)
  const menuId = useId()
  const close = useCallback(() => setOpen(false), [])
  useDismiss(rootRef, open, close)

  // Flèches haut et bas entre les entrées, comme dans un menu du système.
  const onMenuKey = (event) => {
    if (!['ArrowDown', 'ArrowUp'].includes(event.key)) return
    event.preventDefault()
    const items = [...rootRef.current.querySelectorAll('[role=menuitem]')]
    const step = event.key === 'ArrowDown' ? 1 : -1
    items[(items.indexOf(document.activeElement) + step + items.length) % items.length]?.focus()
  }

  return (
    <div ref={rootRef} className="relative" onKeyDown={open ? onMenuKey : undefined}>
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={`Compte de ${profile.name}`}
        onClick={() => setOpen((value) => !value)}
        className={cn('flex h-12 items-center gap-3 rounded-lg py-1 pr-2 pl-1 transition-colors hover:bg-surface', open && 'bg-surface')}
      >
        <Avatar name={profile.name} photo={profile.photo} size="md" />
        <span className="hidden max-w-44 flex-col items-start text-left md:flex">
          <span className="max-w-44 truncate text-small font-semibold text-text">{profile.name}</span>
          <span className="max-w-44 truncate text-caption leading-tight text-muted">{profile.title}</span>
        </span>
        <ChevronDown className={cn('size-4 text-muted transition-transform', open && 'rotate-180')} aria-hidden="true" />
      </button>
      {open && (
        <div
          id={menuId}
          role="menu"
          aria-label="Compte"
          className="absolute right-0 z-50 mt-2 w-60 rounded-lg border border-line bg-white p-1.5 shadow-lg"
        >
          <div className="mb-1 border-b border-line px-3 pt-1.5 pb-3">
            <p className="truncate text-small font-semibold text-text">{profile.name}</p>
            <p className="text-caption text-muted">{profile.title}</p>
          </div>
          <Link role="menuitem" to={profileTo} onClick={close} className={ITEM}>
            <User className="size-4 text-muted" aria-hidden="true" />
            Mon profil
          </Link>
          <button
            role="menuitem"
            type="button"
            onClick={onSignOut}
            className={cn(ITEM, 'border-t border-line text-danger hover:text-danger')}
          >
            <LogOut className="size-4" aria-hidden="true" />
            {signOutLabel}
          </button>
        </div>
      )}
    </div>
  )
}

import { Search } from 'lucide-react'
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useDismiss } from '@/hooks/useDismiss'
import { searchSpace } from '@/services/searchService'
import { cn } from '@/utils/cn'

const PLACEHOLDERS = {
  team: 'Rechercher un apprenant, une demande, une formation…',
  trainer: 'Rechercher une session, un devoir…',
  learner: 'Rechercher une rubrique…',
}

/** Comparaison sans accents ni majuscules. */
const plain = (text) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()

/**
 * Recherche de la barre supérieure : rubriques de l'espace (immédiat) puis données de l'API à partir de
 * deux caractères. Raccourci « / » ou Ctrl+K ; flèches et Entrée pour choisir. `live` : session réelle.
 */
export function GlobalSearch({ space, items, permissions, live = true }) {
  const navigate = useNavigate()
  const [text, setText] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const [remote, setRemote] = useState({ text: '', groups: [], failed: false })
  const rootRef = useRef(null)
  const inputRef = useRef(null)
  const listId = useId()
  const needle = useDebouncedValue(text.trim(), 250)
  const remoteEnabled = live && space !== 'learner' && needle.length >= 2
  const close = useCallback(() => setOpen(false), [])
  useDismiss(rootRef, open, close)

  useEffect(() => {
    if (!remoteEnabled) return undefined
    let current = true
    searchSpace({ space, permissions, text: needle })
      .then((groups) => current && setRemote({ text: needle, groups, failed: false }))
      .catch(() => current && setRemote({ text: needle, groups: [], failed: true }))
    return () => {
      current = false
    }
  }, [space, permissions, needle, remoteEnabled])

  useEffect(() => {
    const onKey = (event) => {
      const typing = event.target.closest?.('input, textarea, select, [contenteditable], dialog')
      const shortcut = (event.key === 'k' && (event.ctrlKey || event.metaKey)) || (event.key === '/' && !typing)
      if (!shortcut || document.querySelector('dialog[open]')) return
      event.preventDefault()
      inputRef.current?.focus()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  const typed = plain(text.trim())
  const groups = useMemo(() => {
    const pages = items
      .filter((item) => plain(item.label).includes(typed))
      .map((item) => ({ id: item.to, label: item.label, to: item.to, icon: item.icon }))
    return [
      ...(pages.length ? [{ title: 'Rubriques', items: pages.slice(0, typed ? 5 : 8) }] : []),
      ...(typed && remoteEnabled && remote.text === needle ? remote.groups : []),
    ]
  }, [items, typed, remoteEnabled, remote, needle])
  const flat = groups.flatMap((group) => group.items)
  const pending = live && space !== 'learner' && text.trim().length >= 2 && (needle !== text.trim() || remote.text !== needle)
  const selected = flat[Math.min(active, flat.length - 1)]

  const choose = (item) => {
    setOpen(false)
    setText('')
    inputRef.current?.blur()
    navigate(item.to)
  }
  const onKeyDown = (event) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      setOpen(true)
      const step = event.key === 'ArrowDown' ? 1 : -1
      if (flat.length) setActive((value) => (Math.min(value, flat.length - 1) + step + flat.length) % flat.length)
    } else if (event.key === 'Enter' && open && selected && !pending) {
      event.preventDefault()
      choose(selected)
    } else if (event.key === 'Tab') setOpen(false)
  }

  return (
    <div ref={rootRef} className="min-w-0 flex-1 md:relative md:max-w-[520px]">
      <div role="search" className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 size-[18px] -translate-y-1/2 text-subtle" aria-hidden="true" />
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          aria-label="Rechercher dans l’espace"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={open && selected ? `${listId}-${selected.id}` : undefined}
          autoComplete="off"
          spellCheck="false"
          placeholder={PLACEHOLDERS[space]}
          value={text}
          onChange={(event) => {
            setText(event.target.value)
            setActive(0)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          className="h-11 w-full rounded-lg border border-line-strong bg-white pr-3 pl-10 text-small text-text text-ellipsis transition-[border-color,box-shadow] outline-none placeholder:text-subtle hover:border-subtle focus:border-blue-600 focus:ring-3 focus:ring-blue-100 lg:pr-12"
        />
        <kbd
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-2.5 hidden h-5 -translate-y-1/2 place-items-center rounded-sm border border-line bg-white px-1.5 font-sans text-[0.6875rem] text-muted lg:grid"
        >
          /
        </kbd>
      </div>

      {open && (
        <div className="absolute inset-x-3 top-full z-50 mt-1 max-h-[min(460px,70dvh)] overflow-y-auto rounded-lg border border-line bg-white p-1.5 shadow-lg md:inset-x-0 md:mt-2">
          <div id={listId} role="listbox" aria-label="Résultats">
            {groups.map((group) => (
              <div key={group.title} role="group" aria-label={group.title}>
                <p className="px-3 pt-2 pb-1 text-caption text-muted">{group.title}</p>
                {group.items.map((item) => (
                  <button
                    key={item.id}
                    id={`${listId}-${item.id}`}
                    type="button"
                    role="option"
                    tabIndex={-1}
                    aria-selected={item === selected}
                    onMouseMove={() => setActive(flat.indexOf(item))}
                    onClick={() => choose(item)}
                    className={cn(
                      'flex min-h-10 w-full items-center gap-3 rounded-md px-3 py-1.5 text-left text-small text-text',
                      item === selected && 'bg-surface text-blue-800',
                    )}
                  >
                    {item.icon && <item.icon className="size-4 shrink-0 text-muted" aria-hidden="true" />}
                    <span className="min-w-0 flex-1 truncate font-medium">{item.label}</span>
                    {item.detail && <span className="shrink-0 text-caption text-muted">{item.detail}</span>}
                  </button>
                ))}
              </div>
            ))}
          </div>
          <p role="status" className={cn('px-3 text-small text-muted', (pending || !flat.length || remote.failed) && 'py-2.5')}>
            {pending
              ? 'Recherche…'
              : remoteEnabled && remote.failed
                ? 'La recherche n’a pas abouti. Réessayez dans un instant.'
                : !flat.length
                  ? `Aucun résultat pour « ${text.trim()} ».`
                  : ''}
          </p>
        </div>
      )}
    </div>
  )
}

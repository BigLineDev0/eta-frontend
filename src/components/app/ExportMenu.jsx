import { ChevronDown, FileSpreadsheet } from 'lucide-react'
import { useCallback, useId, useRef, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { useDismiss } from '@/hooks/useDismiss'
import { useDownload } from '@/hooks/useDownload'

/**
 * Menu « Exporter » : `items` = [{ id, label, run }] où `run()` télécharge le fichier. Chaque export
 * est journalisé par le serveur ; un échec est annoncé par la confirmation éphémère de l'espace.
 */
export function ExportMenu({ items, label = 'Exporter' }) {
  const { download, pending } = useDownload()
  const [open, setOpen] = useState(false)
  const rootRef = useRef(null)
  const listId = useId()
  const close = useCallback(() => setOpen(false), [])
  useDismiss(rootRef, open, close)
  if (!items.length) return null
  return (
    <div ref={rootRef} className="relative">
      <Button
        variant="secondary"
        icon={ChevronDown}
        loading={pending !== null}
        disabled={pending !== null}
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((value) => !value)}
      >
        {label}
      </Button>
      {open && (
        <ul
          id={listId}
          className="absolute left-0 z-30 mt-2 w-60 rounded-lg border border-line bg-white p-1.5 shadow-lg md:right-0 md:left-auto"
        >
          {items.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => {
                  setOpen(false)
                  download(item.id, item.run)
                }}
                className="flex h-10 w-full items-center gap-3 rounded-md px-3 text-left text-small text-text transition-colors hover:bg-surface hover:text-blue-800"
              >
                <FileSpreadsheet className="size-4 text-muted" aria-hidden="true" />
                {item.label} (CSV)
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

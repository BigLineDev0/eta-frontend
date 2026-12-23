import { X } from 'lucide-react'
import { useEffect, useId, useRef } from 'react'
import { cn } from '@/utils/cn'

/**
 * Fenêtre modale accessible basée sur <dialog> (piège du focus, Échap et arrière-plan inerte natifs).
 * Panneau latéral sur grand écran si `side`, plein écran bas sur mobile.
 */
export function Dialog({ open, onClose, title, description, children, footer, side = false, className }) {
  const ref = useRef(null)
  const openRef = useRef(open)
  const titleId = useId()

  useEffect(() => {
    openRef.current = open
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  // L'événement natif « close » arrive en différé : après une fermeture demandée par la page
  // (`open` déjà faux), il ne doit pas rappeler `onClose`, qui pourrait fermer la fenêtre suivante.
  const handleClose = () => {
    if (openRef.current) onClose()
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={handleClose}
      onClick={(event) => event.target === ref.current && onClose()}
      className={cn(
        'm-0 mt-auto max-h-[92dvh] w-full max-w-none overflow-hidden rounded-t-xl bg-white p-0 text-text shadow-lg backdrop:bg-blue-900/45 open:flex open:flex-col',
        side
          ? 'md:mt-0 md:ml-auto md:h-dvh md:max-h-dvh md:w-[520px] md:rounded-none md:rounded-l-xl'
          : 'md:m-auto md:w-[560px] md:rounded-xl',
        className,
      )}
    >
      {open && (
        <>
          <header className="flex items-start justify-between gap-4 border-b border-line px-5 py-4 md:px-6">
            <div className="flex flex-col gap-1">
              <h2 id={titleId} className="text-h3 font-semibold text-blue-800">
                {title}
              </h2>
              {description && <p className="text-small text-muted">{description}</p>}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer"
              className="grid size-10 shrink-0 place-items-center rounded-md text-muted transition-colors hover:bg-sunken hover:text-blue-800"
            >
              <X className="size-5" aria-hidden="true" />
            </button>
          </header>
          <div className="flex-1 overflow-y-auto px-5 py-5 md:px-6" data-lenis-prevent>
            {children}
          </div>
          {footer && (
            <footer className="flex flex-wrap justify-end gap-3 border-t border-line bg-surface px-5 py-4 md:px-6">{footer}</footer>
          )}
        </>
      )}
    </dialog>
  )
}

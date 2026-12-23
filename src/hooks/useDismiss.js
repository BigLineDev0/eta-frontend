import { useEffect } from 'react'

/** Ferme un menu ouvert au clic à l'extérieur de `ref` ou avec Échap. */
export function useDismiss(ref, open, onDismiss) {
  useEffect(() => {
    if (!open) return undefined
    const onPointer = (event) => !ref.current?.contains(event.target) && onDismiss()
    const onKey = (event) => event.key === 'Escape' && onDismiss()
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [ref, open, onDismiss])
}

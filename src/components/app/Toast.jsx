import { AnimatePresence, m } from 'framer-motion'
import { CircleCheck } from 'lucide-react'
import { useEffect } from 'react'
import { EASE_OUT } from '@/animations/variants'
import { useDemo } from '@/demo/demoContext'

/** Confirmation éphémère d'une action du prototype (annoncée aux lecteurs d'écran). */
export function Toast() {
  const { toast, dismissToast } = useDemo()
  return <ToastView toast={toast} onDismiss={dismissToast} />
}

/** Affichage de la confirmation `{ id, message }`, masquée après quelques secondes. */
export function ToastView({ toast, onDismiss }) {
  useEffect(() => {
    if (!toast) return undefined
    const timer = window.setTimeout(onDismiss, 4200)
    return () => window.clearTimeout(timer)
  }, [toast, onDismiss])

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-4 bottom-4 z-[80] flex justify-center md:inset-x-auto md:right-6 md:bottom-6"
    >
      <AnimatePresence>
        {toast && (
          <m.p
            key={toast.id}
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.3, ease: EASE_OUT }}
            className="pointer-events-auto flex max-w-md items-center gap-3 rounded-lg bg-blue-900 px-4 py-3 text-small font-medium text-white shadow-lg"
          >
            <CircleCheck className="size-5 shrink-0 text-orange-400" aria-hidden="true" />
            {toast.message}
          </m.p>
        )}
      </AnimatePresence>
    </div>
  )
}

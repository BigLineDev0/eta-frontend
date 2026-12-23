import { useNavigation } from 'react-router-dom'
import { cn } from '@/utils/cn'

/** Indicateur circulaire. `label` : texte lu par les lecteurs d'écran (et affiché si `showLabel`). */
export function Spinner({ label = 'Chargement en cours…', showLabel = false, className }) {
  return (
    <span role="status" className={cn('inline-flex items-center gap-3 text-small text-muted', className)}>
      <span className="size-5 animate-spin rounded-full border-2 border-blue-100 border-t-blue-800" aria-hidden="true" />
      <span className={showLabel ? undefined : 'sr-only'}>{label}</span>
    </span>
  )
}

/** Chargement d'une page entière (premier affichage d'un espace, vérification de la session). */
export function PageLoader({ label = 'Chargement de votre espace…' }) {
  return (
    <div className="grid min-h-dvh place-items-center bg-surface" aria-busy="true">
      <Spinner label={label} showLabel />
    </div>
  )
}

/** Barre de progression en haut de l'écran pendant le chargement de la page suivante (code et données). */
export function RouteProgress() {
  const navigation = useNavigation()
  const loading = navigation.state !== 'idle'
  return (
    <div
      aria-hidden="true"
      className={cn(
        'pointer-events-none fixed inset-x-0 top-0 z-[80] h-[3px] origin-left bg-orange-500 transition-transform ease-out-soft',
        loading ? 'scale-x-75 duration-700' : 'scale-x-0 duration-150',
      )}
    />
  )
}

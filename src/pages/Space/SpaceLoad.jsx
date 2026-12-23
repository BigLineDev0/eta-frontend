import { ErrorState } from '@/components/common/StateViews'

/** Squelette de chargement d'un écran d'espace (mêmes proportions que l'écran attendu). */
export function SpaceLoading() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-live="polite">
      <span className="sr-only">Chargement en cours…</span>
      <div className="h-24 w-full max-w-xl animate-pulse rounded-lg bg-sunken" aria-hidden="true" />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3" aria-hidden="true">
        <div className="h-56 animate-pulse rounded-xl bg-sunken lg:col-span-2" />
        <div className="h-56 animate-pulse rounded-xl bg-sunken" />
      </div>
    </div>
  )
}

/** Données d'un écran branché sur l'API : chargement, erreur (avec « Réessayer »), puis `children(data)`. */
export function SpaceLoad({ query, children }) {
  if (query.isLoading) return <SpaceLoading />
  if (query.isError) return <ErrorState error={query.error} onRetry={query.retry} />
  return children(query.data)
}

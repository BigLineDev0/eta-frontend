import { isRouteErrorResponse, Link, useRouteError } from 'react-router-dom'
import { ROUTES } from '@/config/routes'
import { SITE } from '@/config/site'

/**
 * Filet de sécurité du routeur : erreur de rendu ou de chargement d'une page.
 * Volontairement autonome (sans layout ni animation) pour s'afficher même si
 * un composant partagé est en cause.
 */
export function RouteErrorPage() {
  const error = useRouteError()
  const isChunkError = error instanceof Error && /dynamically imported module|Failed to fetch/i.test(error.message)

  if (import.meta.env.DEV) console.error(error)

  const title = isRouteErrorResponse(error) && error.status === 404 ? 'Page introuvable' : 'Une erreur est survenue'
  const description = isChunkError
    ? 'Une nouvelle version du site est peut-être disponible, ou la connexion a été interrompue. Rechargez la page.'
    : 'Nous n’avons pas pu afficher cette page. Réessayez ou revenez à l’accueil.'

  return (
    <main className="grid min-h-screen place-items-center bg-surface px-4 py-16 text-center">
      <div className="flex max-w-[520px] flex-col items-center gap-4">
        <p className="text-overline font-semibold tracking-[0.12em] text-blue-600 uppercase">{SITE.name}</p>
        <h1 className="font-display text-h1 font-extrabold text-blue-800">{title}</h1>
        <p className="text-lead text-muted">{description}</p>
        <div className="mt-2 flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex h-11 items-center justify-center rounded-md bg-blue-800 px-5 font-semibold text-white hover:bg-blue-900"
          >
            Recharger la page
          </button>
          <Link
            to={ROUTES.home}
            reloadDocument
            className="inline-flex h-11 items-center justify-center rounded-md border border-line-strong bg-white px-5 font-semibold text-blue-800 hover:border-blue-800"
          >
            Retour à l’accueil
          </Link>
        </div>
      </div>
    </main>
  )
}

import { ChevronDown, Search } from 'lucide-react'
import { ErrorState } from '@/components/common/StateViews'
import { Pagination } from '@/components/app/Pagination'
import { Panel } from '@/components/app/Panel'
import { Alert } from '@/components/ui/Alert'
import { controlClasses } from '@/components/ui/form/controlClasses'
import { cn } from '@/utils/cn'

/** Briques d'affichage de l'espace équipe branché sur l'API (recherche, listes paginées, erreurs). */

/** Champ de recherche des listes (filtre côté serveur). */
export function SearchBox({ id, label, value, onChange, placeholder, className }) {
  return (
    <div className={cn('relative', className)}>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
      <input
        id={id}
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className={cn(controlClasses(false), 'h-10 pl-9')}
      />
    </div>
  )
}

/** Filtre de liste à choix unique, aligné sur le champ de recherche (libellé lu par les lecteurs d'écran). */
export function FilterSelect({ id, label, value, onChange, options, className }) {
  return (
    <div className={cn('relative', className)}>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={cn(controlClasses(false), 'h-10 appearance-none pr-9')}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
    </div>
  )
}

/** Chargement d'une liste dans son cadre (les filtres restent affichés). */
export function ListLoading({ rows = 4 }) {
  return (
    <Panel>
      <div className="flex flex-col gap-3" aria-busy="true">
        <span className="sr-only">Chargement en cours…</span>
        {Array.from({ length: rows }, (_, index) => (
          <div key={index} className="h-12 animate-pulse rounded-md bg-sunken" aria-hidden="true" />
        ))}
      </div>
    </Panel>
  )
}

/** Liste chargée par l'API : chargement, erreur avec « Réessayer », puis `children(data)`. */
export function ListLoad({ query, rows, children }) {
  if (query.isLoading) return <ListLoading rows={rows} />
  if (query.isError) return <ErrorState error={query.error} onRetry={query.retry} />
  return children(query.data)
}

/** Pied de liste paginée par le serveur : position et navigation entre les pages. */
export function ListPager({ list, noun }) {
  if (!list.items.length) return null
  return (
    <div className="flex flex-col gap-3">
      {list.error && (
        <Alert tone="error" title="Cette page n’a pas pu être chargée">
          {list.error.message}
        </Alert>
      )}
      <Pagination
        page={list.page}
        pageCount={list.pageCount}
        count={list.count}
        pageSize={list.pageSize}
        busy={list.loading}
        noun={noun}
        onPage={(page) => {
          list.goTo(page)
          document.getElementById('contenu-espace')?.scrollIntoView({ block: 'start' })
        }}
      />
    </div>
  )
}

/** Erreur d'une action : message du serveur et erreurs par champ, sans rien laisser croire d'enregistré. */
export function ActionError({ error }) {
  if (!error) return null
  const fields = Object.values(error.fieldErrors ?? {})
  return (
    <Alert tone="error" title="Rien n’a été enregistré">
      {fields.length ? fields.join(' ') : error.message}
    </Alert>
  )
}

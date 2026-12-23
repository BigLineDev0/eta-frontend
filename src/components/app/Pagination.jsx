import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '@/utils/cn'

/** Numéros affichés : premières et dernières pages, voisines de la page courante, « … » entre les deux. */
function pageNumbers(page, pageCount) {
  const wanted = new Set([1, pageCount, page - 1, page, page + 1].filter((n) => n >= 1 && n <= pageCount))
  const sorted = [...wanted].sort((a, b) => a - b)
  const result = []
  sorted.forEach((n, index) => {
    if (index > 0 && n - sorted[index - 1] > 1) result.push(`gap-${n}`)
    result.push(n)
  })
  return result
}

const BUTTON =
  'inline-flex h-9 min-w-9 items-center justify-center gap-1 rounded-md px-2.5 text-small font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40'

/**
 * Pagination d'une liste : « 26–50 sur 132 » et navigation entre les pages.
 * Rien n'est affiché quand tout tient sur une page.
 */
export function Pagination({ page, pageCount, count, pageSize, onPage, busy = false, noun = 'éléments', className }) {
  if (pageCount <= 1) return null
  const first = (page - 1) * pageSize + 1
  const last = Math.min(count, page * pageSize)
  return (
    <nav
      aria-label="Pagination"
      className={cn('flex flex-col items-center justify-between gap-3 border-t border-line pt-4 sm:flex-row', className)}
    >
      <p className="text-caption text-muted tabular" aria-live="polite">
        {first}–{last} sur {count} {noun}
      </p>
      <ul className="flex items-center gap-1">
        <li>
          <button
            type="button"
            className={cn(BUTTON, 'text-blue-800 hover:bg-blue-100')}
            disabled={page <= 1 || busy}
            onClick={() => onPage(page - 1)}
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
            <span className="hidden sm:inline">Précédent</span>
          </button>
        </li>
        {pageNumbers(page, pageCount).map((n) =>
          typeof n === 'string' ? (
            <li key={n} className="px-1 text-small text-subtle" aria-hidden="true">
              …
            </li>
          ) : (
            <li key={n}>
              <button
                type="button"
                aria-current={n === page ? 'page' : undefined}
                aria-label={`Page ${n}`}
                disabled={busy}
                onClick={() => n !== page && onPage(n)}
                className={cn(BUTTON, 'tabular', n === page ? 'bg-blue-800 text-white' : 'text-text hover:bg-blue-100 hover:text-blue-800')}
              >
                {n}
              </button>
            </li>
          ),
        )}
        <li>
          <button
            type="button"
            className={cn(BUTTON, 'text-blue-800 hover:bg-blue-100')}
            disabled={page >= pageCount || busy}
            onClick={() => onPage(page + 1)}
          >
            <span className="hidden sm:inline">Suivant</span>
            <ChevronRight className="size-4" aria-hidden="true" />
          </button>
        </li>
      </ul>
    </nav>
  )
}

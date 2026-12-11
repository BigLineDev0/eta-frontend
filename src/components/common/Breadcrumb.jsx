import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { cn } from '@/utils/cn'

/** Fil d'Ariane. Le dernier élément (page courante) n'est pas un lien. `tone="light"` pour les fonds sombres. */
export function Breadcrumb({ items, tone = 'default' }) {
  const light = tone === 'light'
  return (
    <nav aria-label="Fil d’Ariane">
      <ol className={cn('flex flex-wrap items-center gap-1.5 text-caption', light ? 'text-blue-200' : 'text-muted')}>
        {items.map((item, index) => {
          const isLast = index === items.length - 1
          return (
            <li key={item.label} className="flex items-center gap-1.5">
              {isLast || !item.to ? (
                <span aria-current={isLast ? 'page' : undefined} className={cn('font-medium', light ? 'text-white' : 'text-text')}>
                  {item.label}
                </span>
              ) : (
                <Link to={item.to} className={cn('rounded-sm transition-colors', light ? 'hover:text-white' : 'hover:text-blue-800')}>
                  {item.label}
                </Link>
              )}
              {!isLast && <ChevronRight className={cn('size-3.5', light ? 'text-blue-200/70' : 'text-disabled')} aria-hidden="true" />}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

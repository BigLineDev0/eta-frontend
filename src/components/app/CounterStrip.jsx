import { Link } from 'react-router-dom'
import { SPACE_NAV } from '@/config/spaceNav'
import { cn } from '@/utils/cn'

const ICON_BY_ROUTE = new Map(
  Object.values(SPACE_NAV)
    .flat()
    .map((item) => [item.to, item.icon]),
)

/**
 * Compteurs de l'accueil, chacun menant à l'écran concerné. L'icône est celle du module dans le menu
 * latéral, pour qu'on la reconnaisse. Un compteur non nul ressort en orange : il y a quelque chose à faire.
 */
export function CounterStrip({ items }) {
  return (
    <ul aria-label="À traiter" className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
      {items.map((item) => {
        const Icon = item.icon ?? ICON_BY_ROUTE.get(item.to)
        const pending = Number(item.value) > 0
        return (
          <li key={item.label} className="flex min-w-0">
            <Link
              to={item.to}
              className="group flex min-w-0 flex-1 flex-col gap-3 rounded-xl border border-line bg-white p-4 transition-[border-color,box-shadow] sm:gap-4 sm:p-5 hover:border-blue-200 hover:shadow-sm"
            >
              <span className="flex items-start justify-between gap-3">
                <span className="text-small text-muted first-letter:uppercase">{item.label}</span>
                {Icon && (
                  <span
                    className={cn(
                      'grid size-9 shrink-0 place-items-center rounded-lg sm:size-10',
                      pending ? 'bg-orange-100 text-orange-700' : 'bg-blue-100 text-blue-800',
                    )}
                  >
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                )}
              </span>
              <span className="font-display text-[1.625rem] leading-none sm:text-[2rem] font-extrabold text-blue-900 tabular">
                {item.value}
              </span>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

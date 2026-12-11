import { cn } from '@/utils/cn'
import { initials } from '@/utils/format'

const PALETTE = ['bg-blue-100 text-blue-800', 'bg-orange-100 text-orange-700', 'bg-sunken text-blue-800', 'bg-blue-800 text-white']
const SIZES = { sm: 'size-8 text-[0.6875rem]', md: 'size-10 text-caption', lg: 'size-14 text-body' }

/** Avatar à initiales (aucune photo dans les données d'exemple). Couleur stable par nom ; `inverse` sur fond bleu. */
export function Avatar({ name, size = 'md', inverse = false, className }) {
  const index = [...name].reduce((sum, char) => sum + char.charCodeAt(0), 0) % PALETTE.length
  const colors = inverse ? 'bg-white text-blue-800' : PALETTE[index]
  return (
    <span aria-hidden="true" className={cn('grid shrink-0 place-items-center rounded-full font-semibold', SIZES[size], colors, className)}>
      {initials(name)}
    </span>
  )
}

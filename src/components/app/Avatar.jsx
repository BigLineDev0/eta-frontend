import { useState } from 'react'
import { cn } from '@/utils/cn'
import { initials } from '@/utils/format'

const SIZES = { sm: 'size-8 text-[0.6875rem]', md: 'size-10 text-caption', lg: 'size-16 text-body' }

/** Photo de profil, ou initiales si aucune photo n'est disponible. `inverse` : sur fond bleu. */
export function Avatar({ name, photo, size = 'md', inverse = false, className }) {
  const [broken, setBroken] = useState(null)
  const shared = cn('shrink-0 rounded-full', SIZES[size], className)
  if (photo && broken !== photo) {
    return <img src={photo} alt="" onError={() => setBroken(photo)} className={cn('object-cover', shared)} />
  }
  return (
    <span
      aria-hidden="true"
      className={cn('grid place-items-center font-semibold', inverse ? 'bg-white text-blue-800' : 'bg-blue-100 text-blue-800', shared)}
    >
      {initials(name)}
    </span>
  )
}

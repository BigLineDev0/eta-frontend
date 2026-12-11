import { ImageIcon } from 'lucide-react'
import { cn } from '@/utils/cn'

/**
 * Image de contenu au ratio fixe.
 * - `image.src` renseigné : image optimisée (lazy par défaut, recadrage object-cover).
 * - `image.src` absent : emplacement « Photo à fournir » décrivant le sujet attendu,
 *   pour que l'équipe sache quelle photographie produire. Rien n'est inventé.
 *
 * @param {{ src?: string|null, alt: string, subject?: string, position?: string }} image
 *   `position` : cadrage CSS (object-position), ex. 'center 25%' pour garder les visages.
 * @param {string} ratio ex. '4/5', '16/9', '1/1'
 */
export function Media({ image, ratio = '4/3', priority = false, sizes, compact = false, className, imgClassName }) {
  const style = { aspectRatio: ratio }

  if (image?.src) {
    return (
      <div className={cn('relative overflow-hidden bg-sunken', className)} style={style}>
        <img
          src={image.src}
          alt={image.alt ?? ''}
          sizes={sizes}
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : undefined}
          decoding="async"
          className={cn('absolute inset-0 size-full object-cover', imgClassName)}
          style={image.position ? { objectPosition: image.position } : undefined}
        />
      </div>
    )
  }

  return (
    <div
      role="img"
      aria-label={`Emplacement photo à fournir : ${image?.alt ?? 'illustration'}`}
      className={cn('relative overflow-hidden bg-sunken', className)}
      style={style}
    >
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-4 text-center">
        <span className="grid size-10 place-items-center rounded-full bg-white/80 text-blue-600 shadow-sm">
          <ImageIcon className="size-5" aria-hidden="true" />
        </span>
        <span className="text-caption font-semibold text-blue-800">Photo à fournir</span>
        {!compact && image?.subject && <span className="max-w-[30ch] text-caption text-blue-800/75">{image.subject}</span>}
      </div>
    </div>
  )
}

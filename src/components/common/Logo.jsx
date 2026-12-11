import { Link } from 'react-router-dom'
import logoColorPng from '@/assets/brand/logo-horizontal-couleur.png'
import logoColorWebp from '@/assets/brand/logo-horizontal-couleur.webp'
import logoWhitePng from '@/assets/brand/logo-horizontal-blanc.png'
import logoWhiteWebp from '@/assets/brand/logo-horizontal-blanc.webp'
import { ROUTES } from '@/config/routes'
import { SITE } from '@/config/site'
import { cn } from '@/utils/cn'

/*
 * Logo officiel horizontal (fichiers maîtres redimensionnés à l'identique, ratio conservé).
 * - color : fonds blancs ou très clairs.
 * - white : fonds bleus ou sombres (footer).
 * - adaptive : les deux versions officielles superposées, en fondu selon `onDark` (header).
 * Hauteur 56 px, soit 160 px de large : taille minimale numérique de la charte.
 */
const SOURCES = {
  color: { webp: logoColorWebp, png: logoColorPng, width: 320, height: 112 },
  white: { webp: logoWhiteWebp, png: logoWhitePng, width: 324, height: 112 },
}

function LogoImage({ source, alt, className }) {
  return (
    <picture>
      <source srcSet={source.webp} type="image/webp" />
      <img
        src={source.png}
        width={source.width}
        height={source.height}
        alt={alt}
        className={cn('h-14 w-auto', className)}
        decoding="async"
      />
    </picture>
  )
}

export function Logo({ variant = 'color', onDark = false, linked = true, className }) {
  const image =
    variant === 'adaptive' ? (
      <span className="relative inline-grid">
        <LogoImage
          source={SOURCES.color}
          alt={SITE.name}
          className={cn('transition-opacity duration-500 ease-out-soft', onDark && 'opacity-0', className)}
        />
        <span aria-hidden="true" className={cn('absolute inset-0 transition-opacity duration-500 ease-out-soft', !onDark && 'opacity-0')}>
          <LogoImage source={SOURCES.white} alt="" className={className} />
        </span>
      </span>
    ) : (
      <LogoImage source={SOURCES[variant]} alt={SITE.name} className={className} />
    )

  if (!linked) return image

  return (
    <Link to={ROUTES.home} aria-label={`${SITE.name}, retour à l'accueil`} className="inline-flex shrink-0 rounded-md">
      {image}
    </Link>
  )
}

import { siFacebook, siInstagram, siWhatsapp, siYoutube } from 'simple-icons'

/** Tracés officiels des marques (Simple Icons, licence CC0), affichés en monochrome. */
const ICONS = {
  facebook: siFacebook,
  instagram: siInstagram,
  whatsapp: siWhatsapp,
  youtube: siYoutube,
}

export function SocialIcon({ id, className = 'size-4' }) {
  const icon = ICONS[id]
  if (!icon) return null
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true" focusable="false">
      <path d={icon.path} />
    </svg>
  )
}

import { LoaderCircle } from 'lucide-react'
import { Link } from 'react-router-dom'
import { cn } from '@/utils/cn'

/*
 * Bouton de marque. Rayon 6 px (brief), hauteurs 36 / 44 / 52 px.
 * Variantes (DS v1.1) :
 * - primary   : bleu académique, texte blanc (11,8:1). Survol #002670.
 * - accent    : orange énergie, texte ink (7,2:1). Un seul par écran.
 * - secondary : blanc, bordure #CBD3DE, texte bleu. Survol surface + bordure bleue.
 * - ghost     : transparent, texte bleu royal. Survol #EAF0FC.
 * - light     : contour blanc, pour fonds bleus.
 * - inverse   : fond blanc, texte bleu, pour fonds bleus.
 */
const VARIANTS = {
  primary: 'bg-blue-800 text-white hover:bg-blue-900 hover:shadow-lift',
  accent: 'bg-orange-500 text-ink hover:bg-orange-400 hover:shadow-lift',
  secondary: 'border border-line-strong bg-white text-blue-800 hover:border-blue-800 hover:bg-surface',
  ghost: 'text-blue-600 hover:bg-blue-100',
  light: 'border border-white/45 text-white hover:border-white hover:bg-white/10',
  inverse: 'bg-white text-blue-800 hover:bg-blue-100 hover:shadow-lift',
}

const SIZES = {
  sm: 'h-9 px-3.5 text-small gap-1.5',
  md: 'h-11 px-5 text-[0.9375rem] gap-2',
  lg: 'h-13 px-6 text-[0.9375rem] gap-2',
}

const BASE =
  'inline-flex shrink-0 items-center justify-center rounded-md font-semibold whitespace-nowrap select-none ' +
  'transition-[background-color,border-color,color,box-shadow,transform] duration-200 ease-out-soft ' +
  'hover:-translate-y-px active:translate-y-0 ' +
  'disabled:pointer-events-none disabled:opacity-55 aria-disabled:pointer-events-none aria-disabled:opacity-55'

function buttonClasses({ variant = 'primary', size = 'md', fullWidth = false, className } = {}) {
  return cn(BASE, VARIANTS[variant], SIZES[size], fullWidth && 'w-full', className)
}

/**
 * Rend un <Link> (prop `to`), un <a> (prop `href`) ou un <button>.
 */
export function Button({
  variant,
  size,
  fullWidth,
  className,
  to,
  href,
  icon: Icon,
  iconPosition = 'right',
  loading = false,
  children,
  type = 'button',
  disabled = false,
  ...rest
}) {
  const classes = buttonClasses({ variant, size, fullWidth, className })
  const iconNode = loading ? (
    <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
  ) : Icon ? (
    <Icon className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
  ) : null

  const content = (
    <>
      {iconPosition === 'left' && iconNode}
      <span>{children}</span>
      {iconPosition === 'right' && iconNode}
    </>
  )

  if (to) {
    return (
      <Link to={to} className={cn('group', classes)} {...rest}>
        {content}
      </Link>
    )
  }

  if (href) {
    return (
      <a href={href} className={cn('group', classes)} {...rest}>
        {content}
      </a>
    )
  }

  return (
    <button type={type} className={cn('group', classes)} disabled={loading || disabled} aria-busy={loading || undefined} {...rest}>
      {content}
    </button>
  )
}

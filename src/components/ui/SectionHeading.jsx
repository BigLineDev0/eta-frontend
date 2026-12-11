import { cn } from '@/utils/cn'
import { Eyebrow } from './Eyebrow'

/**
 * En-tête de section : surtitre + titre Montserrat ExtraBold + texte d'introduction.
 */
export function SectionHeading({
  eyebrow,
  title,
  description,
  as: Heading = 'h2',
  align = 'left',
  tone = 'default',
  className,
  titleClassName,
  id,
}) {
  const centered = align === 'center'
  return (
    <div className={cn('flex flex-col gap-4', centered && 'items-center text-center', className)}>
      {eyebrow && <Eyebrow tone={tone}>{eyebrow}</Eyebrow>}
      <Heading
        id={id}
        className={cn(
          'font-display font-extrabold',
          Heading === 'h1' ? 'text-h1' : 'text-h2',
          tone === 'light' ? 'text-white' : 'text-blue-800',
          centered ? 'max-w-[22ch]' : 'max-w-[24ch]',
          titleClassName,
        )}
      >
        {title}
      </Heading>
      {description && <p className={cn('max-w-[60ch] text-lead', tone === 'light' ? 'text-blue-200' : 'text-muted')}>{description}</p>}
    </div>
  )
}

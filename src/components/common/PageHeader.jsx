import { m } from 'framer-motion'
import { EASE_OUT, fadeUp, staggerContainer } from '@/animations/variants'
import { Container } from '@/components/ui/Container'
import { Eyebrow } from '@/components/ui/Eyebrow'
import { ROUTES } from '@/config/routes'
import { cn } from '@/utils/cn'
import { Breadcrumb } from './Breadcrumb'

/**
 * En-tête des pages secondaires : fil d'Ariane, surtitre, H1, introduction.
 * - Sans `image` : fond surface clair.
 * - Avec `image` ({ src, position? }) : bannière bleu académique, photo à droite fondue
 *   dans le bleu (plein cadre voilé sur mobile). La route doit déclarer
 *   `handle: { headerOnDark: true }` pour que le menu transparent passe en blanc.
 * Remonte sous le header fixe (-mt-20 pt-20) : le menu transparent se pose dessus.
 * `pageLabel` : nom court de la page dans le fil d'Ariane (par défaut le surtitre, sinon le titre).
 */
export function PageHeader({ eyebrow, title, description, pageLabel, breadcrumb = [], image, children }) {
  const banner = Boolean(image?.src)

  return (
    <section className={cn('relative -mt-20 overflow-hidden pt-20', banner ? 'on-dark bg-blue-800' : 'bg-surface')}>
      {banner && (
        <div aria-hidden="true" className="absolute inset-0 overflow-hidden lg:left-auto lg:w-[64%]">
          <m.img
            src={image.src}
            alt=""
            decoding="async"
            fetchPriority="high"
            initial={{ scale: 1.06, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 1.2, ease: EASE_OUT }}
            className="size-full object-cover"
            style={{ objectPosition: image.position ?? 'center' }}
          />
          {/* Lisibilité du texte : voile plein sur mobile, fondu vers la gauche dès 1100 px. */}
          <div className="absolute inset-0 bg-blue-800/85 lg:bg-transparent lg:bg-linear-to-r lg:from-blue-800 lg:via-blue-800/55 lg:to-blue-800/0" />
          <div className="absolute inset-x-0 bottom-0 h-24 bg-linear-to-t from-blue-900/40 to-transparent" />
        </div>
      )}

      <Container className={cn('relative py-12 md:py-16 lg:py-20', banner && 'lg:flex lg:min-h-[400px] lg:items-center')}>
        <m.div
          variants={staggerContainer(0.08)}
          initial="hidden"
          animate="visible"
          className={cn('flex flex-col gap-5', banner ? 'max-w-[600px]' : 'max-w-[760px]')}
        >
          <m.div variants={fadeUp}>
            <Breadcrumb
              tone={banner ? 'light' : 'default'}
              items={[{ label: 'Accueil', to: ROUTES.home }, ...breadcrumb, { label: pageLabel ?? eyebrow ?? title }]}
            />
          </m.div>
          {eyebrow && (
            <m.div variants={fadeUp}>
              <Eyebrow tone={banner ? 'light' : 'default'}>{eyebrow}</Eyebrow>
            </m.div>
          )}
          <m.h1 variants={fadeUp} className={cn('font-display text-h1 font-extrabold', banner ? 'text-white' : 'text-blue-800')}>
            {title}
          </m.h1>
          {description && (
            <m.p variants={fadeUp} className={cn('max-w-[62ch] text-lead', banner ? 'text-blue-100' : 'text-muted')}>
              {description}
            </m.p>
          )}
          {children && <m.div variants={fadeUp}>{children}</m.div>}
        </m.div>
      </Container>
    </section>
  )
}

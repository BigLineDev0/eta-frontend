import { cn } from '@/utils/cn'

/** Conteneur de page : 1200 px max, marges 16 px (mobile) / 24 px (tablette et plus). */
export function Container({ as: Component = 'div', className, children, ...rest }) {
  return (
    <Component className={cn('container-page', className)} {...rest}>
      {children}
    </Component>
  )
}

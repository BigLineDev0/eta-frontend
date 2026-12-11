import { cn } from '@/utils/cn'

/** Classes communes des champs (DS) : bordure #CBD3DE, rayon 6, focus bleu royal + halo. */
export const controlClasses = (hasError) =>
  cn(
    'w-full rounded-md border bg-white px-3 text-body text-text placeholder:text-subtle',
    'transition-[border-color,box-shadow] duration-150',
    'hover:border-subtle focus:outline-none focus-visible:outline-none',
    'focus:border-blue-600 focus:ring-3 focus:ring-blue-100',
    'disabled:cursor-not-allowed disabled:bg-sunken disabled:text-disabled',
    hasError ? 'border-danger hover:border-danger focus:border-danger focus:ring-danger-bg' : 'border-line-strong',
  )

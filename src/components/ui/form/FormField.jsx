import { CircleAlert } from 'lucide-react'
import { useId } from 'react'
import { cn } from '@/utils/cn'

/**
 * Enveloppe accessible d'un champ : libellé, aide, message d'erreur reliés par aria.
 * `children` est une fonction qui reçoit les props d'accessibilité à appliquer au contrôle.
 */
export function FormField({ label, required, hint, error, className, children }) {
  const id = useId()
  const hintId = hint ? `${id}-hint` : undefined
  const errorId = error ? `${id}-error` : undefined

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className="text-small font-medium text-text">
        {label}
        {required && (
          <span className="ml-0.5 text-danger" aria-hidden="true">
            *
          </span>
        )}
      </label>
      {children({
        id,
        'aria-invalid': error ? true : undefined,
        'aria-required': required || undefined,
        'aria-describedby': [errorId, hintId].filter(Boolean).join(' ') || undefined,
      })}
      {error ? (
        <p id={errorId} className="flex items-start gap-1.5 text-caption text-danger">
          <CircleAlert className="mt-px size-3.5 shrink-0" aria-hidden="true" />
          {error}
        </p>
      ) : (
        hint && (
          <p id={hintId} className="text-caption text-muted">
            {hint}
          </p>
        )
      )}
    </div>
  )
}

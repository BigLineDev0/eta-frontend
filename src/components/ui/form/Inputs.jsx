import { Check, ChevronDown } from 'lucide-react'
import { useId } from 'react'
import { cn } from '@/utils/cn'
import { controlClasses } from './controlClasses'
import { FormField } from './FormField'

export function TextField({ label, required, hint, error, className, type = 'text', ...inputProps }) {
  return (
    <FormField label={label} required={required} hint={hint} error={error} className={className}>
      {(a11y) => <input type={type} className={cn(controlClasses(error), 'h-12 md:h-11')} {...a11y} {...inputProps} />}
    </FormField>
  )
}

export function TextAreaField({ label, required, hint, error, className, rows = 5, ...inputProps }) {
  return (
    <FormField label={label} required={required} hint={hint} error={error} className={className}>
      {(a11y) => <textarea rows={rows} className={cn(controlClasses(error), 'min-h-28 resize-y py-2.5')} {...a11y} {...inputProps} />}
    </FormField>
  )
}

export function SelectField({ label, required, hint, error, className, options, placeholder = 'Sélectionnez…', ...selectProps }) {
  return (
    <FormField label={label} required={required} hint={hint} error={error} className={className}>
      {(a11y) => (
        <div className="relative">
          <select className={cn(controlClasses(error), 'h-12 appearance-none pr-10 md:h-11')} {...a11y} {...selectProps}>
            <option value="">{placeholder}</option>
            {options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
        </div>
      )}
    </FormField>
  )
}

/** Case à cocher (DS) : 18 × 18, cochée #003088, zone cliquable étendue. */
export function CheckboxField({ label, error, className, ...inputProps }) {
  const id = useId()
  const errorId = error ? `${id}-error` : undefined
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className="group flex cursor-pointer items-start gap-3 py-1 text-small text-text">
        <span className="relative mt-0.5 grid size-[18px] shrink-0 place-items-center">
          <input
            id={id}
            type="checkbox"
            className={cn(
              'peer size-[18px] cursor-pointer appearance-none rounded-sm border bg-white transition-colors',
              'checked:border-blue-800 checked:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600',
              error ? 'border-danger' : 'border-line-strong group-hover:border-subtle',
            )}
            aria-invalid={error ? true : undefined}
            aria-describedby={errorId}
            {...inputProps}
          />
          <Check
            className="pointer-events-none absolute size-3.5 text-white opacity-0 peer-checked:opacity-100"
            strokeWidth={3}
            aria-hidden="true"
          />
        </span>
        <span className="leading-normal">{label}</span>
      </label>
      {error && (
        <p id={errorId} className="pl-[30px] text-caption text-danger">
          {error}
        </p>
      )}
    </div>
  )
}

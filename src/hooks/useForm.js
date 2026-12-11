import { useCallback, useState } from 'react'
import { validate } from '@/utils/validators'

/**
 * Gestion légère d'un formulaire contrôlé : valeurs, erreurs, champs touchés, soumission.
 * - Validation au blur puis en continu une fois le champ touché.
 * - Les erreurs de champ renvoyées par l'API (ApiError.fieldErrors) sont fusionnées.
 */
export function useForm({ initialValues, schema, onSubmit }) {
  const [values, setValues] = useState(initialValues)
  const [errors, setErrors] = useState({})
  const [touched, setTouched] = useState({})
  const [status, setStatus] = useState('idle') // idle | submitting | success | error
  const [submitError, setSubmitError] = useState(null)
  const [result, setResult] = useState(null)

  const validateField = useCallback(
    (name, nextValues) => {
      if (!schema[name]) return
      const fieldErrors = validate(nextValues, { [name]: schema[name] })
      setErrors((previous) => ({ ...previous, [name]: fieldErrors[name] }))
    },
    [schema],
  )

  const handleChange = useCallback(
    (event) => {
      const { name, type, value, checked } = event.target
      const next = { ...values, [name]: type === 'checkbox' ? checked : value }
      setValues(next)
      if (touched[name]) validateField(name, next)
    },
    [touched, validateField, values],
  )

  const handleBlur = useCallback(
    (event) => {
      const { name } = event.target
      setTouched((previous) => ({ ...previous, [name]: true }))
      validateField(name, values)
    },
    [validateField, values],
  )

  const handleSubmit = useCallback(
    async (event) => {
      event.preventDefault()
      const allErrors = validate(values, schema)
      setErrors(allErrors)
      setTouched(Object.fromEntries(Object.keys(schema).map((key) => [key, true])))

      const firstInvalid = Object.keys(schema).find((key) => allErrors[key])
      if (firstInvalid) {
        event.currentTarget.querySelector(`[name="${firstInvalid}"]`)?.focus()
        return
      }

      setStatus('submitting')
      setSubmitError(null)
      try {
        const response = await onSubmit(values)
        setResult(response)
        setStatus('success')
      } catch (error) {
        if (error?.fieldErrors && Object.keys(error.fieldErrors).length) {
          setErrors((previous) => ({ ...previous, ...error.fieldErrors }))
        }
        setSubmitError(error?.message || 'Une erreur inattendue est survenue. Réessayez.')
        setStatus('error')
      }
    },
    [onSubmit, schema, values],
  )

  const reset = useCallback(() => {
    setValues(initialValues)
    setErrors({})
    setTouched({})
    setStatus('idle')
    setSubmitError(null)
    setResult(null)
  }, [initialValues])

  /** Props à étaler sur un champ : value/checked, handlers, erreur visible. */
  const field = (name) => ({
    name,
    value: typeof values[name] === 'boolean' ? undefined : values[name],
    checked: typeof values[name] === 'boolean' ? values[name] : undefined,
    onChange: handleChange,
    onBlur: handleBlur,
    error: touched[name] ? errors[name] : undefined,
  })

  return { values, errors, status, submitError, result, field, handleSubmit, reset, setValues }
}

import { useState } from 'react'

/**
 * Envoi d'un formulaire ou d'une action : `saving` pendant l'appel, `failure` si le serveur refuse.
 * `saving` repasse toujours à faux, même après une erreur ou une sortie anticipée.
 */
export function useSubmit() {
  const [saving, setSaving] = useState(false)
  const [failure, setFailure] = useState(null)
  const run = async (task) => {
    setSaving(true)
    setFailure(null)
    try {
      await task()
    } catch (error) {
      setFailure(error)
    } finally {
      setSaving(false)
    }
  }
  return { saving, failure, run, setFailure }
}

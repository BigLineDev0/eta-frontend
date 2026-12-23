import { useCallback, useState } from 'react'

/** Lit une préférence d'affichage enregistrée ; un stockage indisponible (navigation privée) est ignoré. */
function read(key, fallback) {
  try {
    const value = window.localStorage.getItem(key)
    return value === null ? fallback : value === '1'
  } catch {
    return fallback
  }
}

/**
 * Bascule booléenne mémorisée sur l'appareil (préférence d'interface, jamais une donnée personnelle ni
 * un jeton). Renvoie `[valeur, basculer]`.
 */
export function useStoredToggle(key, fallback = false) {
  const [value, setValue] = useState(() => read(key, fallback))
  const toggle = useCallback(() => {
    setValue((current) => {
      const next = !current
      try {
        window.localStorage.setItem(key, next ? '1' : '0')
      } catch {
        // Préférence non mémorisée : la bascule fonctionne quand même pour la visite en cours.
      }
      return next
    })
  }, [key])
  return [value, toggle]
}

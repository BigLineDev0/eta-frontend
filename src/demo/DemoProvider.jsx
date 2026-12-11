import { useCallback, useMemo, useReducer, useState } from 'react'
import { DemoContext } from './demoContext'
import { createInitialState } from './fixtures'
import { profileById } from './profiles'
import { demoReducer } from './reducer'
import { readDemoProfile, storeDemoProfile } from './storage'

/**
 * Magasin du prototype des espaces privés.
 * - Données d'exemple en mémoire : les actions (appel, dépôt, paiement…) sont perdues au rechargement.
 * - Profil de démonstration conservé pour l'onglet (sessionStorage), pour pouvoir recharger sans se reconnecter.
 * - `notify` : message de confirmation éphémère (toast).
 */
export function DemoProvider({ children }) {
  const [state, dispatch] = useReducer(demoReducer, undefined, createInitialState)
  const [profileId, setProfileIdState] = useState(readDemoProfile)
  const [toast, setToast] = useState(null)

  const setProfileId = useCallback((id) => {
    storeDemoProfile(id)
    setProfileIdState(id)
  }, [])

  const notify = useCallback((message) => setToast({ id: Date.now(), message }), [])
  const dismissToast = useCallback(() => setToast(null), [])

  const value = useMemo(
    () => ({ state, dispatch, profile: profileById(profileId), setProfileId, notify, toast, dismissToast }),
    [state, profileId, setProfileId, notify, toast, dismissToast],
  )

  return <DemoContext.Provider value={value}>{children}</DemoContext.Provider>
}

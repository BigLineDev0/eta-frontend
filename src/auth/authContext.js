import { createContext, useContext } from 'react'

export const AuthContext = createContext(null)

/**
 * Session de l'utilisateur (API) : { status, user, login, logout, reload }.
 * `status` : `loading` (vérification en cours), `authenticated` ou `anonymous`.
 * `null` hors du fournisseur (mode données locales).
 */
export function useAuth() {
  return useContext(AuthContext)
}

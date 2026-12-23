import { useCallback, useEffect, useMemo, useState } from 'react'
import { AUTH_EXPIRED_EVENT } from '@/services/api/client'
import * as authService from '@/services/authService'
import { AuthContext } from './authContext'

/**
 * Session réelle (INTEGRATION_FRONTEND_BACKEND §3) : `GET auth/me/` au chargement, connexion,
 * déconnexion. Le profil (type de compte, fonctions, permissions, page d'arrivée) est calculé par le
 * serveur ; l'interface s'en sert pour afficher, jamais pour autoriser.
 */
const sessionOf = (user) => ({ status: user ? 'authenticated' : 'anonymous', user })

/** Serveur injoignable : l'utilisateur est traité comme non connecté, sans boucle de requêtes. */
const currentUserOrNull = () => authService.fetchCurrentUser().catch(() => null)

export function AuthProvider({ children }) {
  const [state, setState] = useState({ status: 'loading', user: null })

  const reload = useCallback(async () => {
    const user = await currentUserOrNull()
    setState(sessionOf(user))
    return user
  }, [])

  // Session existante (cookies) lue une fois au chargement.
  useEffect(() => {
    let active = true
    currentUserOrNull().then((user) => {
      if (active) setState(sessionOf(user))
    })
    return () => {
      active = false
    }
  }, [])

  // Session expirée pendant la navigation (renouvellement refusé) : retour à l'état non connecté.
  useEffect(() => {
    const onExpired = () =>
      setState((previous) => (previous.status === 'authenticated' ? { status: 'anonymous', user: null, expired: true } : previous))
    window.addEventListener(AUTH_EXPIRED_EVENT, onExpired)
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, onExpired)
  }, [])

  const login = useCallback(async (credentials) => {
    const user = await authService.login(credentials)
    setState({ status: 'authenticated', user })
    return user
  }, [])

  const logout = useCallback(async () => {
    try {
      await authService.logout()
    } finally {
      setState({ status: 'anonymous', user: null })
    }
  }, [])

  const value = useMemo(() => ({ ...state, login, logout, reload }), [state, login, logout, reload])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

import { useState } from 'react'
import { useAuth } from '@/auth/authContext'

/**
 * Briques de l'espace équipe branché sur l'API.
 * Les droits viennent de `auth/me/` (calculés par le serveur) : ils ne servent qu'à ne pas proposer une
 * action refusée d'avance. Chaque route de l'API vérifie elle-même la permission.
 */
export function useStaffAccess() {
  const { user } = useAuth()
  const permissions = user?.permissions ?? []
  return {
    user,
    can: (code) => permissions.includes(code),
  }
}

/**
 * Liste paginée par le serveur, page par page. `first` : { items, count, hasMore } (page 1, déjà
 * chargée) ; `fetchPage(n)` renvoie la page n. Le composant parent change de `key` quand les filtres
 * changent. La taille d'une page est déduite de la première, pleine quand il y a une suite.
 */
export function usePagedItems(first, fetchPage) {
  const pageSize = Math.max(1, first.items.length)
  const [state, setState] = useState({ items: first.items, page: 1, count: first.count, loading: false, error: null })

  const goTo = async (page) => {
    setState((current) => ({ ...current, loading: true, error: null }))
    try {
      const next = page === 1 && state.page === 1 ? first : await fetchPage(page)
      setState({ items: next.items, page, count: next.count, loading: false, error: null })
    } catch (error) {
      setState((current) => ({ ...current, loading: false, error }))
    }
  }

  const replace = (id, patch) =>
    setState((current) => ({ ...current, items: current.items.map((item) => (item.id === id ? { ...item, ...patch } : item)) }))

  const pageCount = first.hasMore || state.page > 1 ? Math.ceil(state.count / pageSize) : 1
  return { ...state, pageSize, pageCount, goTo, replace }
}

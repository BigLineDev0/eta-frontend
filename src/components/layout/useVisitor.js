import { useAuth } from '@/auth/authContext'

/**
 * État du visiteur pour l'en-tête public : `checking` (session en cours de lecture), `guest` ou
 * `member`. Hors du fournisseur de session (données locales), le visiteur est toujours un invité.
 * Affichage seulement : chaque espace reste protégé par le serveur.
 */
export function useVisitor() {
  const auth = useAuth()
  if (!auth || auth.status === 'anonymous') return { state: 'guest' }
  if (auth.status === 'loading') return { state: 'checking' }
  const { firstName = '', lastName = '', home } = auth.user
  return {
    state: 'member',
    home,
    firstName,
    initials: `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase(),
    logout: auth.logout,
  }
}

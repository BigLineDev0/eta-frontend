import { apiClient, ensureCsrfToken } from './api/client'
import { ENDPOINTS } from './api/endpoints'

/**
 * Authentification (API_DOCUMENTATION §2). Les jetons restent dans des cookies HttpOnly posés par
 * l'API : ce service ne lit, n'écrit ni ne stocke aucun jeton.
 */

/**
 * Profil de l'utilisateur connecté, ou `null` sans session valide. `auth/session/` répond toujours 200
 * (et renouvelle la session si besoin) : un visiteur du site public ne provoque aucune erreur.
 */
export async function fetchCurrentUser() {
  const { data } = await apiClient.get(ENDPOINTS.auth.session, { skipAuthRefresh: true })
  return data.authenticated ? data.user : null
}

export async function login({ email, password }) {
  await ensureCsrfToken()
  const { data } = await apiClient.post(ENDPOINTS.auth.login, { email, password })
  // Le jeton CSRF change à la connexion : le suivant sera redemandé.
  await ensureCsrfToken({ force: true })
  return data
}

export async function logout() {
  try {
    await apiClient.post(ENDPOINTS.auth.logout)
  } finally {
    await ensureCsrfToken({ force: true }).catch(() => null)
  }
}

/** Demande de lien : la réponse est la même que le compte existe ou non. */
export async function requestPasswordReset({ email }) {
  const { data } = await apiClient.post(ENDPOINTS.auth.passwordReset, { email })
  return data
}

/** Nouveau mot de passe depuis le lien reçu (réinitialisation ou invitation). */
export async function confirmPasswordReset({ uid, token, newPassword }) {
  const { data } = await apiClient.post(ENDPOINTS.auth.passwordResetConfirm, { uid, token, newPassword })
  return data
}

/** Téléphone de l'utilisateur connecté (modifiable, comme la photo : APP-003). */
export async function updateMyPhone(phone) {
  const { data } = await apiClient.patch(ENDPOINTS.auth.me, { phone })
  return data
}

/** Nom et prénom : modifiables par chaque compte, changement journalisé côté serveur (23/12/2026). */
export async function updateMyName({ firstName, lastName }) {
  const { data } = await apiClient.patch(ENDPOINTS.auth.me, { firstName, lastName })
  return data
}

/** Photo de profil (JPEG, PNG ou WebP) ; `null` la retire. Le serveur contrôle le format et le poids. */
export async function updateMyPhoto(file) {
  const body = file ? new FormData() : { photo: null }
  if (file) body.append('photo', file)
  const { data } = await apiClient.patch(ENDPOINTS.auth.me, body)
  return data
}

/** Changement de mot de passe : le serveur ferme les autres sessions et renouvelle la session courante. */
export async function changePassword({ currentPassword, newPassword }) {
  await apiClient.post(ENDPOINTS.auth.passwordChange, { currentPassword, newPassword })
  await ensureCsrfToken({ force: true }).catch(() => null)
}

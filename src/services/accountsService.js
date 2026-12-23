import { apiClient } from './api/client'
import { ENDPOINTS } from './api/endpoints'
import { toDate } from './spaceFormat'

/**
 * Comptes et accès. Les quatre rôles (décision du 17 décembre 2026) sont attribués et vérifiés par le
 * serveur : ce module ne fait que transmettre les demandes et mettre les réponses en forme.
 */

export const ROLE_LABELS = Object.freeze({
  admin: 'Administrateur (Direction)',
  manager: 'Responsable financier et pédagogique',
  trainer: 'Formateur',
  student: 'Apprenant',
})

/** Rôles proposés à la création, avec ce qu'ils ouvrent (le serveur reste l'autorité). */
export const CREATABLE_ROLES = [
  { value: 'manager', label: ROLE_LABELS.manager, hint: 'Admissions, apprenants, finances, pédagogie, suivi et attestations.' },
  { value: 'trainer', label: ROLE_LABELS.trainer, hint: 'Ses sessions : séances, appel, devoirs, notes, ressources et suivi.' },
  { value: 'admin', label: ROLE_LABELS.admin, hint: 'Tous les droits, dont les comptes, les approbations et le journal.' },
]

/** Rôles entre lesquels passent les comptes de l'équipe et les formateurs (décision du 22/12/2026). */
export const CHANGEABLE_ROLES = CREATABLE_ROLES

function normalizeAccount(account) {
  return {
    id: account.id,
    firstName: account.firstName,
    lastName: account.lastName,
    fullName: `${account.firstName} ${account.lastName}`.trim(),
    email: account.email,
    phone: account.phone || null,
    photo: account.photo,
    role: account.role,
    roleLabel: account.isTechnical ? 'Compte technique' : (ROLE_LABELS[account.role] ?? 'Sans rôle'),
    isActive: account.isActive,
    // Superutilisateur Django : géré depuis l'administration technique, le serveur refuse toute action ici.
    isTechnical: Boolean(account.isTechnical),
    invitationPending: Boolean(account.mustSetPassword),
    lastLogin: toDate(account.lastLogin),
    createdAt: toDate(account.createdAt),
    deactivatedAt: toDate(account.deactivatedAt),
  }
}

/** `status` : 'active' | 'pending' | 'inactive' | 'all'. */
export async function listAccounts({ role = 'all', status = 'all', search = '', pageNumber = 1 } = {}) {
  const params = {
    page: pageNumber,
    pageSize: 20,
    ...(role !== 'all' && { role }),
    ...(status === 'active' && { isActive: true, invitationPending: false }),
    ...(status === 'pending' && { isActive: true, invitationPending: true }),
    ...(status === 'inactive' && { isActive: false }),
    ...(search.trim() && { search: search.trim() }),
  }
  const { data } = await apiClient.get(ENDPOINTS.accounts.users, { params })
  return { count: data.count, hasMore: Boolean(data.next), items: data.results.map(normalizeAccount) }
}

export async function createAccount({ role, firstName, lastName, email, phone }) {
  const { data } = await apiClient.post(ENDPOINTS.accounts.users, { role, firstName, lastName, email, phone })
  return { account: normalizeAccount(data), delivery: data.invitationEmail }
}

/**
 * Nouvel envoi de l'e-mail d'activation. Renvoie le résultat réel : 'sent' (remis au serveur d'envoi),
 * 'not_configured' (aucun serveur d'envoi) ou 'failed'.
 */
export async function sendActivationEmail(id) {
  const { data } = await apiClient.post(ENDPOINTS.accounts.userAction(id, 'send-invitation'))
  return data.invitationEmail
}

export async function changeRole(id, { role, reason }) {
  const { data } = await apiClient.post(ENDPOINTS.accounts.userAction(id, 'role'), { role, reason })
  return normalizeAccount(data)
}

export async function setAccountActive(id, { active, reason }) {
  const { data } = await apiClient.post(ENDPOINTS.accounts.userAction(id, active ? 'activate' : 'deactivate'), { reason })
  return normalizeAccount(data)
}

/** Lien d'activation à transmettre à la personne ; chaque remise est journalisée par le serveur. */
export async function getActivationLink(id) {
  const { data } = await apiClient.post(ENDPOINTS.accounts.userAction(id, 'invitation-link'))
  return { link: data.link, validity: data.validity }
}

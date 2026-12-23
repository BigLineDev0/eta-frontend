import { SPACE_ROUTES } from '@/config/routes'
import { SPACE_NAV } from '@/config/spaceNav'

/**
 * Espaces de l'utilisateur connecté, d'après le profil renvoyé par `auth/me/` (type de compte,
 * fonctions, permissions calculées par le serveur). Confort d'interface seulement : chaque route de
 * l'API vérifie elle-même les droits.
 */

const SPACE_OF_KIND = { student: 'learner', trainer: 'trainer', staff: 'team' }

/** Les quatre rôles (décision du 17 décembre 2026), calculés par le serveur (`auth/me/` → `role`). */
const ROLE_TITLES = {
  admin: 'Administrateur',
  manager: 'Responsable financier et pédagogique',
  trainer: 'Formateur',
  student: 'Apprenant',
}

export const spaceOf = (user) => SPACE_OF_KIND[user?.kind] ?? null

const has = (user, ...codes) => codes.some((code) => user.permissions?.includes(code))

/** Modules de l'espace équipe : ouverts selon les permissions calculées par le serveur. */
const TEAM_ACCESS = {
  [SPACE_ROUTES.team.home]: (user) => Boolean(user.role),
  [SPACE_ROUTES.team.steering]: (user) => has(user, 'dashboard.global'),
  [SPACE_ROUTES.team.leads]: (user) => has(user, 'lead.view'),
  [SPACE_ROUTES.team.learners]: (user) => has(user, 'student.view'),
  [SPACE_ROUTES.team.courses]: (user) => has(user, 'catalog.view'),
  [SPACE_ROUTES.team.sessions]: (user) => has(user, 'session.view'),
  [SPACE_ROUTES.team.planning]: (user) => has(user, 'seance.view'),
  [SPACE_ROUTES.team.finance]: (user) => has(user, 'finance.view'),
  [SPACE_ROUTES.team.followUp]: (user) => has(user, 'alert.view'),
  [SPACE_ROUTES.team.certificates]: (user) => has(user, 'certificate.view'),
  [SPACE_ROUTES.team.announcements]: (user) => has(user, 'announcement.view'),
  [SPACE_ROUTES.team.reportedMessages]: (user) => has(user, 'message.moderate'),
  [SPACE_ROUTES.team.accounts]: (user) => has(user, 'user.manage'),
  [SPACE_ROUTES.team.audit]: (user) => has(user, 'audit.view'),
  [SPACE_ROUTES.team.settings]: (user) => has(user, 'settings.manage'),
  [SPACE_ROUTES.team.site]: (user) => has(user, 'content.manage'),
}

export function navForUser(user) {
  const space = spaceOf(user)
  if (!space) return []
  const items = SPACE_NAV[space].map((item) => (item.liveLabel ? { ...item, label: item.liveLabel } : item))
  return space === 'team' ? items.filter((item) => TEAM_ACCESS[item.to]?.(user)) : items
}

/** Données attendues par la barre latérale et le menu du compte (nom, intitulé, espace, page d'arrivée, photo). */
export function profileOf(user) {
  const space = spaceOf(user)
  const title = ROLE_TITLES[user.role] ?? 'Équipe'
  return { name: `${user.firstName} ${user.lastName}`.trim(), title, space, home: user.home, photo: user.photo }
}

/** Page « Mon profil » de l'espace de l'utilisateur, ouverte à tout compte de cet espace. */
export function profilePath(user) {
  const space = spaceOf(user)
  return space ? `${SPACE_NAV[space][0].to}/profil` : null
}

/** L'adresse appartient-elle à l'espace de l'utilisateur, et à un module qui lui est ouvert ? */
export function isAllowedPath(user, pathname) {
  const space = spaceOf(user)
  const root = space && SPACE_NAV[space][0].to
  if (!root || !pathname.startsWith(root)) return false
  if (pathname === profilePath(user)) return true
  if (space !== 'team') return true
  const modules = SPACE_NAV.team.filter((item) => item.to !== SPACE_ROUTES.team.home)
  const module = modules.find((item) => pathname.startsWith(item.to))
  return module ? Boolean(TEAM_ACCESS[module.to]?.(user)) : TEAM_ACCESS[SPACE_ROUTES.team.home](user)
}

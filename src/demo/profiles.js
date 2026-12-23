import { SPACE_ROUTES } from '@/config/routes'
import { SPACE_NAV } from '@/config/spaceNav'

export { SPACE_NAV }

/**
 * Profils de démonstration (prototype). Chaque profil correspond à une personne fictive
 * des données d'exemple et à un espace : apprenant, formateur ou équipe.
 * Dans l'espace équipe, `role` détermine les modules visibles et les actions permises,
 * selon la matrice des droits du cahier des charges (§6.3).
 */
export const DEMO_PROFILES = [
  {
    id: 'apprenant',
    space: 'learner',
    personId: 'l-awa',
    name: 'Awa Ndiaye',
    title: 'Apprenante',
    short: 'Apprenante',
    detail: 'Développement Web · Promotion B',
    summary: 'Planning, cours, devoirs, résultats, paiements et attestation.',
    home: SPACE_ROUTES.learner.home,
  },
  {
    id: 'formateur',
    space: 'trainer',
    personId: 'trn-diagne',
    name: 'Ibrahima Diagne',
    title: 'Formateur',
    short: 'Formateur',
    detail: 'Développement web · 2 promotions',
    summary: 'Séances, appel, corrections, suivi des apprenants et annonces.',
    home: SPACE_ROUTES.trainer.home,
  },
  {
    id: 'pedagogie',
    space: 'team',
    role: 'pedagogy',
    personId: 'stf-ped',
    name: 'Aminata Kébé',
    title: 'Responsable pédagogique',
    short: 'Pédagogie',
    detail: 'Équipe',
    summary: 'Promotions, présences, alertes de décrochage et validation des attestations.',
    home: SPACE_ROUTES.team.home,
  },
  {
    id: 'finance',
    space: 'team',
    role: 'finance',
    personId: 'stf-fin',
    name: 'Oumar Diatta',
    title: 'Responsable administratif et financier',
    short: 'Gestion',
    detail: 'Équipe',
    summary: 'Demandes et admissions, dossiers, échéanciers et paiements.',
    home: SPACE_ROUTES.team.home,
  },
  {
    id: 'direction',
    space: 'team',
    role: 'direction',
    personId: 'stf-dir',
    name: 'Ndèye Sall',
    title: 'Direction',
    short: 'Direction',
    detail: 'Équipe',
    summary: 'Indicateurs consolidés, en lecture seule sur les dossiers.',
    home: SPACE_ROUTES.team.steering,
  },
]

export const profileById = (id) => DEMO_PROFILES.find((profile) => profile.id === id) ?? null

export const navFor = (profile) =>
  profile ? SPACE_NAV[profile.space].filter((item) => !item.roles || item.roles.includes(profile.role)) : []

/** Actions permises par rôle d'équipe (la direction consulte sans modifier). */
const PERMISSIONS = {
  'lead.update': ['finance'],
  'payment.record': ['finance'],
  'certificate.validate': ['pedagogy'],
  'alert.act': ['pedagogy'],
}

export const can = (profile, action) => Boolean(profile?.role && PERMISSIONS[action]?.includes(profile.role))

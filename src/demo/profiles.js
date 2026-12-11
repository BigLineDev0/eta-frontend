import {
  BookOpenCheck,
  CalendarDays,
  ClipboardCheck,
  FileBadge,
  GraduationCap,
  Home,
  Inbox,
  LayoutDashboard,
  LifeBuoy,
  Users,
  Wallet,
  Award,
  Layers3,
  NotebookPen,
  ChartNoAxesCombined,
} from 'lucide-react'
import { SPACE_ROUTES } from '@/config/routes'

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

/** Navigation de chaque espace. `roles` : profils de l'équipe qui voient le module. */
export const SPACE_NAV = {
  learner: [
    { label: 'Accueil', to: SPACE_ROUTES.learner.home, icon: Home, end: true },
    { label: 'Planning', to: SPACE_ROUTES.learner.planning, icon: CalendarDays },
    { label: 'Ma formation', to: SPACE_ROUTES.learner.course, icon: Layers3 },
    { label: 'Devoirs', to: SPACE_ROUTES.learner.assignments, icon: NotebookPen },
    { label: 'Résultats et présences', to: SPACE_ROUTES.learner.results, icon: BookOpenCheck },
    { label: 'Paiements', to: SPACE_ROUTES.learner.payments, icon: Wallet },
    { label: 'Attestation', to: SPACE_ROUTES.learner.certificate, icon: Award },
  ],
  trainer: [
    { label: 'Accueil', to: SPACE_ROUTES.trainer.home, icon: Home, end: true },
    { label: 'Mes promotions', to: SPACE_ROUTES.trainer.promotions, icon: Users },
    { label: 'Séances et appel', to: SPACE_ROUTES.trainer.sessions, icon: CalendarDays },
    { label: 'Corrections', to: SPACE_ROUTES.trainer.grading, icon: ClipboardCheck },
    { label: 'Suivi des apprenants', to: SPACE_ROUTES.trainer.followUp, icon: LifeBuoy },
  ],
  team: [
    { label: 'Accueil', to: SPACE_ROUTES.team.home, icon: LayoutDashboard, end: true, roles: ['pedagogy', 'finance'] },
    { label: 'Pilotage', to: SPACE_ROUTES.team.steering, icon: ChartNoAxesCombined, roles: ['direction'] },
    { label: 'Demandes', to: SPACE_ROUTES.team.leads, icon: Inbox, roles: ['finance', 'direction'] },
    { label: 'Apprenants', to: SPACE_ROUTES.team.learners, icon: GraduationCap, roles: ['pedagogy', 'finance', 'direction'] },
    { label: 'Sessions et promotions', to: SPACE_ROUTES.team.sessions, icon: CalendarDays, roles: ['pedagogy', 'finance', 'direction'] },
    { label: 'Finances', to: SPACE_ROUTES.team.finance, icon: Wallet, roles: ['finance', 'direction'] },
    { label: 'Suivi et alertes', to: SPACE_ROUTES.team.followUp, icon: LifeBuoy, roles: ['pedagogy', 'direction'] },
    { label: 'Attestations', to: SPACE_ROUTES.team.certificates, icon: FileBadge, roles: ['pedagogy', 'direction'] },
  ],
}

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

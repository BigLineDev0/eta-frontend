import {
  Globe,
  BookOpen,
  BookOpenCheck,
  CalendarClock,
  CalendarDays,
  ClipboardCheck,
  FileBadge,
  GraduationCap,
  Home,
  Inbox,
  LayoutDashboard,
  LifeBuoy,
  Megaphone,
  MessagesSquare,
  MessageSquareWarning,
  KeyRound,
  ScrollText,
  Settings,
  Users,
  Wallet,
  Award,
  Layers3,
  NotebookPen,
  ChartNoAxesCombined,
} from 'lucide-react'
import { SPACE_ROUTES } from '@/config/routes'

/**
 * Navigation de chaque espace. `group` : thème affiché dans la barre latérale (les entrées d'un même thème
 * se suivent) ; `roles` : profils de l'équipe qui voient le module.
 */
export const SPACE_NAV = {
  learner: [
    { label: 'Tableau de bord', to: SPACE_ROUTES.learner.home, icon: Home, end: true },
    { label: 'Planning', to: SPACE_ROUTES.learner.planning, icon: CalendarDays, group: 'Ma scolarité' },
    { label: 'Ma formation', to: SPACE_ROUTES.learner.course, icon: Layers3, group: 'Ma scolarité' },
    { label: 'Devoirs', to: SPACE_ROUTES.learner.assignments, icon: NotebookPen, group: 'Ma scolarité' },
    { label: 'Résultats et présences', to: SPACE_ROUTES.learner.results, icon: BookOpenCheck, group: 'Ma scolarité' },
    { label: 'Messages', to: SPACE_ROUTES.learner.messages, icon: MessagesSquare, group: 'Ma scolarité' },
    { label: 'Paiements', to: SPACE_ROUTES.learner.payments, icon: Wallet, group: 'Mon dossier' },
    { label: 'Attestation', to: SPACE_ROUTES.learner.certificate, icon: Award, group: 'Mon dossier' },
  ],
  trainer: [
    { label: 'Tableau de bord', to: SPACE_ROUTES.trainer.home, icon: Home, end: true },
    { label: 'Mes sessions', to: SPACE_ROUTES.trainer.promotions, icon: Users },
    { label: 'Séances et appel', to: SPACE_ROUTES.trainer.sessions, icon: CalendarDays },
    { label: 'Corrections', to: SPACE_ROUTES.trainer.grading, icon: ClipboardCheck },
    { label: 'Suivi des apprenants', to: SPACE_ROUTES.trainer.followUp, icon: LifeBuoy },
    { label: 'Messages', to: SPACE_ROUTES.trainer.messages, icon: MessagesSquare },
    { label: 'Contenu des formations', to: SPACE_ROUTES.trainer.courses, icon: BookOpen },
  ],
  team: [
    { label: 'Tableau de bord', to: SPACE_ROUTES.team.home, icon: LayoutDashboard, end: true, roles: ['pedagogy', 'finance'] },
    // Prototype : « Pilotage » de la direction ; espace réel : « Vue globale » de l'administrateur.
    { label: 'Pilotage', liveLabel: 'Vue globale', to: SPACE_ROUTES.team.steering, icon: ChartNoAxesCombined, roles: ['direction'] },
    { label: 'Demandes', to: SPACE_ROUTES.team.leads, icon: Inbox, group: 'Admissions et suivi', roles: ['finance', 'direction'] },
    {
      label: 'Apprenants',
      to: SPACE_ROUTES.team.learners,
      icon: GraduationCap,
      group: 'Admissions et suivi',
      roles: ['pedagogy', 'finance', 'direction'],
    },
    {
      label: 'Suivi et alertes',
      to: SPACE_ROUTES.team.followUp,
      icon: LifeBuoy,
      group: 'Admissions et suivi',
      roles: ['pedagogy', 'direction'],
    },
    {
      label: 'Attestations',
      to: SPACE_ROUTES.team.certificates,
      icon: FileBadge,
      group: 'Admissions et suivi',
      roles: ['pedagogy', 'direction'],
    },
    // Espace réel seulement : le catalogue interne n'existe pas dans le prototype.
    { label: 'Formations', to: SPACE_ROUTES.team.courses, icon: BookOpen, group: 'Organisation', roles: [] },
    {
      label: 'Sessions',
      to: SPACE_ROUTES.team.sessions,
      icon: CalendarDays,
      group: 'Organisation',
      roles: ['pedagogy', 'finance', 'direction'],
    },
    { label: 'Planning', to: SPACE_ROUTES.team.planning, icon: CalendarClock, group: 'Organisation', roles: [] },
    { label: 'Finances', to: SPACE_ROUTES.team.finance, icon: Wallet, group: 'Gestion', roles: ['finance', 'direction'] },
    // Espace réel seulement (absent du prototype) : aucun rôle de démonstration.
    { label: 'Annonces', to: SPACE_ROUTES.team.announcements, icon: Megaphone, group: 'Gestion', roles: [] },
    { label: 'Messages signalés', to: SPACE_ROUTES.team.reportedMessages, icon: MessageSquareWarning, group: 'Gestion', roles: [] },
    { label: 'Comptes et accès', to: SPACE_ROUTES.team.accounts, icon: KeyRound, group: 'Administration', roles: [] },
    { label: 'Journal', to: SPACE_ROUTES.team.audit, icon: ScrollText, group: 'Administration', roles: [] },
    { label: 'Contenus du site', to: SPACE_ROUTES.team.site, icon: Globe, group: 'Administration', roles: [] },
    { label: 'Paramètres', to: SPACE_ROUTES.team.settings, icon: Settings, group: 'Administration', roles: [] },
  ],
}

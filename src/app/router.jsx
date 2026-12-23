import { createBrowserRouter } from 'react-router-dom'
import { PublicLayout } from '@/layouts/PublicLayout'
import HomePage from '@/pages/Home/HomePage'
import { RouteErrorPage } from '@/pages/Errors/RouteErrorPage'
import { env } from '@/config/env'
import { PageLoader } from '@/components/common/Loaders'

/** Chargement à la demande des pages secondaires (bundle initial plus léger). */
const page = (loader) => async () => {
  const module = await loader()
  return { Component: module.default }
}

/**
 * Écrans des espaces privés : [chemin, titre, page, relié à l'API].
 * - Prototype (VITE_USE_MOCK_DATA=true et VITE_ENABLE_DEMO_SPACES=true) : pages à données d'exemple.
 * - Espaces réels (VITE_USE_MOCK_DATA=false) : les écrans reliés à l'API utilisent la même page avec les
 *   données du serveur ; un écran pas encore relié affiche un écran d'attente, jamais de données d'exemple.
 */
const LEARNER_SCREENS = [
  [null, 'Tableau de bord', () => import('@/pages/Space/Learner/LearnerHomePage'), true],
  ['planning', 'Planning', () => import('@/pages/Space/Learner/LearnerPlanningPage'), true],
  ['formation', 'Ma formation', () => import('@/pages/Space/Learner/LearnerCoursePage'), true],
  ['devoirs', 'Devoirs', () => import('@/pages/Space/Learner/LearnerAssignmentsPage'), true],
  ['resultats', 'Résultats et présences', () => import('@/pages/Space/Learner/LearnerResultsPage'), true],
  ['paiements', 'Paiements', () => import('@/pages/Space/Learner/LearnerPaymentsPage'), true],
  ['attestation', 'Attestation', () => import('@/pages/Space/Learner/LearnerCertificatePage'), true],
]

const TRAINER_SCREENS = [
  [null, 'Tableau de bord', () => import('@/pages/Space/Trainer/TrainerHomePage'), true],
  ['promotions', 'Mes sessions', () => import('@/pages/Space/Trainer/TrainerPromotionsPage'), true],
  ['promotions/:id', 'Session', () => import('@/pages/Space/Trainer/TrainerPromotionPage'), true],
  ['seances', 'Séances et appel', () => import('@/pages/Space/Trainer/TrainerSessionsPage'), true],
  ['seances/:id', 'Appel', () => import('@/pages/Space/Trainer/TrainerRollCallPage'), true],
  ['corrections', 'Corrections', () => import('@/pages/Space/Trainer/TrainerGradingPage'), true],
  ['suivi', 'Suivi des apprenants', () => import('@/pages/Space/Trainer/TrainerFollowUpPage'), true],
  ['formations', 'Contenu des formations', () => import('@/pages/Space/Trainer/TrainerCoursesPage'), true],
  ['formations/:id', 'Contenu de la formation', () => import('@/pages/Space/Trainer/TrainerCoursePage'), true],
]

const TEAM_SCREENS = [
  [null, 'Tableau de bord', () => import('@/pages/Space/Team/TeamHomePage'), true],
  ['pilotage', 'Pilotage', () => import('@/pages/Space/Team/TeamSteeringPage'), true],
  ['demandes', 'Demandes', () => import('@/pages/Space/Team/TeamLeadsPage'), true],
  ['apprenants', 'Apprenants', () => import('@/pages/Space/Team/TeamLearnersPage'), true],
  ['apprenants/:id', 'Dossier apprenant', () => import('@/pages/Space/Team/TeamLearnerPage'), true],
  ['formations', 'Formations', () => import('@/pages/Space/Team/TeamCoursesPage'), true],
  ['formations/:id', 'Fiche formation', () => import('@/pages/Space/Team/TeamCoursePage'), true],
  ['sessions', 'Sessions', () => import('@/pages/Space/Team/TeamSessionsPage'), true],
  ['planning', 'Planning', () => import('@/pages/Space/Team/TeamPlanningPage'), true],
  ['finances', 'Finances', () => import('@/pages/Space/Team/TeamFinancePage'), true],
  ['suivi', 'Suivi et alertes', () => import('@/pages/Space/Team/TeamFollowUpPage'), true],
  ['attestations', 'Attestations', () => import('@/pages/Space/Team/TeamCertificatesPage'), true],
  ['annonces', 'Annonces', () => import('@/pages/Space/Team/TeamAnnouncementsPage'), true],
  ['messages-signales', 'Messages signalés', () => import('@/pages/Space/Team/TeamReportedMessagesPage'), true],
  ['comptes', 'Comptes et accès', () => import('@/pages/Space/Team/TeamAccountsPage'), true],
  ['journal', 'Journal', () => import('@/pages/Space/Team/TeamAuditPage'), true],
  ['parametres', 'Paramètres', () => import('@/pages/Space/Team/TeamSettingsPage'), true],
  ['site', 'Contenus du site', () => import('@/pages/Space/Team/TeamSitePage'), true],
]

const pendingScreen = (space, title) => async () => {
  const { default: PendingScreen } = await import('@/pages/Space/PendingScreen')
  return { Component: () => <PendingScreen space={space} title={title} /> }
}

/** « Mon profil », commun aux trois espaces (APP-003). */
const profileScreen = (space) => async () => {
  const { default: ProfilePage } = await import('@/pages/Space/ProfilePage')
  return { Component: () => <ProfilePage space={space} /> }
}

/** Messagerie apprenant–formateur (COM-006), commune aux deux espaces. */
const messagesScreen = (space) => async () => {
  const { default: MessagesPage } = await import('@/pages/Space/MessagesPage')
  return { Component: () => <MessagesPage space={space} /> }
}

function screenRoutes(space, screens) {
  return [
    ...screens.map(([path, title, loader, connected = false]) => ({
      ...(path ? { path } : { index: true }),
      lazy: env.liveSpaces && !connected ? pendingScreen(space, title) : page(loader),
    })),
    { path: 'profil', lazy: profileScreen(space) },
    ...(space === 'team' ? [] : [{ path: 'messages', lazy: messagesScreen(space) }]),
  ]
}

const spaceRoutes =
  env.demoSpaces || env.liveSpaces
    ? [
        {
          path: 'espace',
          errorElement: <RouteErrorPage />,
          hydrateFallbackElement: <PageLoader />,
          lazy: async () => ({ Component: (await import('@/layouts/SpaceLayout')).SpaceLayout }),
          children: [
            { index: true, element: null },
            { path: 'apprenant', children: screenRoutes('learner', LEARNER_SCREENS) },
            { path: 'formateur', children: screenRoutes('trainer', TRAINER_SCREENS) },
            { path: 'equipe', children: screenRoutes('team', TEAM_SCREENS) },
          ],
        },
      ]
    : []

/** Entrée « Se connecter » : connexion réelle, prototype, ou page d'attente. */
const loginPage = env.liveSpaces
  ? page(() => import('@/pages/Auth/LoginPage'))
  : env.demoSpaces
    ? page(() => import('@/pages/Auth/DemoLoginPage'))
    : page(() => import('@/pages/Auth/LoginPlaceholderPage'))

const setPasswordPage = (mode) => async () => {
  const { default: SetPasswordPage } = await import('@/pages/Auth/SetPasswordPage')
  return { Component: () => <SetPasswordPage mode={mode} /> }
}

/**
 * Connexion et mots de passe des espaces réels : pages pleine largeur, sans l'en-tête ni le pied du site
 * (AuthLayout). Le prototype et la page d'attente gardent la mise en page du site.
 */
const authRoutes = env.liveSpaces
  ? [
      {
        errorElement: <RouteErrorPage />,
        hydrateFallbackElement: <div className="min-h-screen bg-white" />,
        children: [
          { path: 'connexion', lazy: loginPage },
          { path: 'mot-de-passe/oublie', lazy: page(() => import('@/pages/Auth/ForgotPasswordPage')) },
          { path: 'mot-de-passe/reinitialiser', lazy: setPasswordPage('reset') },
          { path: 'mot-de-passe/definir', lazy: setPasswordPage('set') },
        ],
      },
    ]
  : []

export const router = createBrowserRouter([
  ...spaceRoutes,
  ...authRoutes,
  {
    element: <PublicLayout />,
    errorElement: <RouteErrorPage />,
    hydrateFallbackElement: <div className="min-h-screen bg-white" />,
    children: [
      { index: true, handle: { headerOnDark: true }, element: <HomePage /> },
      { path: 'a-propos', handle: { headerOnDark: true }, lazy: page(() => import('@/pages/About/AboutPage')) },
      { path: 'formations', handle: { headerOnDark: true }, lazy: page(() => import('@/pages/Courses/CoursesPage')) },
      { path: 'pedagogie', handle: { headerOnDark: true }, lazy: page(() => import('@/pages/Pedagogy/PedagogyPage')) },
      { path: 'admissions', handle: { headerOnDark: true }, lazy: page(() => import('@/pages/Admissions/AdmissionsPage')) },
      { path: 'faq', lazy: page(() => import('@/pages/Faq/FaqPage')) },
      { path: 'actualites', lazy: page(() => import('@/pages/News/NewsPage')) },
      { path: 'actualites/:slug', lazy: page(() => import('@/pages/News/NewsDetailPage')) },
      {
        path: 'verifier-attestation',
        handle: { hideFinalCta: true },
        lazy: page(() => import('@/pages/Certificates/VerifyCertificatePage')),
      },
      { path: 'formations/filiere/:slug', handle: { headerOnDark: true }, lazy: page(() => import('@/pages/Filiere/FilierePage')) },
      { path: 'formations/:slug', lazy: page(() => import('@/pages/CourseDetail/CourseDetailPage')) },
      {
        path: 'contact',
        handle: { hideFinalCta: true, headerOnDark: true },
        lazy: page(() => import('@/pages/Contact/ContactPage')),
      },
      {
        path: 'preinscription',
        handle: { hideFinalCta: true, headerOnDark: true },
        lazy: page(() => import('@/pages/PreRegistration/PreRegistrationPage')),
      },
      ...(env.liveSpaces ? [] : [{ path: 'connexion', handle: { hideFinalCta: true }, lazy: loginPage }]),
      { path: 'mentions-legales', lazy: page(() => import('@/pages/Legal/LegalNoticePage')) },
      { path: 'confidentialite', lazy: page(() => import('@/pages/Legal/PrivacyPage')) },
      { path: '*', lazy: page(() => import('@/pages/Errors/NotFoundPage')) },
    ],
  },
])

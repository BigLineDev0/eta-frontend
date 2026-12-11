import { createBrowserRouter } from 'react-router-dom'
import { PublicLayout } from '@/layouts/PublicLayout'
import HomePage from '@/pages/Home/HomePage'
import { RouteErrorPage } from '@/pages/Errors/RouteErrorPage'
import { env } from '@/config/env'

/** Chargement à la demande des pages secondaires (bundle initial plus léger). */
const page = (loader) => async () => {
  const module = await loader()
  return { Component: module.default }
}

/** Espaces privés (prototype à données d'exemple, désactivable avec VITE_ENABLE_DEMO_SPACES=false). */
const learnerPages = [
  { index: true, lazy: page(() => import('@/pages/Space/Learner/LearnerHomePage')) },
  { path: 'planning', lazy: page(() => import('@/pages/Space/Learner/LearnerPlanningPage')) },
  { path: 'formation', lazy: page(() => import('@/pages/Space/Learner/LearnerCoursePage')) },
  { path: 'devoirs', lazy: page(() => import('@/pages/Space/Learner/LearnerAssignmentsPage')) },
  { path: 'resultats', lazy: page(() => import('@/pages/Space/Learner/LearnerResultsPage')) },
  { path: 'paiements', lazy: page(() => import('@/pages/Space/Learner/LearnerPaymentsPage')) },
  { path: 'attestation', lazy: page(() => import('@/pages/Space/Learner/LearnerCertificatePage')) },
]

const trainerPages = [
  { index: true, lazy: page(() => import('@/pages/Space/Trainer/TrainerHomePage')) },
  { path: 'promotions', lazy: page(() => import('@/pages/Space/Trainer/TrainerPromotionsPage')) },
  { path: 'promotions/:id', lazy: page(() => import('@/pages/Space/Trainer/TrainerPromotionPage')) },
  { path: 'seances', lazy: page(() => import('@/pages/Space/Trainer/TrainerSessionsPage')) },
  { path: 'seances/:id', lazy: page(() => import('@/pages/Space/Trainer/TrainerRollCallPage')) },
  { path: 'corrections', lazy: page(() => import('@/pages/Space/Trainer/TrainerGradingPage')) },
  { path: 'suivi', lazy: page(() => import('@/pages/Space/Trainer/TrainerFollowUpPage')) },
]

const teamPages = [
  { index: true, lazy: page(() => import('@/pages/Space/Team/TeamHomePage')) },
  { path: 'pilotage', lazy: page(() => import('@/pages/Space/Team/TeamSteeringPage')) },
  { path: 'demandes', lazy: page(() => import('@/pages/Space/Team/TeamLeadsPage')) },
  { path: 'apprenants', lazy: page(() => import('@/pages/Space/Team/TeamLearnersPage')) },
  { path: 'apprenants/:id', lazy: page(() => import('@/pages/Space/Team/TeamLearnerPage')) },
  { path: 'sessions', lazy: page(() => import('@/pages/Space/Team/TeamSessionsPage')) },
  { path: 'finances', lazy: page(() => import('@/pages/Space/Team/TeamFinancePage')) },
  { path: 'suivi', lazy: page(() => import('@/pages/Space/Team/TeamFollowUpPage')) },
  { path: 'attestations', lazy: page(() => import('@/pages/Space/Team/TeamCertificatesPage')) },
]

const spaceRoutes = env.demoSpaces
  ? [
      {
        path: 'espace',
        errorElement: <RouteErrorPage />,
        hydrateFallbackElement: <div className="min-h-screen bg-surface" />,
        lazy: async () => ({ Component: (await import('@/layouts/SpaceLayout')).SpaceLayout }),
        children: [
          { index: true, element: null },
          { path: 'apprenant', children: learnerPages },
          { path: 'formateur', children: trainerPages },
          { path: 'equipe', children: teamPages },
        ],
      },
    ]
  : []

export const router = createBrowserRouter([
  ...spaceRoutes,
  {
    element: <PublicLayout />,
    errorElement: <RouteErrorPage />,
    hydrateFallbackElement: <div className="min-h-screen bg-white" />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'a-propos', handle: { headerOnDark: true }, lazy: page(() => import('@/pages/About/AboutPage')) },
      { path: 'formations', handle: { headerOnDark: true }, lazy: page(() => import('@/pages/Courses/CoursesPage')) },
      { path: 'pedagogie', handle: { headerOnDark: true }, lazy: page(() => import('@/pages/Pedagogy/PedagogyPage')) },
      { path: 'admissions', handle: { headerOnDark: true }, lazy: page(() => import('@/pages/Admissions/AdmissionsPage')) },
      { path: 'faq', lazy: page(() => import('@/pages/Faq/FaqPage')) },
      {
        path: 'verifier-attestation',
        handle: { hideFinalCta: true },
        lazy: page(() => import('@/pages/Certificates/VerifyCertificatePage')),
      },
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
      {
        path: 'connexion',
        handle: { hideFinalCta: true },
        lazy: env.demoSpaces ? page(() => import('@/pages/Auth/DemoLoginPage')) : page(() => import('@/pages/Auth/LoginPlaceholderPage')),
      },
      { path: 'mentions-legales', lazy: page(() => import('@/pages/Legal/LegalNoticePage')) },
      { path: 'confidentialite', lazy: page(() => import('@/pages/Legal/PrivacyPage')) },
      { path: '*', lazy: page(() => import('@/pages/Errors/NotFoundPage')) },
    ],
  },
])

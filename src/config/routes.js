/**
 * Chemins de l'application. Toujours passer par ces constantes
 * plutôt que d'écrire les URL en dur dans les composants.
 */
export const ROUTES = Object.freeze({
  home: '/',
  about: '/a-propos',
  courses: '/formations',
  courseDetail: (slug) => `/formations/${slug}`,
  filiere: (slug) => `/formations/filiere/${slug}`,
  pedagogy: '/pedagogie',
  admissions: '/admissions',
  faq: '/faq',
  certificateVerification: '/verifier-attestation',
  contact: '/contact',
  preRegistration: '/preinscription',
  login: '/connexion',
  passwordForgot: '/mot-de-passe/oublie',
  // Liens reçus par e-mail (backend : FRONTEND_PASSWORD_RESET_PATH et FRONTEND_SET_PASSWORD_PATH).
  passwordReset: '/mot-de-passe/reinitialiser',
  passwordSet: '/mot-de-passe/definir',
  legalNotice: '/mentions-legales',
  privacy: '/confidentialite',
  news: '/actualites',
  newsItem: (slug) => `/actualites/${slug}`,
})

/**
 * Espaces privés (prototype). Un espace par famille d'utilisateurs :
 * apprenant, formateur, équipe (gestion et pilotage, modules selon le rôle).
 */
export const SPACE_ROUTES = Object.freeze({
  root: '/espace',
  learner: {
    home: '/espace/apprenant',
    planning: '/espace/apprenant/planning',
    course: '/espace/apprenant/formation',
    assignments: '/espace/apprenant/devoirs',
    results: '/espace/apprenant/resultats',
    payments: '/espace/apprenant/paiements',
    certificate: '/espace/apprenant/attestation',
    messages: '/espace/apprenant/messages',
  },
  trainer: {
    home: '/espace/formateur',
    promotions: '/espace/formateur/promotions',
    promotion: (id) => `/espace/formateur/promotions/${id}`,
    sessions: '/espace/formateur/seances',
    rollCall: (id) => `/espace/formateur/seances/${id}`,
    grading: '/espace/formateur/corrections',
    followUp: '/espace/formateur/suivi',
    courses: '/espace/formateur/formations',
    course: (id) => `/espace/formateur/formations/${id}`,
    messages: '/espace/formateur/messages',
  },
  team: {
    home: '/espace/equipe',
    steering: '/espace/equipe/pilotage',
    leads: '/espace/equipe/demandes',
    learners: '/espace/equipe/apprenants',
    learner: (id) => `/espace/equipe/apprenants/${id}`,
    courses: '/espace/equipe/formations',
    course: (id) => `/espace/equipe/formations/${id}`,
    sessions: '/espace/equipe/sessions',
    planning: '/espace/equipe/planning',
    finance: '/espace/equipe/finances',
    followUp: '/espace/equipe/suivi',
    certificates: '/espace/equipe/attestations',
    announcements: '/espace/equipe/annonces',
    reportedMessages: '/espace/equipe/messages-signales',
    accounts: '/espace/equipe/comptes',
    audit: '/espace/equipe/journal',
    settings: '/espace/equipe/parametres',
    site: '/espace/equipe/site',
  },
})

/** Lien vers la préinscription avec une formation présélectionnée. */
export const preRegistrationFor = (courseSlug) =>
  courseSlug ? `${ROUTES.preRegistration}?formation=${encodeURIComponent(courseSlug)}` : ROUTES.preRegistration

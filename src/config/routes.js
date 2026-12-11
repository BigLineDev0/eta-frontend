/**
 * Chemins de l'application. Toujours passer par ces constantes
 * plutôt que d'écrire les URL en dur dans les composants.
 */
export const ROUTES = Object.freeze({
  home: '/',
  about: '/a-propos',
  courses: '/formations',
  courseDetail: (slug) => `/formations/${slug}`,
  pedagogy: '/pedagogie',
  admissions: '/admissions',
  faq: '/faq',
  certificateVerification: '/verifier-attestation',
  contact: '/contact',
  preRegistration: '/preinscription',
  login: '/connexion',
  legalNotice: '/mentions-legales',
  privacy: '/confidentialite',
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
  },
  trainer: {
    home: '/espace/formateur',
    promotions: '/espace/formateur/promotions',
    promotion: (id) => `/espace/formateur/promotions/${id}`,
    sessions: '/espace/formateur/seances',
    rollCall: (id) => `/espace/formateur/seances/${id}`,
    grading: '/espace/formateur/corrections',
    followUp: '/espace/formateur/suivi',
  },
  team: {
    home: '/espace/equipe',
    steering: '/espace/equipe/pilotage',
    leads: '/espace/equipe/demandes',
    learners: '/espace/equipe/apprenants',
    learner: (id) => `/espace/equipe/apprenants/${id}`,
    sessions: '/espace/equipe/sessions',
    finance: '/espace/equipe/finances',
    followUp: '/espace/equipe/suivi',
    certificates: '/espace/equipe/attestations',
  },
})

/** Lien vers la préinscription avec une formation présélectionnée. */
export const preRegistrationFor = (courseSlug) =>
  courseSlug ? `${ROUTES.preRegistration}?formation=${encodeURIComponent(courseSlug)}` : ROUTES.preRegistration

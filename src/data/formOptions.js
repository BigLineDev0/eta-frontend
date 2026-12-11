/**
 * Listes de choix des formulaires publics.
 * Les valeurs (`value`) sont stables et serviront de clés côté API.
 */

export const CONTACT_SUBJECTS = [
  { value: 'information', label: "Demande d'information sur une formation" },
  { value: 'admission', label: 'Admission et inscription' },
  { value: 'partnership', label: 'Partenariat' },
  { value: 'other', label: 'Autre demande' },
]

export const LEARNER_SITUATIONS = [
  { value: 'secondary_student', label: 'Élève du secondaire' },
  { value: 'university_student', label: 'Étudiant(e)' },
  { value: 'employee', label: 'Professionnel(le) en activité' },
  { value: 'career_change', label: 'En reconversion' },
  { value: 'job_seeker', label: "En recherche d'emploi" },
  { value: 'other', label: 'Autre situation' },
]

export const LEVELS = [
  { value: 'beginner', label: 'Débutant : je découvre le domaine' },
  { value: 'intermediate', label: 'Intermédiaire : j’ai déjà des bases' },
  { value: 'advanced', label: 'Avancé : je souhaite me perfectionner' },
]

/** Canal d'origine de la demande (cahier des charges, exigence ADM-001). */
export const ORIGIN_CHANNELS = [
  { value: 'word_of_mouth', label: 'Bouche-à-oreille' },
  { value: 'social_media', label: 'Réseaux sociaux' },
  { value: 'search_engine', label: 'Moteur de recherche' },
  { value: 'event', label: 'Événement ou salon' },
  { value: 'other', label: 'Autre' },
]

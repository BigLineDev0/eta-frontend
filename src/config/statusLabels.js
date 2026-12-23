/**
 * Libellés et tons d'affichage des statuts renvoyés par l'API (codes stables, voir API_DOCUMENTATION).
 * Les statuts sont calculés par le serveur : ce fichier ne sert qu'à les présenter.
 */

export const SEANCE_STATUSES = {
  planned: { label: 'Prévue', tone: 'info' },
  held: { label: 'Tenue', tone: 'neutral' },
  cancelled: { label: 'Annulée', tone: 'neutral' },
  postponed: { label: 'Reportée', tone: 'neutral' },
}

export const ATTENDANCE_STATUSES = {
  present: { label: 'Présent', tone: 'success' },
  late: { label: 'Retard', tone: 'warning' },
  excused: { label: 'Absence justifiée', tone: 'neutral' },
  absent: { label: 'Absent', tone: 'danger' },
}

export const ASSIGNMENT_KINDS = {
  quiz: 'Quiz',
  exercise: 'Exercice',
  homework: 'Devoir',
  project: 'Projet',
  final: 'Évaluation finale',
}

/** État d'un devoir pour l'apprenant (`work_status`). */
export const WORK_STATUSES = {
  todo: { label: 'À rendre', tone: 'info' },
  missing: { label: 'Non rendu', tone: 'danger' },
  submitted: { label: 'Rendu, en correction', tone: 'accent' },
  graded: { label: 'Corrigé', tone: 'success' },
}

export const INSTALLMENT_STATUSES = {
  paid: { label: 'Réglée', tone: 'success' },
  partial: { label: 'Partiellement réglée', tone: 'warning' },
  overdue: { label: 'En retard', tone: 'danger' },
  due_soon: { label: 'À régler bientôt', tone: 'warning' },
  upcoming: { label: 'À venir', tone: 'neutral' },
  waived: { label: 'Remise', tone: 'neutral' },
}

/** Avancement d'un module de la session → état de `ModuleTrack`. */
export const MODULE_TRACK_STATES = { done: 'done', in_progress: 'current', planned: 'upcoming' }

export const RESOURCE_KINDS = { document: 'Document', link: 'Lien', video: 'Vidéo', exercise: 'Exercice' }

/* ---------- Espace formateur ---------- */

export const COHORT_STATUSES = {
  active: { label: 'En cours', tone: 'info' },
  closed: { label: 'Clôturée', tone: 'neutral' },
  archived: { label: 'Archivée', tone: 'neutral' },
}

/** Avancement d'un module, choisi par le formateur (`PATCH cohorts/{id}/modules/{module}/`). */
export const MODULE_PROGRESS = {
  planned: 'À venir',
  in_progress: 'En cours',
  done: 'Terminé',
}

/** Statut de participation d'une inscription, dérivé par le serveur de l'alerte ouverte. */
export const PARTICIPATION_STATUSES = {
  normal: { label: 'Régulier', tone: 'success' },
  watch: { label: 'À surveiller', tone: 'warning' },
  alert: { label: 'À suivre', tone: 'danger' },
  support: { label: 'Accompagné', tone: 'info' },
  stabilized: { label: 'Stabilisé', tone: 'success' },
  interruption_to_confirm: { label: 'Interruption à confirmer', tone: 'danger' },
  dropout_confirmed: { label: 'Abandon confirmé', tone: 'neutral' },
}

export const ENROLLMENT_STATUSES = {
  pending: { label: 'Inscription à confirmer', tone: 'warning' },
  cancelled: { label: 'Inscription annulée', tone: 'neutral' },
  confirmed: { label: 'Inscrit', tone: 'success' },
  suspended: { label: 'Suspendu', tone: 'warning' },
  completed: { label: 'Parcours terminé', tone: 'neutral' },
  withdrawn: { label: 'Interruption confirmée', tone: 'neutral' },
}

/** Niveaux de la grille d'évaluation (PED-010). */
export const RUBRIC_LEVELS = [
  { value: 'insufficient', label: 'Insuffisant' },
  { value: 'developing', label: 'En cours d’acquisition' },
  { value: 'acquired', label: 'Acquis' },
  { value: 'mastered', label: 'Maîtrisé' },
]

/** États d'une alerte de suivi (CDC §10.3) : aucun n'est une conclusion automatique. */
export const ALERT_STATES = {
  watch: { label: 'À surveiller', tone: 'warning' },
  to_handle: { label: 'Alerte à traiter', tone: 'danger' },
  support: { label: 'Accompagnement en cours', tone: 'info' },
  stabilized: { label: 'Situation stabilisée', tone: 'success' },
  interruption_to_confirm: { label: 'Interruption à confirmer', tone: 'danger' },
  dropout_confirmed: { label: 'Abandon confirmé', tone: 'neutral' },
  closed_no_action: { label: 'Clôturée sans suite', tone: 'neutral' },
}

export const ALERT_ORIGINS = {
  rule: 'Règle de suivi',
  trainer_report: 'Signalement du formateur',
  staff: 'Équipe pédagogique',
}

/** Signaux qu'un formateur peut cocher dans un signalement. */
export const REPORTED_SIGNALS = [
  { value: 'repeated_absences', label: 'Absences répétées' },
  { value: 'frequent_lateness', label: 'Retards fréquents' },
  { value: 'missing_work', label: 'Travaux non rendus' },
  { value: 'results_decline', label: 'Résultats en recul' },
  { value: 'participation_drop', label: 'Baisse de participation' },
  { value: 'unanswered_help', label: 'Demandes d’aide non traitées' },
]

/** Avis du formateur sur une alerte (DEC-004) : une contestation ne clôt pas l'alerte. */
export const TRAINER_OPINIONS = [
  { value: 'confirm', label: 'Je confirme la situation' },
  { value: 'nuance', label: 'Je nuance' },
  { value: 'contest', label: 'Je conteste' },
]

export const ALERT_EVENT_KINDS = {
  signal: 'Signalement',
  trainer_opinion: 'Avis du formateur',
  contact_attempt: 'Tentative de contact',
  note: 'Observation',
  state_change: 'Changement d’état',
  owner_change: 'Responsable désigné',
  reason_recorded: 'Motif consigné',
}

/* ---------- Espace équipe ---------- */

/** Statuts d'une demande d'admission (ADM-003). Une demande acceptée n'est pas encore une inscription. */
export const LEAD_STATUSES = {
  new: { label: 'Nouvelle', tone: 'info' },
  to_contact: { label: 'À contacter', tone: 'warning' },
  in_discussion: { label: 'En échange', tone: 'accent' },
  pre_registered: { label: 'Préinscrite', tone: 'accent' },
  accepted: { label: 'Acceptée', tone: 'success' },
  waiting: { label: 'En attente', tone: 'warning' },
  refused: { label: 'Refusée', tone: 'neutral' },
  cancelled: { label: 'Annulée', tone: 'neutral' },
  converted: { label: 'Convertie en inscription', tone: 'success' },
}

/** Changements de statut proposés à la main (le serveur vérifie la transition). */
export const LEAD_MANUAL_TRANSITIONS = {
  new: ['to_contact'],
  to_contact: ['in_discussion'],
  in_discussion: ['pre_registered', 'to_contact'],
  waiting: ['pre_registered'],
}
export const LEAD_CANCELLABLE = ['new', 'to_contact', 'in_discussion', 'pre_registered']
// Depuis le 22/12/2026, les étapes de suivi sont facultatives : toute demande ouverte peut être décidée.
export const LEAD_DECIDABLE = ['new', 'to_contact', 'in_discussion', 'pre_registered', 'waiting']
/** « Accepter et inscrire » : demande ouverte ou déjà acceptée. */
export const LEAD_ENROLLABLE = [...LEAD_DECIDABLE, 'accepted']

export const LEAD_DECISIONS = [
  { value: 'accepted', label: 'Accepter la candidature' },
  { value: 'waiting', label: 'Mettre en attente' },
  { value: 'refused', label: 'Refuser' },
]

export const ORIGIN_CHANNELS = {
  website: 'Site web',
  whatsapp: 'WhatsApp',
  social_media: 'Réseaux sociaux',
  phone: 'Téléphone',
  word_of_mouth: 'Bouche-à-oreille',
  search_engine: 'Moteur de recherche',
  event: 'Événement ou salon',
  walk_in: 'Visite sur place',
  other: 'Autre',
}

export const LEAD_ACTIVITY_KINDS = {
  call: 'Appel',
  whatsapp: 'WhatsApp',
  sms: 'SMS',
  email: 'E-mail',
  meeting: 'Rendez-vous',
  note: 'Note',
  status_change: 'Changement de statut',
  assignment: 'Attribution',
}
/** Échanges qu'un conseiller peut consigner. */
export const LEAD_EXCHANGE_KINDS = ['call', 'whatsapp', 'sms', 'email', 'meeting', 'note']

export const LEARNER_SITUATIONS = {
  secondary_student: 'Élève du secondaire',
  university_student: 'Étudiant(e)',
  employee: 'Professionnel(le) en activité',
  career_change: 'En reconversion',
  job_seeker: 'En recherche d’emploi',
  other: 'Autre situation',
}
export const LEARNER_LEVELS = { beginner: 'Débutant', intermediate: 'Intermédiaire', advanced: 'Avancé' }

export const SESSION_STATUSES = {
  draft: { label: 'Brouillon', tone: 'neutral' },
  // Publiée : les préinscriptions s'ouvrent et se ferment à part (`registration_open`).
  published: { label: 'Publiée', tone: 'accent' },
  suspended: { label: 'Suspendue', tone: 'warning' },
  in_progress: { label: 'En cours', tone: 'info' },
  closed: { label: 'Terminée', tone: 'neutral' },
  archived: { label: 'Archivée', tone: 'neutral' },
}
export const DELIVERY_MODES = { presentiel: 'Présentiel', 'en-ligne': 'En ligne', hybride: 'Hybride' }

/** Formats du catalogue (brochure 2026-2027), dans l'ordre de la brochure. Valeurs fixées par le serveur. */
export const COURSE_FORMATS = {
  module: 'Module de compétence',
  initiation: 'Initiation',
  professional: 'Formation professionnelle',
  specialized: 'Formation spécialisée',
  advanced: 'Parcours approfondi',
}

/** Niveaux d'entrée d'une formation. Valeurs fixées par le serveur. */
export const COURSE_LEVELS = {
  beginner_complete: 'Débutant complet',
  beginner: 'Débutant',
  beginner_intermediate: 'Débutant à intermédiaire',
  intermediate: 'Intermédiaire',
  intermediate_advanced: 'Intermédiaire à avancé',
  advanced: 'Avancé',
  beginner_advanced: 'Débutant à avancé',
}

/** Code d'une formation : lettres et chiffres, segments séparés par des tirets (DW, ETA-WEB-I01). */
export const COURSE_CODE = /^[A-Z0-9]+(-[A-Z0-9]+)*$/

/** Publication d'une formation (FOR-010) : seule « Publiée » est visible sur le site. */
export const COURSE_STATUSES = {
  draft: { label: 'Brouillon', tone: 'neutral' },
  in_review: { label: 'En relecture', tone: 'warning' },
  published: { label: 'Publiée', tone: 'success' },
  suspended: { label: 'Suspendue', tone: 'warning' },
  archived: { label: 'Archivée', tone: 'neutral' },
}

export const PROPOSAL_STATUSES = {
  pending: { label: 'À relire', tone: 'warning' },
  accepted: { label: 'Acceptée', tone: 'success' },
  rejected: { label: 'Refusée', tone: 'danger' },
  withdrawn: { label: 'Retirée', tone: 'neutral' },
}

export const TRAINER_ROLES = { lead: 'Formateur principal', assistant: 'Formateur assistant' }

export const WEEKDAYS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche']

export const PAYMENT_STATUSES = {
  pending_verification: { label: 'À vérifier', tone: 'warning' },
  validated: { label: 'Validé', tone: 'success' },
  cancelled: { label: 'Annulé', tone: 'neutral' },
}

/** Mesures d'accompagnement (DEC-007). */
export const ALERT_ACTION_TYPES = [
  { value: 'meeting', label: 'Entretien' },
  { value: 'tutoring', label: 'Soutien pédagogique' },
  { value: 'schedule_adjustment', label: 'Adaptation d’horaire' },
  { value: 'payment_plan', label: 'Aménagement de l’échéancier' },
  { value: 'other', label: 'Autre mesure' },
]
export const ALERT_ACTION_STATUSES = {
  planned: { label: 'Prévue', tone: 'info' },
  done: { label: 'Réalisée', tone: 'success' },
  cancelled: { label: 'Annulée', tone: 'neutral' },
}

export const CONTACT_CHANNELS = [
  { value: 'call', label: 'Appel' },
  { value: 'whatsapp', label: 'WhatsApp' },
  { value: 'sms', label: 'SMS' },
  { value: 'email', label: 'E-mail' },
  { value: 'in_person', label: 'En personne' },
]
export const CONTACT_RESULTS = [
  { value: 'reached', label: 'Apprenant joint' },
  { value: 'not_reached', label: 'Apprenant non joint' },
]

/** Catégories de motif d'abandon (CDC §10.5) : des catégories de collecte, pas des causes mesurées. */
export const DROPOUT_REASONS = [
  { value: 'financial', label: 'Difficulté financière' },
  { value: 'lack_of_time', label: 'Manque de temps' },
  { value: 'schedule', label: 'Horaires incompatibles' },
  { value: 'understanding', label: 'Difficulté de compréhension' },
  { value: 'motivation', label: 'Manque de motivation' },
  { value: 'personal', label: 'Problème personnel' },
  { value: 'connectivity', label: 'Difficulté de connexion' },
  { value: 'expectations', label: 'Attentes non satisfaites' },
  { value: 'pedagogy', label: 'Difficulté pédagogique' },
  { value: 'insufficient_support', label: 'Accompagnement insuffisant' },
  { value: 'project_change', label: 'Changement de projet' },
  { value: 'other', label: 'Autre' },
  { value: 'not_disclosed', label: 'Motif non communiqué' },
]

/** État d'un apprenant face à l'attestation (calculé par le serveur). */
export const ELIGIBILITY_STATES = {
  issued: { label: 'Délivrée', tone: 'success' },
  revoked: { label: 'Révoquée', tone: 'neutral' },
  eligible: { label: 'Critères remplis, à valider', tone: 'accent' },
  payment_due: { label: 'Frais de formation à solder', tone: 'warning' },
  incomplete: { label: 'Critères non remplis', tone: 'warning' },
  interrupted: { label: 'Parcours interrompu', tone: 'neutral' },
}

export const labelOf = (map, code) => map[code] ?? { label: code ?? '—', tone: 'neutral' }

/** Pièces d'une candidature ou d'un dossier apprenant. */
export const DOCUMENT_KINDS = {
  identity: 'Pièce d’identité',
  diploma: 'Diplôme ou relevé de notes',
  agreement: 'Convention ou engagement',
  authorization: 'Autorisation du responsable légal',
  other: 'Autre document',
}

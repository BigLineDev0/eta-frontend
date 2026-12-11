import { ROUTES } from './routes'

/**
 * Identité et informations institutionnelles.
 *
 * Les coordonnées sont publiées partout (header, footer, contact, pages légales).
 * Une valeur `null` n'est simplement pas affichée.
 */
export const SITE = Object.freeze({
  name: 'ELITE TECH ACADEMY',
  shortName: 'ETA',
  tagline: "Former l'élite technologique de demain",
  secondaryTagline: 'Maîtrisez les compétences du futur',
  description:
    'Académie de formation informatique et technologique : formations professionnelles, cours de renforcement, initiations au numérique et accompagnement pédagogique.',
  foundedYear: 2022,
  country: 'Sénégal',
})

export const CONTACT = Object.freeze({
  address: 'Mbour, Cheikh Mbaba Sow',
  phone: '+221 78 475 16 39',
  email: 'elitetechacademy@gmail.com',
  openingHours: '16h - 19h',
})

/**
 * Réseaux sociaux : seuls les comptes avec une `url` sont affichés (icônes : SocialIcon).
 * Renseigner l'adresse complète du compte, ex. 'https://www.facebook.com/…'.
 */
export const SOCIAL_LINKS = Object.freeze([
  { id: 'facebook', label: 'Facebook', url: null },
  { id: 'instagram', label: 'Instagram', url: null },
  { id: 'whatsapp', label: 'WhatsApp', url: null },
  { id: 'youtube', label: 'YouTube', url: null },
])

/**
 * Menu principal. `mobileOnly` : masqué dans la barre desktop (le logo ramène déjà à l'accueil)
 * pour laisser respirer les autres entrées dès 900 px.
 */
export const MAIN_NAV = Object.freeze([
  { label: 'Accueil', to: ROUTES.home, end: true, mobileOnly: true },
  { label: 'Formations', to: ROUTES.courses },
  { label: 'Pédagogie', to: ROUTES.pedagogy },
  { label: 'Admissions', to: ROUTES.admissions },
  { label: 'À propos', to: ROUTES.about },
  { label: 'Contact', to: ROUTES.contact },
])

/** Liens utiles complémentaires (pied de page). */
export const HELP_NAV = Object.freeze([
  { label: 'Préinscription', to: ROUTES.preRegistration },
  { label: 'Questions fréquentes', to: ROUTES.faq },
  { label: 'Vérifier une attestation', to: ROUTES.certificateVerification },
])

export const LEGAL_NAV = Object.freeze([
  { label: 'Mentions légales', to: ROUTES.legalNotice },
  { label: 'Politique de confidentialité', to: ROUTES.privacy },
])

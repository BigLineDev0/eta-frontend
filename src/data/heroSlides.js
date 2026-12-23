import { ROUTES } from '@/config/routes'
import bannerAdmissions from '@/assets/images/photos/banniere-admissions.webp'
import heroAccompagnement from '@/assets/images/photos/hero-accompagnement.webp'
import heroApprenanteClasse from '@/assets/images/photos/hero-apprenante-classe.webp'
import heroGroupeProjet from '@/assets/images/photos/hero-groupe-projet.webp'

/**
 * Diaporama de l'accueil par défaut : affiché tant que l'administration n'a publié aucune diapositive
 * dans « Contenus du site » (et en mode données locales). Textes validés dans le brief.
 * Visuels fournis par ELITE TECH ACADEMY (recadrés depuis les planches de l'académie).
 *
 * Forme commune aux diapositives par défaut et à celles de l'API :
 * { id, kind: 'standard' | 'applications', eyebrow, title, text, image: { src, alt, position },
 *   primary: { label, to } | null, secondary: { label, to } | null, card: { eyebrow, title } | null }
 * Une diapositive « applications » reçoit son bouton et sa ligne d'état des sessions ouvertes.
 */
export const HERO_SLIDES = [
  {
    id: 'slide-applications',
    kind: 'applications',
    eyebrow: 'Candidatures',
    title: 'Préinscriptions aux prochaines sessions',
    text: 'Choisissez votre formation parmi nos six filières et réservez votre place.',
    primary: null,
    secondary: { label: 'Nos formations', to: '#formations' },
    image: { src: bannerAdmissions, alt: 'Accueil des candidats à l’académie', position: 'center' },
    card: { eyebrow: 'Votre avenir commence ici', title: 'Formez-vous au numérique.' },
  },
  {
    id: 'slide-skills',
    kind: 'standard',
    eyebrow: 'Académie de formation technologique',
    title: 'Construisez les compétences qui façonneront votre avenir numérique.',
    text: 'Développez votre potentiel grâce à des formations pratiques en informatique et technologies numériques.',
    primary: { label: 'Découvrir nos formations', to: ROUTES.courses },
    secondary: { label: "Rejoindre l'académie", to: ROUTES.preRegistration },
    image: {
      src: heroApprenanteClasse,
      alt: 'Apprenante souriante devant son ordinateur portable, en salle de formation',
      position: 'center',
    },
    card: { eyebrow: 'Apprentissage pratique', title: 'Exercices et projets concrets' },
  },
  {
    id: 'slide-practice',
    kind: 'standard',
    eyebrow: 'Apprendre · Expérimenter · Progresser',
    title: 'Des compétences concrètes pour relever les défis du numérique.',
    text: 'Apprenez à travers des activités pratiques et des projets qui donnent du sens à votre parcours.',
    primary: { label: 'Explorer les formations', to: ROUTES.courses },
    secondary: null,
    image: {
      src: heroGroupeProjet,
      alt: 'Apprenants travaillant côte à côte sur leurs ordinateurs portables',
      position: 'center 30%',
    },
    card: { eyebrow: 'Travail en équipe', title: 'Des projets menés ensemble' },
  },
  {
    id: 'slide-support',
    kind: 'standard',
    eyebrow: 'Un parcours · Un accompagnement',
    title: 'Chaque talent mérite un cadre pour aller plus loin.',
    text: "Bénéficiez d'un accompagnement pédagogique et d'un environnement propice à votre progression.",
    primary: { label: "Découvrir l'académie", to: ROUTES.about },
    secondary: null,
    image: {
      src: heroAccompagnement,
      alt: 'Conseiller pédagogique souriant, casque micro, devant son ordinateur',
      position: 'center 15%',
    },
    card: { eyebrow: 'Accompagnement', title: 'Un suivi tout au long du parcours' },
  },
]

/** Photos de l'académie utilisées pour une diapositive de l'API envoyée sans photo (selon son rang). */
export const HERO_FALLBACK_IMAGES = [heroApprenanteClasse, heroGroupeProjet, heroAccompagnement, bannerAdmissions]

/** Cadrage choisi dans l'administration → `object-position`. */
export const HERO_FOCUS = { center: 'center', top: 'center top', bottom: 'center bottom', left: 'left center', right: 'right center' }

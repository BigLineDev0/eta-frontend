import { ROUTES } from '@/config/routes'
import heroAccompagnement from '@/assets/images/photos/hero-accompagnement.webp'
import heroApprenanteClasse from '@/assets/images/photos/hero-apprenante-classe.webp'
import heroGroupeProjet from '@/assets/images/photos/hero-groupe-projet.webp'

/**
 * Slides du héro de la page d'accueil (textes validés dans le brief).
 * Visuels fournis par ELITE TECH ACADEMY (recadrés depuis les planches de l'académie).
 */
export const HERO_SLIDES = [
  {
    id: 'slide-skills',
    eyebrow: 'Académie de formation technologique',
    title: 'Construisez les compétences qui façonneront votre avenir numérique.',
    text: 'Développez votre potentiel grâce à des formations pratiques en informatique et technologies numériques.',
    actions: [
      { label: 'Découvrir nos formations', to: ROUTES.courses, variant: 'primary' },
      { label: "Rejoindre l'académie", to: ROUTES.preRegistration, variant: 'secondary' },
    ],
    image: {
      src: heroApprenanteClasse,
      alt: 'Apprenante souriante devant son ordinateur portable, en salle de formation',
    },
    highlight: { icon: 'laptop', title: 'Apprentissage pratique', text: 'Exercices et projets concrets' },
  },
  {
    id: 'slide-practice',
    eyebrow: 'Apprendre · Expérimenter · Progresser',
    title: 'Des compétences concrètes pour relever les défis du numérique.',
    text: 'Apprenez à travers des activités pratiques et des projets qui donnent du sens à votre parcours.',
    actions: [{ label: 'Explorer les formations', to: ROUTES.courses, variant: 'primary' }],
    image: {
      src: heroGroupeProjet,
      alt: 'Apprenants travaillant côte à côte sur leurs ordinateurs portables',
      position: 'center 30%',
    },
    highlight: { icon: 'users', title: 'Travail en équipe', text: 'Des projets menés ensemble' },
  },
  {
    id: 'slide-support',
    eyebrow: 'Un parcours · Un accompagnement',
    title: 'Chaque talent mérite un cadre pour aller plus loin.',
    text: "Bénéficiez d'un accompagnement pédagogique et d'un environnement propice à votre progression.",
    actions: [{ label: "Découvrir l'académie", to: ROUTES.about, variant: 'primary' }],
    image: {
      src: heroAccompagnement,
      alt: 'Conseiller pédagogique souriant, casque micro, devant son ordinateur',
      position: 'center 15%',
    },
    highlight: { icon: 'handHeart', title: 'Accompagnement', text: 'Un suivi tout au long du parcours' },
  },
]

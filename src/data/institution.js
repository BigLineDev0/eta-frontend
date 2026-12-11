import posterPresentation from '@/assets/images/photos/poster-presentation.webp'

/**
 * Contenus institutionnels (accueil et page À propos).
 *
 * Sources : brief du projet (mission, valeurs, textes de sections),
 * charte graphique §14 (vision et promesse),
 * cahier des charges §2 (historique, publics, modalités).
 */

export const MISSION = {
  title: 'Notre mission',
  text: 'Former les talents numériques de demain à travers des formations professionnelles, des cours de renforcement, des initiations au numérique et un accompagnement pédagogique.',
}

export const VISION = {
  title: 'Notre vision',
  text: 'Développer une académie reconnue pour la qualité de son accompagnement, la pertinence de ses formations et la progression de ses apprenants.',
}

export const APPROACH = {
  title: 'Notre approche',
  text: 'Apprendre avec méthode, pratiquer avec confiance et progresser vers des compétences utiles, en présentiel, à distance ou en format hybride.',
}

export const VALUES = [
  { id: 'excellence', icon: 'award', title: 'Excellence', text: 'Viser un haut niveau d’exigence dans chaque parcours.' },
  { id: 'rigueur', icon: 'target', title: 'Rigueur', text: 'Structurer l’apprentissage avec méthode et précision.' },
  { id: 'maitrise', icon: 'layers', title: 'Maîtrise technique', text: 'Comprendre les outils en profondeur, pas seulement les utiliser.' },
  {
    id: 'accompagnement',
    icon: 'handHeart',
    title: 'Accompagnement',
    text: 'Suivre chaque apprenant et intervenir tôt en cas de difficulté.',
  },
  {
    id: 'innovation',
    icon: 'lightbulb',
    title: 'Innovation utile',
    text: 'Adopter les technologies qui servent réellement les apprenants.',
  },
  { id: 'pratique', icon: 'laptop', title: 'Apprentissage par la pratique', text: 'Exercices, cas concrets et projets à chaque étape.' },
  { id: 'confiance', icon: 'shield', title: 'Confiance', text: 'Une relation transparente avec les apprenants et leurs familles.' },
]

/** Section « Notre engagement » de la page d'accueil. */
export const ENGAGEMENT = {
  eyebrow: 'Notre engagement',
  title: 'Former aujourd’hui les compétences qui construiront demain.',
  paragraphs: [
    "Le numérique transforme les métiers, les études et l'entrepreneuriat. ELITE TECH ACADEMY accompagne celles et ceux qui veulent y prendre leur place, avec des formations exigeantes, accessibles et tournées vers la pratique.",
    'Chaque parcours associe un apprentissage structuré, des mises en situation concrètes et un suivi attentif de la progression, pour que chaque compétence acquise soit une compétence maîtrisée.',
  ],
  pillars: [
    { icon: 'laptop', title: 'La pratique au centre', text: 'Exercices, cas concrets et projets à chaque étape du parcours.' },
    {
      icon: 'handHeart',
      title: 'Un suivi attentif',
      text: 'Des formateurs disponibles et une attention portée à la progression de chacun.',
    },
    {
      icon: 'monitorSmartphone',
      title: 'Des formats adaptés',
      text: 'Présentiel, en ligne ou hybride, selon la formation et vos contraintes.',
    },
  ],
}

/** Section « Qui sommes-nous ? » de la page d'accueil. */
export const ABOUT_PREVIEW = {
  eyebrow: 'Qui sommes-nous ?',
  title: 'Une académie engagée dans la formation des talents technologiques.',
  intro:
    "Depuis 2022, notre équipe de formateurs et de développeurs accompagne étudiants, débutants, professionnels et personnes en reconversion dans l'acquisition de compétences numériques solides.",
  points: [MISSION, VISION, APPROACH],
  video: {
    // Renseigner l'identifiant YouTube de la vidéo de présentation pour l'activer.
    youtubeId: null,
    title: 'Présentation de ELITE TECH ACADEMY',
    poster: {
      src: posterPresentation,
      alt: 'Conseillère souriante, casque micro, à l’écoute',
      position: 'left center',
    },
  },
}

/** Historique (cahier des charges §2.1). */
export const HISTORY = {
  eyebrow: 'Notre histoire',
  title: 'Une équipe de passionnés, une ambition qui grandit.',
  paragraphs: [
    "L'initiative est née en 2022, portée par une équipe de passionnés et de développeurs réunis autour de formations et de cours de renforcement en informatique, d'abord sous le nom Groupe Codeur.",
    "Elle se structure aujourd'hui sous le nom ELITE TECH ACADEMY, avec une ambition claire : professionnaliser l'accompagnement des apprenants et faire de chaque parcours une réussite durable.",
  ],
  milestones: [
    {
      period: '2022',
      title: 'Naissance de Groupe Codeur',
      text: 'Une équipe de développeurs lance ses premières formations et ses cours de renforcement en informatique.',
    },
    {
      period: 'Aujourd’hui',
      title: 'ELITE TECH ACADEMY',
      text: 'Une académie structurée : des parcours professionnels, un suivi pédagogique attentif et des formats en présentiel, en ligne ou hybride.',
      current: true,
    },
    {
      period: 'Notre cap',
      title: 'Une académie de référence',
      text: VISION.text,
    },
  ],
}

/** Publics accueillis (cahier des charges §2.1). */
export const AUDIENCES = [
  'Étudiants universitaires',
  'Débutants',
  'Jeunes souhaitant devenir développeurs',
  'Professionnels',
  'Personnes en reconversion',
  'Élèves du secondaire',
]

/** Étapes après une préinscription (cahier des charges §8.1, parcours A). */
export const ADMISSION_STEPS = [
  { title: 'Votre demande est enregistrée', text: 'Elle est transmise à l’équipe chargée des admissions.' },
  { title: 'Nous vous contactons', text: 'Un membre de l’équipe échange avec vous sur votre projet et vos disponibilités.' },
  { title: 'Votre dossier est examiné', text: 'L’académie confirme l’admission et vous communique les conditions.' },
  { title: 'Vous rejoignez votre promotion', text: 'Vous recevez votre planning et les informations d’intégration.' },
]

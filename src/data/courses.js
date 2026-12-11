import formationDevWeb from '@/assets/images/photos/formation-dev-web.webp'
import formationInfographie from '@/assets/images/photos/formation-infographie.webp'
import formationInformatique from '@/assets/images/photos/formation-informatique.webp'
import formationInitiation from '@/assets/images/photos/formation-initiation.webp'
import formationRenforcement from '@/assets/images/photos/formation-renforcement.webp'

/**
 * Catalogue des formations (données locales, remplacées par l'API en phase 3).
 *
 * Sources (cahier des charges §2.2) : types d'offres, durée habituelle de 3 à 4 mois,
 * modalités présentiel / en ligne / hybride, tarifs de référence en vigueur.
 *
 * Forme attendue de l'API (phase 3) : la même, en camelCase côté frontend
 * (un adaptateur convertira le snake_case de Django si nécessaire).
 *
 * image.src : visuel fourni par l'académie ; null affiche un emplacement « Photo à fournir ».
 */

export const COURSE_CATEGORIES = [
  { id: 'formation-professionnelle', label: 'Formation professionnelle' },
  { id: 'renforcement', label: 'Cours de renforcement' },
  { id: 'initiation', label: 'Initiation au numérique' },
]

export const DELIVERY_MODES = [
  { id: 'presentiel', label: 'Présentiel' },
  { id: 'en-ligne', label: 'En ligne' },
  { id: 'hybride', label: 'Hybride' },
]

/** Tarifs de référence des formations professionnelles (cahier des charges, FIN-002). */
const PROFESSIONAL_PRICING = {
  registrationFee: 10000,
  monthlyFee: 7500,
}

export const COURSES = [
  {
    id: 'crs-web',
    slug: 'developpement-web',
    title: 'Développement Web',
    category: 'formation-professionnelle',
    icon: 'code',
    featured: true,
    summary: 'Concevez des sites et applications web modernes, de la maquette à la mise en ligne, en pratiquant sur des projets concrets.',
    description:
      'Une formation pratique pour apprendre à construire des interfaces web accessibles et responsives, comprendre la logique de programmation et adopter les outils du développeur professionnel. Chaque notion est mise en application dans un projet.',
    duration: '3 à 4 mois',
    deliveryModes: ['presentiel', 'en-ligne', 'hybride'],
    level: 'Débutant à intermédiaire',
    audience: [
      'Étudiants souhaitant devenir développeurs',
      'Personnes en reconversion vers les métiers du numérique',
      'Professionnels voulant créer ou maintenir un site web',
    ],
    prerequisites: ["Être à l'aise avec l'utilisation d'un ordinateur", 'Disposer d’un ordinateur personnel (recommandé)'],
    objectives: [
      'Structurer et mettre en forme des pages web avec HTML et CSS',
      'Rendre une interface responsive, du mobile au grand écran',
      'Programmer des interactions avec JavaScript',
      'Versionner son code et collaborer avec Git',
      'Réaliser et présenter un projet web complet',
    ],
    program: [
      {
        title: 'Fondamentaux du web',
        topics: ['Fonctionnement d’internet et du navigateur', 'HTML sémantique', 'CSS : sélecteurs, boîte, typographie'],
      },
      { title: 'Mise en page responsive', topics: ['Flexbox et Grid', 'Approche mobile first', 'Accessibilité de base'] },
      {
        title: 'Programmation JavaScript',
        topics: ['Variables, conditions, boucles, fonctions', 'Manipulation du DOM', 'Consommer une API'],
      },
      { title: 'Outils du développeur', topics: ['Terminal', 'Git et GitHub', 'Débogage dans le navigateur'] },
      { title: 'Introduction à un framework', topics: ['Composants et état', 'Routage', 'Bonnes pratiques de structure'] },
      { title: 'Projet de fin de parcours', topics: ['Cadrage et maquette', 'Développement accompagné', 'Présentation du projet'] },
    ],
    pricing: PROFESSIONAL_PRICING,
    image: {
      src: formationDevWeb,
      alt: 'Apprenant casque sur les oreilles, codant devant un écran rempli de code',
    },
  },
  {
    id: 'crs-it',
    slug: 'informatique-outils-numeriques',
    title: 'Informatique et outils numériques',
    category: 'formation-professionnelle',
    icon: 'monitor',
    featured: true,
    summary:
      "Maîtrisez l'ordinateur, la bureautique et les outils collaboratifs indispensables au quotidien professionnel et universitaire.",
    description:
      "Une formation progressive pour gagner en autonomie sur l'ordinateur : organisation des fichiers, traitement de texte, tableur, présentation, messagerie et outils en ligne. Les exercices reprennent des situations réelles d'études et de travail.",
    duration: '3 à 4 mois',
    deliveryModes: ['presentiel', 'hybride'],
    level: 'Débutant',
    audience: [
      'Débutants souhaitant gagner en autonomie',
      'Étudiants et élèves du secondaire',
      'Professionnels ayant besoin des outils bureautiques',
    ],
    prerequisites: ['Aucun prérequis technique', 'Savoir lire et écrire en français'],
    objectives: [
      "Utiliser l'ordinateur et organiser ses fichiers avec méthode",
      'Produire des documents professionnels soignés',
      'Construire des tableaux et calculs avec un tableur',
      'Créer une présentation claire',
      'Travailler avec les outils collaboratifs en ligne en sécurité',
    ],
    program: [
      { title: "Prise en main de l'ordinateur", topics: ['Système d’exploitation', 'Fichiers et dossiers', 'Clavier et raccourcis'] },
      { title: 'Traitement de texte', topics: ['Mise en forme', 'Styles et sommaires', 'Documents administratifs'] },
      { title: 'Tableur', topics: ['Formules et fonctions', 'Mise en forme conditionnelle', 'Graphiques'] },
      { title: 'Présentation', topics: ['Structure d’un support', 'Mise en page', 'Prise de parole avec un support'] },
      { title: 'Internet et collaboration', topics: ['Recherche efficace', 'Messagerie professionnelle', 'Documents partagés'] },
      { title: 'Sécurité numérique', topics: ['Mots de passe', 'Hameçonnage', 'Sauvegardes'] },
    ],
    pricing: PROFESSIONAL_PRICING,
    image: {
      src: formationInformatique,
      alt: 'Apprenante travaillant sur son ordinateur portable en salle de formation',
    },
  },
  {
    id: 'crs-design',
    slug: 'infographie-design-numerique',
    title: 'Infographie et design numérique',
    category: 'formation-professionnelle',
    icon: 'pen',
    featured: true,
    summary:
      'Créez des visuels professionnels : identité graphique, supports de communication, contenus pour les réseaux sociaux et interfaces.',
    description:
      'Une formation orientée création pour comprendre les principes du design graphique et les appliquer avec les outils professionnels. Vous constituez progressivement un portfolio de réalisations.',
    duration: '3 à 4 mois',
    deliveryModes: ['presentiel', 'hybride'],
    level: 'Débutant à intermédiaire',
    audience: [
      'Personnes attirées par la création visuelle',
      'Entrepreneurs souhaitant produire leurs supports',
      'Étudiants en communication ou marketing',
    ],
    prerequisites: ["Être à l'aise avec l'utilisation d'un ordinateur", 'Curiosité pour la création visuelle'],
    objectives: [
      'Appliquer les principes de couleur, typographie et composition',
      'Retoucher et préparer des images',
      'Créer des visuels vectoriels : logos, pictogrammes, illustrations',
      'Concevoir des supports imprimés et numériques cohérents',
      'Présenter ses travaux dans un portfolio',
    ],
    program: [
      { title: 'Principes du design graphique', topics: ['Couleur', 'Typographie', 'Composition et hiérarchie'] },
      { title: 'Retouche d’image', topics: ['Recadrage et corrections', 'Détourage', 'Export pour le web et l’impression'] },
      { title: 'Création vectorielle', topics: ['Formes et tracés', 'Logo et déclinaisons', 'Pictogrammes'] },
      { title: 'Supports de communication', topics: ['Affiche et flyer', 'Visuels réseaux sociaux', 'Charte graphique'] },
      { title: 'Initiation au design d’interface', topics: ['Maquette d’écran', 'Grilles', 'Composants'] },
      { title: 'Portfolio', topics: ['Sélection des travaux', 'Mise en valeur', 'Présentation orale'] },
    ],
    pricing: PROFESSIONAL_PRICING,
    image: {
      src: formationInfographie,
      alt: 'Apprenant dessinant une illustration sur une tablette graphique',
    },
  },
  {
    id: 'crs-reinforcement',
    slug: 'cours-de-renforcement',
    title: 'Cours de renforcement en informatique',
    category: 'renforcement',
    icon: 'book',
    featured: false,
    summary: 'Consolidez vos acquis en programmation, algorithmique ou outils informatiques avec un accompagnement adapté à votre niveau.',
    description:
      "Une offre distincte des formations professionnelles, pensée pour consolider des notions déjà abordées : cours universitaires, préparation d'examens ou rattrapage sur un sujet précis. Le contenu s'adapte aux besoins identifiés avec l'apprenant.",
    duration: null,
    deliveryModes: ['presentiel', 'en-ligne'],
    level: 'Tous niveaux',
    audience: ['Étudiants universitaires', 'Élèves du secondaire', 'Apprenants souhaitant consolider une notion'],
    prerequisites: ['Définir avec l’équipe les notions à consolider'],
    objectives: [
      'Identifier les notions à retravailler',
      'Consolider les bases par la pratique guidée',
      'Gagner en méthode et en autonomie',
    ],
    program: [
      { title: 'Diagnostic', topics: ['Échange sur les besoins', 'Évaluation du niveau'] },
      { title: 'Séances de consolidation', topics: ['Exercices ciblés', 'Corrections commentées'] },
      { title: 'Bilan', topics: ['Point sur la progression', 'Conseils pour la suite'] },
    ],
    pricing: null,
    image: {
      src: formationRenforcement,
      alt: 'Deux apprenants souriants travaillant ensemble sur un ordinateur portable',
    },
  },
  {
    id: 'crs-initiation',
    slug: 'initiation-au-numerique',
    title: 'Initiation au numérique',
    category: 'initiation',
    icon: 'compass',
    featured: false,
    summary: "Découvrez l'ordinateur, internet et les usages numériques essentiels, à votre rythme et sans prérequis.",
    description:
      "Des activités ponctuelles ou un accompagnement individuel ou collectif pour faire ses premiers pas dans le numérique en confiance. Les modalités sont définies selon le public et l'objectif.",
    duration: null,
    deliveryModes: ['presentiel'],
    level: 'Débutant',
    audience: ['Personnes découvrant le numérique', 'Élèves du secondaire', 'Groupes et organisations'],
    prerequisites: ['Aucun prérequis'],
    objectives: [
      'Utiliser un ordinateur et un smartphone en autonomie',
      'Naviguer sur internet et communiquer en ligne',
      'Adopter les bons réflexes de sécurité',
    ],
    program: [
      { title: 'Découverte', topics: ["L'ordinateur et ses usages", 'Internet et le navigateur'] },
      { title: 'Usages essentiels', topics: ['Messagerie', 'Recherche d’information', 'Démarches en ligne'] },
      { title: 'Sécurité', topics: ['Données personnelles', 'Arnaques courantes'] },
    ],
    pricing: null,
    image: {
      src: formationInitiation,
      alt: 'Jeunes apprenants souriants devant les locaux de l’académie',
      position: 'center 30%',
    },
  },
]

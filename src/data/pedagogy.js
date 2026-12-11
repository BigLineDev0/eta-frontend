/**
 * Contenus de la page « Notre pédagogie ».
 *
 * Sources (cahier des charges) : organisation des programmes en modules, séquences,
 * leçons, exercices et évaluations (FOR-003, PED-005 à PED-010) ; vie de l'apprenant
 * (§8.3, parcours C) ; prévention des abandons (§4.4, §8.6, parcours F) ;
 * conditions et vérification des attestations (§8.7, ATT-001 à ATT-004).
 */

export const PEDAGOGY_PRINCIPLES = [
  {
    id: 'pratique',
    icon: 'laptop',
    title: 'La pratique au centre',
    text: 'Chaque notion est appliquée aussitôt : exercices guidés, cas concrets, puis projet de fin de parcours. On apprend à coder en codant, à concevoir en concevant.',
    tags: ['Exercices guidés', 'Cas concrets', 'Projet final'],
  },
  {
    id: 'progression',
    icon: 'layers',
    title: 'Une progression structurée',
    text: 'Chaque programme est découpé en modules, puis en séquences et en leçons. Vous savez toujours où vous en êtes, ce que vous avez acquis et ce qui vient ensuite.',
    tags: ['Modules', 'Séquences', 'Leçons'],
  },
  {
    id: 'suivi',
    icon: 'handHeart',
    title: 'Un suivi individuel',
    text: 'Les formateurs suivent vos présences, vos rendus et vos résultats. Chaque travail corrigé s’accompagne d’un retour précis pour savoir comment progresser.',
    tags: ['Présences', 'Corrections', 'Retours personnalisés'],
  },
  {
    id: 'formats',
    icon: 'monitorSmartphone',
    title: 'Des formats adaptés',
    text: 'Présentiel, en ligne ou hybride selon la formation : l’organisation s’adapte aux études, au travail et aux contraintes de chacun.',
    tags: ['Présentiel', 'En ligne', 'Hybride'],
  },
]

export const LEARNING_JOURNEY = [
  {
    title: 'Intégration',
    text: 'Vous rejoignez votre promotion : planning des séances, rencontre avec vos formateurs, accès aux supports.',
  },
  {
    title: 'Apprentissage',
    text: 'Les séances suivent le programme module par module, avec des supports associés à chaque leçon.',
  },
  {
    title: 'Mise en pratique',
    text: 'Exercices, devoirs et projets : chaque rendu est corrigé et commenté par le formateur.',
  },
  {
    title: 'Évaluations',
    text: 'Quiz, travaux et projets pratiques, évalués selon des critères connus à l’avance.',
  },
  {
    title: 'Bilan et attestation',
    text: 'En fin de parcours, votre dossier est vérifié : présence, évaluations et programme réalisé.',
  },
]

export const SUPPORT = {
  eyebrow: 'Accompagnement',
  title: 'Un décrochage se prévient, il ne se constate pas.',
  text: 'Une absence, un devoir non rendu ou des résultats en recul sont des signaux, pas des verdicts. Dès qu’ils apparaissent, l’équipe agit avec vous.',
  steps: [
    { title: 'Repérer tôt', text: 'Présences, rendus et résultats sont suivis séance après séance par les formateurs.' },
    { title: 'Échanger', text: 'Un membre de l’équipe vous contacte pour comprendre la situation, en toute discrétion.' },
    {
      title: 'Agir ensemble',
      text: 'Soutien pédagogique, adaptation d’horaire ou aménagement de l’échéancier : une solution concrète vous est proposée.',
    },
    { title: 'Suivre', text: 'Un nouveau point est planifié pour s’assurer que vous avez retrouvé votre rythme.' },
  ],
  note: 'Une absence n’est jamais assimilée à un abandon, et aucune décision d’exclusion n’est prise automatiquement : chaque situation est examinée par l’équipe.',
}

export const ATTESTATION = {
  eyebrow: 'Attestation',
  title: 'Des acquis validés, une attestation vérifiable.',
  text: 'L’attestation reconnaît un parcours réellement accompli. Elle est délivrée après vérification des conditions définies pour chaque formation, et validée par l’académie.',
  conditions: ['Présence aux séances', 'Évaluations réalisées', 'Programme suivi jusqu’à son terme', 'Validation par l’académie'],
  fields: [
    'Identité de l’apprenant',
    'Intitulé de la formation',
    'Période de formation',
    'Résultat ou mention, le cas échéant',
    'Date de délivrance',
    'Numéro unique de vérification',
  ],
}

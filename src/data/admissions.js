/**
 * Contenus de la page « Admissions ».
 * Source : cahier des charges §8.1 (parcours A, du visiteur à l'apprenant),
 * règles de gestion §7 (une préinscription ou un paiement ne valent pas admission).
 */

export const ADMISSION_ACTORS = {
  you: 'Vous',
  team: 'L’équipe',
  academy: 'L’académie',
}

export const ADMISSION_PROCESS = [
  {
    title: 'Préinscription en ligne',
    actor: 'you',
    text: 'Vos coordonnées, la formation visée et vos disponibilités : quelques minutes suffisent, sans engagement.',
  },
  {
    title: 'Premier échange',
    actor: 'team',
    text: 'Un membre de l’équipe vous contacte pour parler de votre projet, de votre niveau et de vos contraintes, et répondre à vos questions.',
  },
  {
    title: 'Étude de votre candidature',
    actor: 'academy',
    text: 'L’académie examine votre demande au regard de la formation choisie et vous informe de sa décision.',
  },
  {
    title: 'Conditions financières',
    actor: 'team',
    text: 'Les conditions vous sont présentées et un échéancier est établi avec vous : frais d’inscription, puis mensualités.',
  },
  {
    title: 'Confirmation de l’inscription',
    actor: 'academy',
    text: 'Votre inscription est confirmée selon les règles d’admission de la formation.',
  },
  {
    title: 'Intégration',
    actor: 'you',
    text: 'Vous rejoignez une session et une promotion, et recevez votre planning ainsi que les informations utiles pour bien démarrer.',
  },
]

export const PRE_REGISTRATION_NOTICE = {
  title: 'Une préinscription n’est pas une inscription.',
  text: 'Elle ne vous engage à rien : elle permet simplement à l’équipe de vous recontacter. Votre place n’est confirmée qu’à l’issue du parcours d’admission.',
}

/** Questions reprises de data/faq.js sur la page Admissions. */
export const ADMISSION_FAQ_IDS = ['preinscription', 'orientation', 'niveau', 'paiement', 'difficulte-paiement']

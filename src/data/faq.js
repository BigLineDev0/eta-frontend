import { CONTACT } from '@/config/site'
import { COURSES } from './courses'

/**
 * Questions fréquentes. Réponses tirées des données de l'académie : catalogue
 * (data/courses.js), tarifs de référence, parcours d'admission, de suivi et
 * d'attestation (cahier des charges §8 et §9), coordonnées (config/site.js).
 *
 * `category` : rubrique de la page FAQ. Les identifiants de FAQ_HOME_IDS
 * composent la sélection affichée sur l'accueil.
 */
const courseList = COURSES.map((course) => course.title).join(', ')

export const FAQ_CATEGORIES = [
  { id: 'formations', label: 'Les formations' },
  { id: 'admission', label: 'Inscription et admission' },
  { id: 'tarifs', label: 'Tarifs et paiement' },
  { id: 'suivi', label: 'Déroulement et suivi' },
  { id: 'attestation', label: 'Attestations' },
  { id: 'pratique', label: 'Infos pratiques' },
]

export const FAQ = [
  {
    id: 'formations',
    category: 'formations',
    question: 'Quelles formations proposez-vous ?',
    answer: `Cinq parcours : ${courseList}. Chaque fiche formation détaille les objectifs, le programme, les prérequis et les modalités.`,
  },
  {
    id: 'niveau',
    category: 'formations',
    question: 'Faut-il déjà avoir des connaissances en informatique ?',
    answer:
      'Pas forcément. L’initiation au numérique et la formation Informatique et outils numériques ne demandent aucun prérequis technique. Le Développement Web et l’Infographie supposent simplement d’être à l’aise avec un ordinateur. En cas de doute, l’équipe vous oriente lors de l’échange qui suit votre préinscription.',
  },
  {
    id: 'duree',
    category: 'formations',
    question: 'Combien de temps dure une formation ?',
    answer:
      'Les formations professionnelles durent généralement de 3 à 4 mois. La durée des cours de renforcement et de l’initiation s’adapte à vos besoins et se définit avec l’équipe.',
  },
  {
    id: 'modalites',
    category: 'formations',
    question: 'Les cours ont-ils lieu en présentiel ou en ligne ?',
    answer:
      'Selon la formation : en présentiel, en ligne ou en format hybride. Les modalités disponibles sont indiquées sur chaque fiche, et vous pouvez préciser votre préférence lors de la préinscription.',
  },
  {
    id: 'inscription',
    category: 'admission',
    question: 'Comment s’inscrire ?',
    answer:
      'Commencez par la préinscription en ligne. Un membre de l’équipe vous contacte pour échanger sur votre projet et vos disponibilités, l’académie confirme ensuite votre admission et vous communique votre planning.',
  },
  {
    id: 'preinscription',
    category: 'admission',
    question: 'La préinscription vaut-elle inscription ?',
    answer:
      'Non. La préinscription est une demande sans engagement qui permet à l’équipe de vous recontacter. Votre inscription est confirmée après l’échange avec l’équipe, l’étude de votre candidature et l’accord sur les conditions financières.',
  },
  {
    id: 'orientation',
    category: 'admission',
    question: 'J’hésite entre deux formations. Comment choisir ?',
    answer:
      'Indiquez la formation qui vous attire le plus lors de la préinscription et précisez votre hésitation dans votre message. L’équipe fait le point avec vous sur votre niveau, vos objectifs et vos disponibilités pour vous orienter vers le parcours adapté.',
  },
  {
    id: 'tarifs',
    category: 'tarifs',
    question: 'Combien coûte une formation ?',
    answer:
      'Pour les formations professionnelles : 10 000 FCFA de frais d’inscription, puis une mensualité de 7 500 FCFA. Les tarifs des cours de renforcement et de l’initiation sont communiqués sur demande, selon la formule retenue.',
  },
  {
    id: 'paiement',
    category: 'tarifs',
    question: 'Comment se règle la formation ?',
    answer:
      'Un échéancier vous est remis à l’inscription : frais d’inscription, puis mensualités aux dates convenues. Les moyens de paiement acceptés vous sont précisés lors de l’échange avec l’équipe.',
  },
  {
    id: 'difficulte-paiement',
    category: 'tarifs',
    question: 'Et si je rencontre une difficulté pour payer une mensualité ?',
    answer:
      'Parlez-en à l’équipe le plus tôt possible. Un aménagement de votre échéancier peut être étudié : une difficulté passagère ne doit pas interrompre votre formation sans qu’une solution ait été recherchée avec vous.',
  },
  {
    id: 'suivi',
    category: 'suivi',
    question: 'Comment ma progression est-elle suivie ?',
    answer:
      'Vos formateurs suivent vos présences, vos exercices et vos évaluations tout au long du parcours. Chaque rendu est corrigé et accompagné d’un retour pour vous aider à progresser.',
  },
  {
    id: 'difficultes',
    category: 'suivi',
    question: 'Que se passe-t-il si je décroche ou prends du retard ?',
    answer:
      'Absences répétées, travaux en retard, baisse de résultats : dès les premiers signes, un membre de l’équipe prend contact avec vous. Ensemble, vous cherchez une solution, comme un soutien pédagogique ou une adaptation d’horaire. Une absence n’est jamais considérée à elle seule comme un abandon.',
  },
  {
    id: 'attestation',
    category: 'attestation',
    question: 'Reçoit-on une attestation en fin de formation ?',
    answer:
      'Une attestation est délivrée lorsque les conditions définies pour la formation sont remplies : présence, évaluations et réalisation du programme. Sa délivrance est validée par l’académie, et chaque attestation porte un numéro unique.',
  },
  {
    id: 'verification',
    category: 'attestation',
    question: 'Comment un employeur peut-il vérifier une attestation ?',
    answer:
      'En saisissant le code de vérification de l’attestation sur la page « Vérifier une attestation » du site. Pour une attestation délivrée avant la mise en service de ce contrôle en ligne, il suffit de contacter l’académie.',
  },
  {
    id: 'contact',
    category: 'pratique',
    question: 'Où se trouve l’académie et quand peut-on vous joindre ?',
    answer: `Notre accueil se situe à ${CONTACT.address}. Joignez-nous au ${CONTACT.phone} (${CONTACT.openingHours}) ou par e-mail à ${CONTACT.email}.`,
  },
]

/** Questions d'une liste d'identifiants, dans l'ordre donné (sélections thématiques). */
export function faqByIds(ids) {
  return ids.map((id) => FAQ.find((item) => item.id === id)).filter(Boolean)
}

/** Sélection de l'accueil : les questions que se pose un futur apprenant avant de se lancer. */
export const FAQ_HOME = faqByIds(['formations', 'niveau', 'duree', 'tarifs', 'modalites', 'inscription', 'preinscription'])

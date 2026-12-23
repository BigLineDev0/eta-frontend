import { SITE } from './site'

/**
 * Titre et description par défaut des pages publiques (référencement, partage).
 * L'administration peut les remplacer page par page (« Contenus du site » → Référencement, WEB-006) :
 * les clés sont celles de l'API en camelCase (`pre_registration` → `preRegistration`).
 */
export const PAGE_META = Object.freeze({
  home: { title: '', description: SITE.description },
  admissions: {
    title: 'Admissions et tarifs',
    description:
      'Parcours d’admission, tarifs des formations, prérequis et modalités : tout pour rejoindre ELITE TECH ACADEMY à Mbour, au Sénégal.',
  },
  faq: {
    title: 'Questions fréquentes',
    description:
      'Formations, admission, tarifs, suivi pédagogique, attestations : les réponses aux questions les plus posées sur ELITE TECH ACADEMY.',
  },
  about: {
    title: 'À propos',
    description:
      'Histoire, mission, équipe et valeurs de ELITE TECH ACADEMY, académie de formation informatique et technologique à Mbour, au Sénégal.',
  },
  certificate: {
    title: 'Vérifier une attestation',
    description: 'Contrôlez l’authenticité d’une attestation délivrée par ELITE TECH ACADEMY à partir de son code de vérification.',
  },
  contact: {
    title: 'Contact',
    description: 'Contactez ELITE TECH ACADEMY pour toute question sur nos formations, les admissions ou un partenariat.',
  },
  courses: {
    title: 'Formations',
    description:
      'Catalogue des formations ELITE TECH ACADEMY : développement web, informatique et outils numériques, infographie et design, renforcement et initiation.',
  },
  pedagogy: {
    title: 'Notre pédagogie',
    description:
      'Méthode, déroulement des formations, suivi individuel, prévention du décrochage et attestations vérifiables : la pédagogie de ELITE TECH ACADEMY.',
  },
  preRegistration: {
    title: 'Préinscription',
    description: 'Préinscrivez-vous à une formation ELITE TECH ACADEMY : l’équipe des admissions étudie votre demande et vous recontacte.',
  },
  news: {
    title: 'Actualités et événements',
    description: 'Rentrées, ateliers, journées portes ouvertes et nouvelles de ELITE TECH ACADEMY.',
  },
})

import { SITE } from '@/config/site'
import { useSiteContent } from '@/hooks/useSiteContent'
import { LegalPage } from './LegalPage'

/** Politique établie au regard de la loi sénégalaise n° 2008-12 (cahier des charges §13). */
/** Rubriques, avec les coordonnées publiées dans les paramètres de l'académie. */
const sections = (CONTACT) => [
  {
    title: 'Responsable du traitement',
    paragraphs: [
      `Les données personnelles collectées sur ce site sont traitées par ${SITE.name}, ${CONTACT.address}, ${SITE.country}. Contact : ${CONTACT.email}.`,
    ],
  },
  {
    title: 'Données collectées',
    paragraphs: [
      'Le formulaire de contact recueille votre nom, votre adresse e-mail, votre numéro de téléphone (facultatif), l’objet et le contenu de votre message.',
      'Le formulaire de préinscription recueille vos nom et prénom, vos coordonnées, la formation et la modalité souhaitées, votre situation, votre niveau et, si vous le précisez, la manière dont vous avez connu l’académie.',
      'Seules les informations nécessaires au traitement de votre demande sont obligatoires.',
    ],
  },
  {
    title: 'Finalités',
    paragraphs: [
      'Ces données servent exclusivement à répondre à vos demandes, à étudier votre préinscription, à vous recontacter au sujet de votre projet de formation et, en cas d’inscription, à assurer le suivi pédagogique et administratif de votre parcours.',
    ],
  },
  {
    title: 'Destinataires',
    paragraphs: [
      `Vos données sont réservées aux membres habilités de l’équipe de ${SITE.name}. Elles ne sont ni vendues, ni louées, ni cédées à des tiers.`,
    ],
  },
  {
    title: 'Durée de conservation',
    paragraphs: [
      'Les données sont conservées pendant la durée nécessaire au traitement de votre demande et au suivi de votre parcours, puis supprimées ou archivées dans le respect des obligations légales.',
    ],
  },
  {
    title: 'Vos droits',
    paragraphs: [
      'Conformément à la loi n° 2008-12 du 25 janvier 2008 sur la protection des données à caractère personnel, vous disposez d’un droit d’accès, de rectification, d’opposition et de suppression des données qui vous concernent.',
      `Pour exercer ces droits, écrivez à ${CONTACT.email} en précisant votre demande. Vous pouvez également saisir la Commission de Protection des Données Personnelles (CDP) du Sénégal.`,
    ],
  },
  {
    title: 'Sécurité',
    paragraphs: [
      `${SITE.name} met en œuvre des mesures techniques et organisationnelles adaptées pour protéger vos données contre tout accès non autorisé, perte ou divulgation.`,
    ],
  },
]

export default function PrivacyPage() {
  const { contact } = useSiteContent()
  return (
    <LegalPage
      title="Politique de confidentialité"
      description={`Comment ${SITE.name} collecte, utilise et protège vos données personnelles.`}
      sections={sections(contact)}
    />
  )
}

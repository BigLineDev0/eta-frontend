import { SITE } from '@/config/site'
import { useSiteContent } from '@/hooks/useSiteContent'
import { LegalPage } from './LegalPage'

/** Rubriques, avec les coordonnées publiées dans les paramètres de l'académie. */
const sections = (CONTACT) => [
  {
    title: 'Éditeur du site',
    paragraphs: [
      `Le présent site est édité par ${SITE.name}, académie de formation informatique et technologique établie au ${SITE.country}.`,
      `Adresse : ${CONTACT.address}, ${SITE.country}. Téléphone : ${CONTACT.phone}. E-mail : ${CONTACT.email}.`,
    ],
  },
  {
    title: 'Direction de la publication',
    paragraphs: [`La direction de la publication est assurée par la direction de ${SITE.name}.`],
  },
  {
    title: 'Hébergement',
    paragraphs: [
      `Le site est hébergé par un prestataire technique professionnel. Ses coordonnées peuvent être obtenues sur simple demande adressée à ${CONTACT.email}.`,
    ],
  },
  {
    title: 'Propriété intellectuelle',
    paragraphs: [
      `Le nom ${SITE.name}, son logo, sa charte graphique ainsi que l’ensemble des textes, photographies et contenus pédagogiques présentés sur ce site sont la propriété de ${SITE.name}.`,
      'Toute reproduction, représentation ou adaptation, totale ou partielle, sans autorisation écrite préalable est interdite.',
    ],
  },
  {
    title: 'Responsabilité',
    paragraphs: [
      `Les informations publiées sur ce site, notamment les programmes, durées, modalités et tarifs des formations, sont fournies à titre informatif. Elles peuvent évoluer : seules les conditions confirmées par ${SITE.name} lors de l’inscription font foi.`,
    ],
  },
  {
    title: 'Contact',
    paragraphs: [`Pour toute question relative au site, vous pouvez écrire à ${CONTACT.email} ou appeler le ${CONTACT.phone}.`],
  },
]

export default function LegalNoticePage() {
  const { contact } = useSiteContent()
  return (
    <LegalPage
      title="Mentions légales"
      description={`Informations légales relatives à l’éditeur et à l’utilisation du site ${SITE.name}.`}
      sections={sections(contact)}
    />
  )
}

import { SITE } from '@/config/site'
import { formatDateShort } from '@/demo/time'
import { formatFcfa } from '@/utils/format'

/** Numéro WhatsApp au format international sans « + » ; un numéro sénégalais à 9 chiffres reçoit l'indicatif 221. */
export function whatsappNumber(phone) {
  const digits = String(phone ?? '')
    .replace(/\D/g, '')
    .replace(/^00/, '')
  if (!digits) return ''
  return /^[37]\d{8}$/.test(digits) ? `221${digits}` : digits
}

/** Message prérempli pour partager un reçu (aucun lien : le fichier est joint). */
export function receiptShareText({ studentName, number, amount, paidOn }) {
  const firstName = (studentName ?? '').split(' ')[0]
  return `Bonjour ${firstName}, voici votre reçu n° ${number} : paiement de ${formatFcfa(amount)} du ${formatDateShort(paidOn)}. ${SITE.name}`
}

/** Message prérempli pour partager une attestation (aucun lien : le fichier est joint). */
export function certificateShareText({ holderName, label, number }) {
  const firstName = (holderName ?? '').split(' ')[0]
  return `Bonjour ${firstName}, voici votre ${label.toLowerCase()} n° ${number}. ${SITE.name}`
}

import { env } from '@/config/env'
import { formatIsoDate } from '@/utils/format'
import { apiClient } from './api/client'
import { ENDPOINTS } from './api/endpoints'
import { mockResponse } from './api/mock'

/**
 * Vérification publique d'une attestation (cahier des charges ATT-004).
 *
 * Réponse de l'API (API_DOCUMENTATION §12), volontairement minimale :
 *   { reference, holderName (« Awa N. »), courseTitle, documentLabel, period: { start, end },
 *     issuedOn, status: 'valid' | 'revoked', revokedOn }
 * Les dates ISO sont mises en forme ici pour la page.
 *
 * Résultat normalisé : { online: true, found: true, certificate } ou { online: true, found: false }.
 * Tant que l'API n'est pas branchée (mode données locales), le registre numérique n'existe pas :
 * { online: false } — la page l'indique honnêtement et oriente vers l'académie.
 */

/** Normalise la saisie : majuscules, sans espaces superflus. */
export const normalizeCertificateCode = (value = '') => value.toString().trim().replace(/\s+/g, '').toUpperCase()

export async function verifyCertificate(rawCode) {
  const code = normalizeCertificateCode(rawCode)
  if (env.useMockData) return mockResponse({ online: false, found: false })

  try {
    const { data } = await apiClient.get(ENDPOINTS.certificates.verify(code))
    const start = formatIsoDate(data.period?.start)
    const end = formatIsoDate(data.period?.end)
    const certificate = {
      ...data,
      period: start && end ? `du ${start} au ${end}` : null,
      issuedOn: formatIsoDate(data.issuedOn),
      revokedOn: formatIsoDate(data.revokedOn),
    }
    return { online: true, found: true, certificate }
  } catch (error) {
    if (error?.status === 404) return { online: true, found: false }
    throw error
  }
}

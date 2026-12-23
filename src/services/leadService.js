import { env } from '@/config/env'
import { CONTACT } from '@/config/site'
import { COURSES, DELIVERY_MODES } from '@/data/courses'
import { CONTACT_SUBJECTS, LEARNER_SITUATIONS, LEVELS, ORIGIN_CHANNELS } from '@/data/formOptions'
import { buildMailto } from '@/utils/mailto'
import { apiClient } from './api/client'
import { ENDPOINTS } from './api/endpoints'
import { mockResponse } from './api/mock'

/**
 * Demandes entrantes : contact et préinscription (cahier des charges ADM-001).
 *
 * En mode données locales (VITE_USE_MOCK_DATA=true), rien n'est stocké : la réponse porte
 * `delivered: false` et un lien `mailto` pré-rempli vers l'adresse de l'académie, que l'interface
 * propose au visiteur pour finaliser l'envoi.
 *
 * Avec l'API : la demande est enregistrée (`delivered: true`, numéro de demande pour la
 * préinscription). La conversion de casse et le jeton CSRF sont gérés par le client.
 */

const labelOf = (options, value) => options.find((option) => option.value === value || option.id === value)?.label ?? value

const emailHandoff = (mail) =>
  mockResponse({ delivered: false, mode: 'email', mailto: buildMailto({ to: CONTACT.email, ...mail }) }, { delay: env.mockDelayMs })

/** Champs facultatifs vides : non envoyés (l'API les traite comme absents). */
const compact = (payload) =>
  Object.fromEntries(Object.entries(payload).filter(([, value]) => value !== '' && value !== null && value !== undefined))

export async function sendContactMessage(payload) {
  if (env.useMockData) {
    return emailHandoff({
      subject: `${labelOf(CONTACT_SUBJECTS, payload.subject)} — ${payload.fullName}`,
      lines: [
        ['Nom', payload.fullName],
        ['E-mail', payload.email],
        ['Téléphone', payload.phone],
        ['', payload.message],
      ],
    })
  }
  const { data } = await apiClient.post(ENDPOINTS.admissions.contact, compact(payload))
  return { delivered: true, mode: 'api', ...data }
}

export async function submitPreRegistration(payload) {
  if (env.useMockData) {
    const course = COURSES.find((item) => item.slug === payload.course)?.title ?? payload.course
    return emailHandoff({
      subject: `Préinscription — ${course} — ${payload.firstName} ${payload.lastName}`,
      lines: [
        ['Formation', course],
        ['Modalité souhaitée', payload.deliveryMode && labelOf(DELIVERY_MODES, payload.deliveryMode)],
        ['Prénom', payload.firstName],
        ['Nom', payload.lastName],
        ['E-mail', payload.email],
        ['Téléphone', payload.phone],
        ['Situation', labelOf(LEARNER_SITUATIONS, payload.situation)],
        ['Niveau', payload.level && labelOf(LEVELS, payload.level)],
        ['Connu via', payload.originChannel && labelOf(ORIGIN_CHANNELS, payload.originChannel)],
        ['', payload.message],
      ],
    })
  }
  const { deliveryMode, preferredSession, ...rest } = payload
  const body = compact({ ...rest, preferredMode: deliveryMode, preferredSession: preferredSession ? Number(preferredSession) : null })
  try {
    const { data } = await apiClient.post(ENDPOINTS.admissions.application, body)
    return { delivered: true, mode: 'api', ...data }
  } catch (error) {
    // Le champ du formulaire s'appelle `deliveryMode` : l'erreur de l'API s'y affiche.
    if (error?.fieldErrors?.preferredMode) error.fieldErrors.deliveryMode = error.fieldErrors.preferredMode
    throw error
  }
}

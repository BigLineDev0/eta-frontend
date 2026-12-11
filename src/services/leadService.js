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
 * Tant que le backend n'est pas branché (VITE_USE_MOCK_DATA=true), rien n'est stocké :
 * la réponse porte `delivered: false` et un lien `mailto` pré-rempli vers l'adresse
 * de l'académie, que l'interface propose au visiteur pour finaliser l'envoi.
 */

const labelOf = (options, value) => options.find((option) => option.value === value || option.id === value)?.label ?? value

const emailHandoff = (mail) =>
  mockResponse({ delivered: false, mode: 'email', mailto: buildMailto({ to: CONTACT.email, ...mail }) }, { delay: env.mockDelayMs })

/** Convertit les clés camelCase du formulaire en snake_case attendu par Django REST. */
function toSnakeCase(payload) {
  return Object.fromEntries(Object.entries(payload).map(([key, value]) => [key.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`), value]))
}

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
  const { data } = await apiClient.post(ENDPOINTS.leads.contact, toSnakeCase(payload))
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
  const { data } = await apiClient.post(ENDPOINTS.leads.preRegistration, toSnakeCase(payload))
  return { delivered: true, mode: 'api', ...data }
}

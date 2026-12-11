import { env } from '@/config/env'
import { ApiError } from './errors'

/**
 * Simule une réponse API à partir des données temporaires.
 * Renvoie une copie pour éviter toute mutation accidentelle des données sources.
 */
export function mockResponse(data, { delay = env.mockDelayMs } = {}) {
  const payload = structuredClone(data)
  if (!delay) return Promise.resolve(payload)
  return new Promise((resolve) => setTimeout(() => resolve(payload), delay))
}

export function mockNotFound(message = "La ressource demandée n'existe pas ou n'est plus disponible.") {
  return Promise.reject(new ApiError({ message, status: 404, code: 'not_found' }))
}

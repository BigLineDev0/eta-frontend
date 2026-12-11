import axios from 'axios'
import { env } from '@/config/env'
import { ApiError, toApiError } from './errors'

/**
 * Instance Axios unique de l'application.
 * Les composants n'importent jamais axios directement : ils passent par les services.
 */
export const apiClient = axios.create({
  baseURL: env.apiBaseUrl,
  timeout: 15000,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
  // Préparé pour l'authentification par session Django (phase 4) : CSRF via cookie.
  xsrfCookieName: 'csrftoken',
  xsrfHeaderName: 'X-CSRFToken',
  withCredentials: false,
})

// Point d'extension pour l'authentification (phase 4) : jeton ou session.
apiClient.interceptors.request.use((config) => config)

// Toutes les erreurs sortent sous une forme unique : ApiError.
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (axios.isCancel(error)) return Promise.reject(error)
    const apiError = toApiError(error)
    if (env.isDev) {
      console.warn(`[API] ${apiError.status ?? 'réseau'} : ${apiError.message}`, apiError.details)
    }
    return Promise.reject(apiError)
  },
)

export { ApiError }

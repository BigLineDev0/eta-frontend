import axios from 'axios'
import { env } from '@/config/env'
import { camelize, snakify } from './case'
import { ApiError, toApiError } from './errors'

/**
 * Instance Axios unique de l'application.
 * Les composants n'importent jamais axios directement : ils passent par les services.
 *
 * Authentification (ARCHITECTURE_TECHNIQUE §5, INTEGRATION_FRONTEND_BACKEND §2) :
 * - les jetons sont dans des cookies HttpOnly posés par l'API : aucun jeton n'est lu ni stocké ici ;
 * - chaque écriture porte l'en-tête `X-CSRFToken`, obtenu une fois par `GET auth/csrf/` ;
 * - un 401 déclenche **un seul** renouvellement partagé par les requêtes en attente, puis un nouvel
 *   essai ; s'il échoue, l'événement `auth:expired` est émis (retour à la connexion).
 *
 * Casse : le corps et les paramètres partent en snake_case, la réponse revient en camelCase
 * (sauf `FormData` et fichiers). `{ rawResponse: true }` conserve la réponse telle quelle.
 */
export const apiClient = axios.create({
  baseURL: env.apiBaseUrl,
  timeout: 15000,
  headers: { Accept: 'application/json' },
  withCredentials: true,
})

export const AUTH_EXPIRED_EVENT = 'auth:expired'

const SAFE_METHODS = new Set(['get', 'head', 'options'])
// Routes qui ne déclenchent jamais de renouvellement : elles gèrent elles-mêmes l'absence de session.
const NO_REFRESH = ['/auth/login/', '/auth/refresh/', '/auth/logout/', '/auth/csrf/', '/auth/password/reset/']

let csrfToken = null
let csrfRequest = null
let refreshRequest = null

/** Jeton CSRF en mémoire, demandé une seule fois (les requêtes simultanées partagent la demande). */
export function ensureCsrfToken({ force = false } = {}) {
  if (force) csrfToken = null
  if (csrfToken) return Promise.resolve(csrfToken)
  if (!csrfRequest) {
    csrfRequest = apiClient
      .get('/auth/csrf/')
      .then(({ data }) => {
        csrfToken = data.csrfToken
        return csrfToken
      })
      .finally(() => {
        csrfRequest = null
      })
  }
  return csrfRequest
}

const isBinary = (data) =>
  (typeof FormData !== 'undefined' && data instanceof FormData) || (typeof Blob !== 'undefined' && data instanceof Blob)

apiClient.interceptors.request.use(async (config) => {
  if (config.data && !isBinary(config.data)) config.data = snakify(config.data)
  if (config.params) config.params = snakify(config.params)
  if (!SAFE_METHODS.has((config.method ?? 'get').toLowerCase())) {
    config.headers['X-CSRFToken'] = await ensureCsrfToken()
  }
  return config
})

function refreshSession() {
  if (!refreshRequest) {
    refreshRequest = apiClient.post('/auth/refresh/', null, { skipAuthRefresh: true }).finally(() => {
      refreshRequest = null
    })
  }
  return refreshRequest
}

const needsRefresh = (config) =>
  config && !config.skipAuthRefresh && !config.retried && !NO_REFRESH.some((path) => config.url?.startsWith(path))

apiClient.interceptors.response.use(
  (response) => {
    const { data, config } = response
    if (!config.rawResponse && data && typeof data === 'object' && !isBinary(data)) response.data = camelize(data)
    return response
  },
  async (error) => {
    if (axios.isCancel(error)) return Promise.reject(error)
    const { config, response } = error
    const code = response?.data?.code

    // Jeton CSRF renouvelé par le serveur (après une connexion, par exemple) : un nouvel essai.
    if (response?.status === 403 && code === 'csrf_failed' && config && !config.csrfRetried) {
      await ensureCsrfToken({ force: true })
      return apiClient({ ...config, csrfRetried: true, data: config.data })
    }

    if (response?.status === 401 && needsRefresh(config)) {
      try {
        await refreshSession()
      } catch {
        if (typeof window !== 'undefined') window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT))
        return Promise.reject(toApiError(error))
      }
      return apiClient({ ...config, retried: true })
    }

    const apiError = toApiError(error)
    if (env.isDev && apiError.status !== 401) {
      console.warn(`[API] ${apiError.status ?? 'réseau'} : ${apiError.message}`, apiError.details)
    }
    return Promise.reject(apiError)
  },
)

export { ApiError }

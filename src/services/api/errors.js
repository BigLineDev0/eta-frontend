/**
 * Erreur normalisée renvoyée par la couche API.
 * `fieldErrors` suit le format de Django REST Framework : { champ: ["message"] }.
 */
export class ApiError extends Error {
  constructor({ message, status = null, code = null, fieldErrors = {}, isNetworkError = false, details = null }) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.fieldErrors = fieldErrors
    this.isNetworkError = isNetworkError
    this.details = details
  }
}

const STATUS_MESSAGES = {
  400: 'Certaines informations sont invalides. Vérifiez le formulaire.',
  401: 'Votre session a expiré. Veuillez vous reconnecter.',
  403: "Vous n'avez pas les droits nécessaires pour cette action.",
  404: "La ressource demandée n'existe pas ou n'est plus disponible.",
  408: 'Le serveur met trop de temps à répondre. Réessayez dans un instant.',
  429: 'Trop de demandes en peu de temps. Patientez quelques instants.',
  500: 'Une erreur est survenue de notre côté. Réessayez plus tard.',
  503: 'Le service est momentanément indisponible. Réessayez plus tard.',
}

/** Extrait les erreurs de champ d'une réponse DRF ({ champ: [msg] } ou { champ: msg }). */
function extractFieldErrors(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return {}
  const fieldErrors = {}
  for (const [key, value] of Object.entries(data)) {
    if (key === 'detail' || key === 'non_field_errors' || key === 'code') continue
    fieldErrors[key] = Array.isArray(value) ? String(value[0]) : String(value)
  }
  return fieldErrors
}

/** Convertit n'importe quelle erreur Axios en ApiError lisible par l'interface. */
export function toApiError(error) {
  if (error instanceof ApiError) return error

  if (error?.code === 'ECONNABORTED' || error?.code === 'ETIMEDOUT') {
    return new ApiError({ message: STATUS_MESSAGES[408], status: 408, code: 'timeout' })
  }

  if (!error?.response) {
    return new ApiError({
      message: 'Impossible de joindre le serveur. Vérifiez votre connexion internet.',
      code: 'network_error',
      isNetworkError: true,
    })
  }

  const { status, data } = error.response
  const detail = typeof data?.detail === 'string' ? data.detail : null
  const nonField = Array.isArray(data?.non_field_errors) ? data.non_field_errors[0] : null

  return new ApiError({
    message: detail || nonField || STATUS_MESSAGES[status] || STATUS_MESSAGES[500],
    status,
    code: data?.code ?? null,
    fieldErrors: status === 400 ? extractFieldErrors(data) : {},
    details: data,
  })
}

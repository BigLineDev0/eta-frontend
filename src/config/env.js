/**
 * Lecture centralisée des variables d'environnement Vite.
 * Aucun secret ne doit transiter par ce fichier : tout ce qui commence par VITE_
 * est embarqué dans le bundle public.
 */
const toBoolean = (value, fallback) => {
  if (value === undefined || value === '') return fallback
  return String(value).toLowerCase() === 'true'
}

const toNumber = (value, fallback) => {
  const parsed = Number(value)
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback
}

const useMockData = toBoolean(import.meta.env.VITE_USE_MOCK_DATA, true)

export const env = Object.freeze({
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1',
  /** `true` : données locales de src/data, aucun serveur. `false` : API Django et connexion réelle. */
  useMockData,
  mockDelayMs: toNumber(import.meta.env.VITE_MOCK_DELAY_MS, 0),
  /**
   * Prototype des espaces privés (profils de démonstration, données fictives), en mode données locales
   * seulement : il ne se mêle jamais aux données de l'API. Désactivé par défaut (audit §7.1).
   */
  demoSpaces: useMockData && toBoolean(import.meta.env.VITE_ENABLE_DEMO_SPACES, false),
  /** Espaces privés reliés à l'API : connexion par e-mail et mot de passe. */
  liveSpaces: !useMockData,
  isDev: import.meta.env.DEV,
})

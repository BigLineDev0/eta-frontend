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

export const env = Object.freeze({
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1',
  useMockData: toBoolean(import.meta.env.VITE_USE_MOCK_DATA, true),
  mockDelayMs: toNumber(import.meta.env.VITE_MOCK_DELAY_MS, 0),
  /**
   * Espaces privés en mode démonstration (prototype à données d'exemple, avant le backend).
   * Mettre `false` pour un déploiement public : « Se connecter » affiche alors une page d'attente.
   */
  demoSpaces: toBoolean(import.meta.env.VITE_ENABLE_DEMO_SPACES, true),
  isDev: import.meta.env.DEV,
})

/**
 * Endpoints de l'API Django REST (préfixe /api/v1 dans VITE_API_BASE_URL).
 * Contrat prévisionnel, à aligner lors de la phase 2.
 */
export const ENDPOINTS = Object.freeze({
  courses: {
    list: '/courses/',
    detail: (slug) => `/courses/${slug}/`,
    categories: '/courses/categories/',
  },
  testimonials: {
    list: '/testimonials/',
  },
  certificates: {
    verify: (code) => `/certificates/verify/${encodeURIComponent(code)}/`,
  },
  leads: {
    contact: '/leads/contact/',
    preRegistration: '/leads/pre-registrations/',
  },
})

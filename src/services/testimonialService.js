import { env } from '@/config/env'
import { TESTIMONIALS } from '@/data/testimonials'
import { apiClient } from './api/client'
import { ENDPOINTS } from './api/endpoints'
import { mockResponse } from './api/mock'

/** Témoignages publiés (validés éditorialement côté administration en phase 3). */
export async function getTestimonials() {
  if (env.useMockData) return mockResponse(TESTIMONIALS)
  const { data } = await apiClient.get(ENDPOINTS.testimonials.list)
  return data
}

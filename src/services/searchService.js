import { SPACE_ROUTES } from '@/config/routes'
import { COURSE_STATUSES, labelOf, LEAD_STATUSES } from '@/config/statusLabels'
import { apiClient } from './api/client'
import { ENDPOINTS } from './api/endpoints'

/**
 * Recherche de la barre supérieure. Chaque source interroge une liste de l'API que l'utilisateur a le
 * droit de lire ; le serveur limite lui-même les résultats (un formateur ne trouve que ses apprenants).
 */

const LIMIT = 5

const fullName = (person) => person.fullName ?? [person.firstName, person.lastName].filter(Boolean).join(' ')

async function query(url, search, normalize) {
  const { data } = await apiClient.get(url, { params: { search, pageSize: LIMIT } })
  return data.results.slice(0, LIMIT).map(normalize)
}

const SOURCES = {
  team: [
    {
      title: 'Apprenants',
      permission: 'student.view',
      find: (text) =>
        query(ENDPOINTS.students.list, text, (item) => ({
          id: `student-${item.id}`,
          label: fullName(item),
          detail: item.reference,
          to: SPACE_ROUTES.team.learner(item.id),
        })),
    },
    {
      title: 'Demandes',
      permission: 'lead.view',
      find: (text) =>
        query(ENDPOINTS.leads.list, text, (item) => ({
          id: `lead-${item.id}`,
          label: fullName(item),
          detail: [item.reference, labelOf(LEAD_STATUSES, item.status).label].filter(Boolean).join(' · '),
          to: `${SPACE_ROUTES.team.leads}?demande=${item.id}`,
        })),
    },
    {
      title: 'Formations',
      permission: 'catalog.view',
      find: (text) =>
        query(ENDPOINTS.catalog.courses, text, (item) => ({
          id: `course-${item.id}`,
          label: item.title,
          detail: labelOf(COURSE_STATUSES, item.publicationStatus).label,
          to: SPACE_ROUTES.team.course(item.id),
        })),
    },
  ],
  trainer: [
    {
      title: 'Mes sessions',
      find: (text) =>
        query(ENDPOINTS.cohorts.list, text, (item) => ({
          id: `cohort-${item.id}`,
          label: item.name,
          detail: item.sessionLabel,
          to: SPACE_ROUTES.trainer.promotion(item.id),
        })),
    },
    {
      title: 'Mes devoirs',
      find: (text) =>
        query(ENDPOINTS.assignments.list, text, (item) => ({
          id: `assignment-${item.id}`,
          label: item.title,
          detail: 'Devoir',
          to: SPACE_ROUTES.trainer.promotion(item.cohort?.id ?? item.cohort),
        })),
    },
  ],
  learner: [],
}

/** Groupes de résultats `{ title, items }` ; une source en erreur est ignorée, les autres s'affichent. */
export async function searchSpace({ space, permissions = [], text }) {
  const sources = (SOURCES[space] ?? []).filter((source) => !source.permission || permissions.includes(source.permission))
  const results = await Promise.allSettled(sources.map((source) => source.find(text)))
  if (results.length && results.every((result) => result.status === 'rejected')) throw results[0].reason
  return results
    .map((result, index) => ({ title: sources[index].title, items: result.status === 'fulfilled' ? result.value : [] }))
    .filter((group) => group.items.length)
}

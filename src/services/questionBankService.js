import { apiClient } from './api/client'
import { ENDPOINTS } from './api/endpoints'
import { listAll } from './spaceFormat'

/**
 * Banque de questions par formation et par thème (PED-008). Le serveur limite un formateur aux
 * formations de ses sessions ; la pédagogie voit toutes les banques.
 */

const normalize = (item) => ({
  id: item.id,
  courseId: item.course.id,
  course: item.course.title,
  theme: item.theme,
  text: item.text,
  choices: item.choices,
  points: Number(item.points),
  explanation: item.explanation,
  author: item.author?.fullName ?? null,
  updatedAt: item.updatedAt,
})

export async function listBankQuestions({ courseId, theme = '', search = '' } = {}) {
  const params = { course: courseId }
  if (theme) params.theme = theme
  if (search.trim()) params.search = search.trim()
  return (await listAll(ENDPOINTS.questionBank.list, params)).map(normalize)
}

/** Thèmes déjà utilisés dans la banque d'une formation, avec leur nombre de questions. */
export async function listBankThemes(courseId) {
  const { data } = await apiClient.get(ENDPOINTS.questionBank.themes, { params: { course: courseId } })
  return data
}

/** `questions` au format de l'API d'un quiz (`text`, `choices`, `points`, `explanation`). */
export async function addToBank(courseId, theme, questions) {
  const { data } = await apiClient.post(ENDPOINTS.questionBank.list, {
    course: courseId,
    questions: questions.map((question) => ({ ...question, theme })),
  })
  return data.map(normalize)
}

export async function deleteBankQuestion(id) {
  await apiClient.delete(ENDPOINTS.questionBank.detail(id))
}

import { parseIsoDate } from '@/utils/format'
import { apiClient } from './api/client'
import { ENDPOINTS } from './api/endpoints'
import { listAll, toDate, toNumber } from './spaceFormat'

/**
 * Organisation de l'académie : formations (catalogue interne), sessions, promotions, salles et
 * affectation des formateurs. Le serveur applique les cycles de vie, les droits et la journalisation ;
 * ce module transmet les demandes et met les réponses en forme, sans règle métier.
 */

const amountOrNull = (value) => (value === '' || value === null || value === undefined ? null : Number(value))
const textOrNull = (value) => (value ? value : null)

/* ---------- Formations ---------- */

/** Filières du catalogue, y compris celles sans formation publiée (route interne, `catalog.view`). */
export async function getCategories() {
  const { data } = await apiClient.get(ENDPOINTS.catalog.categories)
  return data.map((item) => ({ value: item.id, label: item.label }))
}

function normalizeCourse(course) {
  return {
    ...course,
    referenceRegistrationFee: toNumber(course.referenceRegistrationFee),
    referenceMonthlyFee: toNumber(course.referenceMonthlyFee),
    status: course.publicationStatus,
    publishedAt: toDate(course.publishedAt),
    updatedAt: toDate(course.updatedAt),
    modules: (course.modules ?? []).map((module) => ({ ...module })),
  }
}

export async function listCourses({ status = 'all', search = '', category = '', excludeArchived = false } = {}) {
  const items = await listAll(ENDPOINTS.catalog.courses, {
    ...(status !== 'all' && { status }),
    ...(category && { category }),
    ...(search.trim() && { search: search.trim() }),
    ordering: 'order',
  })
  // Onglet « Actives » de l'équipe : les formations archivées ont leur propre onglet.
  return items.filter((item) => !excludeArchived || item.publicationStatus !== 'archived').map(normalizeCourse)
}

export async function getCourse(id) {
  try {
    const { data } = await apiClient.get(ENDPOINTS.catalog.course(id))
    return normalizeCourse(data)
  } catch (error) {
    if (error.status === 404) return null
    throw error
  }
}

/** Champs modifiables d'une formation ; les montants vides signifient « tarif communiqué sur demande ». */
function coursePayload(values) {
  const payload = { ...values }
  for (const key of ['referenceRegistrationFee', 'referenceMonthlyFee']) {
    if (key in payload) payload[key] = amountOrNull(payload[key])
  }
  return payload
}

export async function createCourse(values) {
  const { data } = await apiClient.post(ENDPOINTS.catalog.courses, coursePayload(values))
  return normalizeCourse(data)
}

export async function updateCourse(id, values) {
  const { data } = await apiClient.patch(ENDPOINTS.catalog.course(id), coursePayload(values))
  return normalizeCourse(data)
}

/** Visuel public de la formation : `null` le retire. */
export async function updateCourseImage(id, file) {
  const body = file ? new FormData() : { image: null }
  if (file) body.append('image', file)
  const { data } = await apiClient.patch(ENDPOINTS.catalog.course(id), body)
  return normalizeCourse(data)
}

/** Copie en brouillon de la fiche, du programme et des conditions d'attestation. */
export async function duplicateCourse(id, { title, code }) {
  const { data } = await apiClient.post(ENDPOINTS.catalog.courseAction(id, 'duplicate'), { title, code })
  return normalizeCourse(data)
}

/** `action` : submit | publish | suspend | archive (motif pour les deux dernières). */
export async function courseTransition(id, action, reason = '') {
  const { data } = await apiClient.post(ENDPOINTS.catalog.courseAction(id, action), reason ? { reason } : {})
  return normalizeCourse(data)
}

export async function deleteDraftCourse(id) {
  await apiClient.delete(ENDPOINTS.catalog.course(id))
}

export async function addModule(courseId, values) {
  const { data } = await apiClient.post(ENDPOINTS.catalog.modules(courseId), values)
  return data
}

export async function updateModule(courseId, moduleId, values) {
  const { data } = await apiClient.patch(ENDPOINTS.catalog.module(courseId, moduleId), values)
  return data
}

export async function deleteModule(courseId, moduleId) {
  await apiClient.delete(ENDPOINTS.catalog.module(courseId, moduleId))
}

export async function reorderModules(courseId, moduleIds) {
  const { data } = await apiClient.post(ENDPOINTS.catalog.reorder(courseId), { modules: moduleIds })
  return data
}

export async function getCriteria(courseId) {
  const { data } = await apiClient.get(ENDPOINTS.catalog.courseAction(courseId, 'certification-criteria'))
  return { ...data, minAttendanceRate: toNumber(data.minAttendanceRate), minAverage: toNumber(data.minAverage) }
}

export async function updateCriteria(courseId, values) {
  const { data } = await apiClient.put(ENDPOINTS.catalog.courseAction(courseId, 'certification-criteria'), values)
  return { ...data, minAttendanceRate: toNumber(data.minAttendanceRate), minAverage: toNumber(data.minAverage) }
}

/* ---------- Sessions ---------- */

function normalizeSession(session) {
  return {
    id: session.id,
    course: session.courseDetail,
    label: session.label,
    startDate: session.startDate,
    endDate: session.endDate,
    start: parseIsoDate(session.startDate),
    end: parseIsoDate(session.endDate),
    mode: session.deliveryMode,
    capacity: session.capacity,
    status: session.status,
    registrationOpen: session.registrationOpen,
    registrationFee: toNumber(session.registrationFee),
    monthlyFee: toNumber(session.monthlyFee),
    installmentsCount: session.installmentsCount,
    firstInstallmentDate: session.firstInstallmentDate ?? '',
    registrationFeeDue: session.registrationFeeDue,
    partialPaymentAllowed: session.partialPaymentAllowed,
    otherFees: session.otherFees ?? [],
    cohortsCount: session.cohortsCount,
    // Une session = une session : organisation (salle, jours, horaires) et état de clôture.
    organisation: normalizeOrganisation(session.cohort),
  }
}

function normalizeOrganisation(cohort) {
  if (!cohort) return null
  return {
    cohortId: cohort.id,
    status: cohort.status,
    room: cohort.room,
    roomName: cohort.roomName,
    weekdays: cohort.weekdays ?? [],
    startTime: cohort.startTime?.slice(0, 5) ?? '',
    endTime: cohort.endTime?.slice(0, 5) ?? '',
  }
}

export async function listCourseSessions(courseId) {
  return (await listAll(ENDPOINTS.sessions.list, { course: courseId })).map(normalizeSession)
}

export async function getSession(id) {
  const { data } = await apiClient.get(ENDPOINTS.organization.session(id))
  return normalizeSession(data)
}

/** Formulaire → API (dates `AAAA-MM-JJ`). Tarifs laissés vides à la création : ceux de la formation. */
function sessionPayload(values, { creating }) {
  const payload = {
    label: values.label,
    startDate: values.startDate,
    endDate: values.endDate,
    deliveryMode: values.mode,
    capacity: values.capacity === '' ? null : Number(values.capacity),
    ...(values.registrationOpen !== undefined && { registrationOpen: values.registrationOpen }),
    installmentsCount: values.installmentsCount === '' ? null : Number(values.installmentsCount),
    firstInstallmentDate: textOrNull(values.firstInstallmentDate),
    registrationFeeDue: values.registrationFeeDue,
    partialPaymentAllowed: values.partialPaymentAllowed,
    otherFees: values.otherFees.map((fee) => ({ label: fee.label.trim(), amount: Number(fee.amount) })),
    ...(values.reason && { reason: values.reason }),
    ...(values.weekdays !== undefined && {
      room: values.room ? Number(values.room) : null,
      weekdays: values.weekdays,
      startTime: values.startTime || null,
      endTime: values.endTime || null,
    }),
  }
  for (const key of ['registrationFee', 'monthlyFee']) {
    if (!(creating && values[key] === '')) payload[key] = amountOrNull(values[key])
  }
  if (creating) payload.course = Number(values.course)
  return payload
}

export async function createSession(values) {
  const { data } = await apiClient.post(ENDPOINTS.sessions.list, sessionPayload(values, { creating: true }))
  return normalizeSession(data)
}

export async function updateSession(id, values) {
  const { data } = await apiClient.patch(ENDPOINTS.organization.session(id), sessionPayload(values, { creating: false }))
  return normalizeSession(data)
}

/** Ouverture ou fermeture des préinscriptions, sans toucher au reste. */
export async function setRegistrationOpen(id, open) {
  const { data } = await apiClient.patch(ENDPOINTS.organization.session(id), { registrationOpen: open })
  return normalizeSession(data)
}

/** `action` : publish | start | suspend | close | archive (motif obligatoire pour suspendre). */
export async function sessionTransition(id, action, reason = '') {
  const { data } = await apiClient.post(ENDPOINTS.organization.sessionAction(id, action), reason ? { reason } : {})
  return normalizeSession(data)
}

export async function deleteDraftSession(id) {
  await apiClient.delete(ENDPOINTS.organization.session(id))
}

/* ---------- Groupe d'apprenants de la session (formateurs, avancement) ---------- */

function normalizeCohort(cohort) {
  return {
    id: cohort.id,
    session: cohort.session,
    name: cohort.name,
    shortName: cohort.shortName,
    room: cohort.room,
    weekdays: cohort.weekdays ?? [],
    startTime: cohort.startTime?.slice(0, 5) ?? '',
    endTime: cohort.endTime?.slice(0, 5) ?? '',
    status: cohort.status,
    assignments: (cohort.assignments ?? []).map((item) => ({
      id: item.id,
      trainerId: item.trainer,
      trainerName: item.trainerName,
      role: item.role,
      start: parseIsoDate(item.startDate),
      end: parseIsoDate(item.endDate),
      isActive: item.isActive,
    })),
  }
}

export async function getCohort(id) {
  const { data } = await apiClient.get(ENDPOINTS.cohorts.detail(id))
  return normalizeCohort(data)
}

export async function assignTrainer(cohortId, { trainerId, role, startDate }) {
  await apiClient.post(ENDPOINTS.organization.cohortTrainers(cohortId), { trainer: Number(trainerId), role, startDate })
}

export async function endAssignment(cohortId, assignmentId, endDate) {
  await apiClient.post(ENDPOINTS.organization.endAssignment(cohortId, assignmentId), { endDate })
}

/* ---------- Salles et formateurs ---------- */

export async function listRooms() {
  const { data } = await apiClient.get(ENDPOINTS.organization.rooms)
  return data
}

export async function saveRoom(room) {
  const body = { name: room.name, capacity: room.capacity === '' ? null : Number(room.capacity), isActive: room.isActive }
  const { data } = room.id
    ? await apiClient.patch(ENDPOINTS.organization.room(room.id), body)
    : await apiClient.post(ENDPOINTS.organization.rooms, body)
  return data
}

export async function listTrainers() {
  const items = await listAll(ENDPOINTS.organization.trainers, { status: 'active' })
  return items.map((item) => ({ value: String(item.id), label: item.fullName ?? `${item.firstName} ${item.lastName}`.trim() }))
}

/* ---------- Propositions de contenu des formateurs ---------- */

const PROPOSAL_STATUSES = { pending: 'À relire', accepted: 'Acceptée', rejected: 'Refusée', withdrawn: 'Retirée' }

function normalizeProposal(item) {
  return {
    ...item,
    statusLabel: PROPOSAL_STATUSES[item.status] ?? item.status,
    author: item.author?.fullName ?? null,
    reviewedBy: item.reviewedBy?.fullName ?? null,
    createdAt: toDate(item.createdAt),
    reviewedAt: toDate(item.reviewedAt),
  }
}

/** Propositions : celles du formateur connecté, ou toutes pour l'équipe (filtres `course`, `status`). */
export async function listProposals({ course, status } = {}) {
  const items = await listAll(ENDPOINTS.catalog.proposals, { ...(course && { course }), ...(status && { status }) })
  return items.map(normalizeProposal)
}

/** `fields` : champs de la fiche ; `modules` : [{ id?, title, summary, topics, durationLabel }]. */
export async function saveProposal(id, { courseId, message, fields, modules }) {
  const payload = { message, fields, modules }
  const { data } = id
    ? await apiClient.patch(ENDPOINTS.catalog.proposal(id), payload)
    : await apiClient.post(ENDPOINTS.catalog.proposals, { course: courseId, ...payload })
  return normalizeProposal(data)
}

export async function proposalAction(id, action, note = '') {
  const { data } = await apiClient.post(ENDPOINTS.catalog.proposalAction(id, action), action === 'withdraw' ? {} : { note })
  return normalizeProposal(data)
}

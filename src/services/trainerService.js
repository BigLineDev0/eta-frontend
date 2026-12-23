import { env } from '@/config/env'
import { MODULE_TRACK_STATES } from '@/config/statusLabels'
import { parseIsoDate } from '@/utils/format'
import { apiClient } from './api/client'
import { ENDPOINTS } from './api/endpoints'
import { normalizeAnnouncement } from './announcementService'
import { isoDay, listAll, normalizeSeance, toDate, toNumber } from './spaceFormat'

/**
 * Espace formateur branché sur l'API. Le serveur ne renvoie que les promotions affectées au formateur
 * connecté et calcule moyennes, taux, statuts et droits (`can_record`…) : ce module se limite à
 * réunir les réponses utiles à un écran et à convertir les formats pour l'affichage.
 */

/* ---------- Promotions ---------- */

function normalizeModules(modules = []) {
  return [...modules]
    .sort((a, b) => a.order - b.order)
    .map((module) => ({
      id: module.module,
      index: module.order - 1,
      title: module.title,
      status: module.status,
      state: MODULE_TRACK_STATES[module.status] ?? 'upcoming',
    }))
}

function normalizeResults(data) {
  return {
    studentsCount: data.studentsCount,
    assignmentsDue: data.assignmentsDue,
    assignmentsPublished: data.assignmentsPublished,
    average: toNumber(data.average),
    completionRate: toNumber(data.completionRate),
    students: (data.students ?? []).map((row) => ({
      enrollmentId: row.enrollment,
      student: row.student,
      enrollmentStatus: row.enrollmentStatus,
      average: toNumber(row.average),
      gradedCount: row.gradedCount,
      submittedCount: row.submittedCount,
      lateCount: row.lateCount,
      missingCount: row.missingCount,
      mandatoryMissing: row.mandatoryMissing ?? [],
    })),
  }
}

/** Promotion : résumé de la liste, détail (session, programme) et, si demandé, résultats. */
async function cohortOverview(summary, { results = true } = {}) {
  const [detail, outcome] = await Promise.all([
    apiClient.get(ENDPOINTS.cohorts.detail(summary.id)).then(({ data }) => data),
    results ? apiClient.get(ENDPOINTS.cohorts.results(summary.id)).then(({ data }) => normalizeResults(data)) : null,
  ])
  const session = detail.sessionDetail
  return {
    id: summary.id,
    name: summary.name,
    shortName: summary.shortName || summary.name,
    course: summary.course,
    room: summary.roomName ?? 'Salle à confirmer',
    status: summary.status,
    studentsCount: summary.studentsCount,
    session: { label: session.label, start: parseIsoDate(session.startDate), end: parseIsoDate(session.endDate), status: session.status },
    modules: normalizeModules(detail.modules),
    results: outcome,
  }
}

/** Promotions du formateur (en cours d'abord), avec programme et résultats. */
export async function getMyCohorts({ activeOnly = false } = {}) {
  const list = await listAll(ENDPOINTS.cohorts.list, activeOnly ? { status: 'active' } : {})
  const overviews = await Promise.all(list.map((summary) => cohortOverview(summary)))
  const rank = { active: 0, closed: 1, archived: 2 }
  return overviews.sort((a, b) => (rank[a.status] ?? 3) - (rank[b.status] ?? 3) || (b.session.start ?? 0) - (a.session.start ?? 0))
}

/**
 * Fiche d'une session : apprenants (avec leur taux d'assiduité calculé par le serveur), résultats
 * et devoirs. `null` si la session n'est pas affectée au formateur.
 */
export async function getCohortFile(cohortId) {
  const list = await listAll(ENDPOINTS.cohorts.list)
  const summary = list.find((item) => String(item.id) === String(cohortId))
  if (!summary) return null
  const [cohort, students, assignments] = await Promise.all([
    cohortOverview(summary),
    apiClient.get(ENDPOINTS.cohorts.students(summary.id)).then(({ data }) => data),
    listAll(ENDPOINTS.assignments.list, { cohort: summary.id }),
  ])
  const attendance = await Promise.all(
    students.map((row) =>
      apiClient
        .get(ENDPOINTS.attendance.history, { params: { enrollment: row.id } })
        .then(({ data }) => ({ rate: data.rate, counts: data.counts }))
        .catch(() => ({ rate: null, counts: null })),
    ),
  )
  const results = Object.fromEntries(cohort.results.students.map((row) => [row.enrollmentId, row]))
  return {
    cohort,
    students: students.map((row, index) => ({
      enrollmentId: row.id,
      id: row.student.id,
      name: row.student.fullName,
      reference: row.student.reference,
      enrollmentStatus: row.status,
      participation: row.participationStatus,
      attendanceRate: attendance[index].rate,
      attendanceCounts: attendance[index].counts,
      results: results[row.id] ?? null,
    })),
    assignments: assignments.map(normalizeAssignment).sort((a, b) => b.due - a.due),
  }
}

function normalizeAssignment(item) {
  return {
    id: item.id,
    title: item.title,
    kind: item.kind,
    status: item.status,
    due: toDate(item.dueAt),
    isMandatory: item.isMandatory,
    isQuiz: item.submissionMode === 'quiz',
    submittedCount: item.submittedCount ?? 0,
    toGradeCount: item.toGradeCount ?? 0,
  }
}

/* ---------- Devoirs (PED-005, PED-010) ---------- */

/**
 * Nouveau devoir, en brouillon ; `publish` le publie aussitôt (les apprenants attendus sont notifiés).
 * `rubric` : critères `{ label, points? }` de la grille d'évaluation ; `questions` : celles d'un quiz en
 * ligne. `draftId` : brouillon d'un premier envoi interrompu, repris au lieu d'en créer un second.
 */
export async function createAssignment({ cohortId, publish, questions = null, draftId = null, onDraft, ...fields }) {
  const body = {
    module: fields.moduleId || null,
    title: fields.title,
    instructions: fields.instructions,
    kind: fields.kind,
    dueAt: fields.dueAt.toISOString(),
    maxScore: fields.maxScore,
    submissionMode: fields.submissionMode,
    rubric: fields.rubric,
    isMandatory: fields.isMandatory,
  }
  const { data } = draftId
    ? await apiClient.patch(ENDPOINTS.assignments.detail(draftId), body)
    : await apiClient.post(ENDPOINTS.assignments.list, { cohort: cohortId, ...body })
  onDraft?.(data.id)
  if (questions) await saveQuizQuestions(data.id, questions)
  return publish ? publishAssignment(data.id) : normalizeAssignment(data)
}

/** Questions d'un quiz en ligne, bonnes réponses et réussite comprises. */
export async function getQuiz(assignmentId) {
  const { data } = await apiClient.get(ENDPOINTS.assignments.questions(assignmentId))
  return { ...data, questions: data.questions.map((question) => ({ ...question, points: toNumber(question.points) })) }
}

/** Remplace toutes les questions ; refusé par le serveur dès qu'un apprenant a répondu. */
export async function saveQuizQuestions(assignmentId, questions) {
  await apiClient.put(ENDPOINTS.assignments.questions(assignmentId), { questions })
}

/** Autres quiz en ligne des promotions du formateur, dont les questions peuvent être reprises. */
export async function listQuizzes() {
  const items = await listAll(ENDPOINTS.assignments.list, { kind: 'quiz' })
  return items
    .filter((item) => item.submissionMode === 'quiz')
    .map((item) => ({ id: item.id, title: item.title, cohort: item.cohort.shortName || item.cohort.name }))
}

export async function publishAssignment(assignmentId) {
  const { data } = await apiClient.post(ENDPOINTS.assignments.publish(assignmentId))
  return normalizeAssignment(data)
}

/** Clôture : plus aucun dépôt possible. */
export async function closeAssignment(assignmentId) {
  const { data } = await apiClient.post(ENDPOINTS.assignments.close(assignmentId))
  return normalizeAssignment(data)
}

/* ---------- Ressources de la session (PED-001) ---------- */

function normalizeResource(item) {
  return {
    id: item.id,
    title: item.title,
    description: item.description,
    kind: item.kind,
    module: item.module ? { id: item.module.id, title: item.module.title } : null,
    url: item.url || null,
    hasFile: item.hasFile,
    fileType: item.fileType || null,
    fileSize: item.fileSize ?? null,
    isPublished: item.isPublished,
    author: item.author?.fullName ?? null,
    createdAt: toDate(item.createdAt),
  }
}

export async function getCohortResources(cohortId) {
  const items = await listAll(ENDPOINTS.resources.list, { cohort: cohortId })
  return items.map(normalizeResource).sort((a, b) => b.createdAt - a.createdAt)
}

/** Ressource : un fichier ou un lien (l'un des deux). Envoi en multipart pour le fichier. */
export async function createResource({ cohortId, moduleId, title, description, kind, file, url, publish }) {
  const form = new FormData()
  form.append('cohort', String(cohortId))
  if (moduleId) form.append('module', String(moduleId))
  form.append('title', title)
  form.append('description', description ?? '')
  form.append('kind', kind)
  if (file) form.append('file', file)
  if (url) form.append('url', url)
  form.append('is_published', publish ? 'true' : 'false')
  const { data } = await apiClient.post(ENDPOINTS.resources.list, form)
  return normalizeResource(data)
}

export async function setResourcePublished(resourceId, isPublished) {
  const { data } = await apiClient.patch(ENDPOINTS.resources.detail(resourceId), { isPublished })
  return normalizeResource(data)
}

/** Avancement d'un module (le serveur date le début et la fin). */
export async function setModuleProgress(cohortId, moduleId, status) {
  const { data } = await apiClient.patch(ENDPOINTS.cohorts.module(cohortId, moduleId), { status })
  return data.status
}

/* ---------- Séances et appel ---------- */

export async function getSeances(from, to, { cohort } = {}) {
  const items = await listAll(ENDPOINTS.seances.list, { from: isoDay(from), to: isoDay(to), ...(cohort && { cohort }) })
  return items.map(normalizeSeance).sort((a, b) => a.start - b.start)
}

/**
 * Promotions actives où le formateur peut planifier : programme (modules), modalité de la session,
 * horaires et salle habituels (préremplissage du formulaire ; le serveur applique ses propres défauts).
 */
export async function getPlanningCohorts() {
  const list = await listAll(ENDPOINTS.cohorts.list, { status: 'active' })
  const details = await Promise.all(list.map((summary) => apiClient.get(ENDPOINTS.cohorts.detail(summary.id)).then(({ data }) => data)))
  return details
    .map((detail, index) => ({
      id: detail.id,
      label: list[index].shortName || list[index].name,
      course: list[index].course?.title ?? '',
      room: list[index].roomName ?? null,
      deliveryMode: detail.sessionDetail.deliveryMode,
      startTime: detail.startTime ? detail.startTime.slice(0, 5) : '',
      endTime: detail.endTime ? detail.endTime.slice(0, 5) : '',
      weekdays: detail.weekdays ?? [],
      modules: normalizeModules(detail.modules),
    }))
    .sort((a, b) => a.label.localeCompare(b.label, 'fr'))
}

const seanceResult = (data) => ({ seance: normalizeSeance(data), warnings: data.warnings ?? [] })

/** Nouvelle séance (PLN-001) ; `warnings` : conflit de salle signalé sans bloquer. Les apprenants sont notifiés. */
export async function createSeance({ cohortId, moduleId, title, startsAt, endsAt, deliveryMode, onlineUrl }) {
  const { data } = await apiClient.post(ENDPOINTS.seances.list, {
    cohort: cohortId,
    module: moduleId || null,
    title,
    startsAt: startsAt.toISOString(),
    endsAt: endsAt.toISOString(),
    deliveryMode,
    onlineUrl,
  })
  return seanceResult(data)
}

/** Annulation motivée d'une séance à venir ; le motif n'est jamais montré aux apprenants. */
export async function cancelSeance(seanceId, reason) {
  const { data } = await apiClient.post(ENDPOINTS.seances.cancel(seanceId), { reason })
  return normalizeSeance(data)
}

/** Report : la séance passe « reportée » et une nouvelle séance est créée au créneau choisi. */
export async function postponeSeance(seanceId, { startsAt, endsAt, reason }) {
  const { data } = await apiClient.post(ENDPOINTS.seances.postpone(seanceId), {
    startsAt: startsAt.toISOString(),
    endsAt: endsAt.toISOString(),
    reason,
  })
  return seanceResult(data)
}

/** Séances d'une période d'après le rythme de la session ; `dryRun` : aperçu, rien n'est créé. */
export async function generateSeances({ cohortId, from, to, dryRun }) {
  const { data } = await apiClient.post(ENDPOINTS.seances.generate, { cohort: cohortId, from, to, dryRun })
  const slot = (item) => ({
    start: toDate(item.startsAt),
    end: toDate(item.endsAt),
    warnings: item.warnings ?? [],
    reason: item.reason ?? '',
  })
  return { created: data.created, planned: data.planned.map(slot), skipped: data.skipped.map(slot) }
}

/** Séances commencées dont l'appel n'est pas saisi (celle du jour comprise), de la plus ancienne à la plus récente. */
export async function getPendingRollCalls() {
  const items = await listAll(ENDPOINTS.seances.list, { attendancePending: true })
  return items.map(normalizeSeance).sort((a, b) => a.start - b.start)
}

/** Prochaine séance prévue qui n'est pas terminée (aujourd'hui ou plus tard). */
export async function getNextSeance(now = new Date()) {
  const items = await listAll(ENDPOINTS.seances.list, { from: isoDay(now), status: 'planned' })
  return (
    items
      .map(normalizeSeance)
      .sort((a, b) => a.start - b.start)
      .find((seance) => seance.end > now) ?? null
  )
}

function normalizeSheet(data, seance) {
  return {
    seance: normalizeSeance(seance),
    canRecord: data.canRecord,
    correctionRequiresReason: data.correctionRequiresReason,
    entries: data.entries.map((entry) => ({
      enrollmentId: entry.enrollment,
      name: entry.student.fullName,
      reference: entry.student.reference,
      enrollmentStatus: entry.enrollmentStatus,
      status: entry.status,
      comment: entry.comment ?? '',
      recordedAt: toDate(entry.recordedAt),
    })),
  }
}

/** Feuille d'appel et détail de la séance (la feuille n'en donne qu'un résumé, sans salle ni promotion). */
export async function getAttendanceSheet(seanceId) {
  const [sheet, seance] = await Promise.all([
    apiClient.get(ENDPOINTS.seances.attendance(seanceId)).then(({ data }) => data),
    apiClient.get(ENDPOINTS.seances.detail(seanceId)).then(({ data }) => data),
  ])
  return normalizeSheet(sheet, seance)
}

/** Saisie ou correction de l'appel : `entries` = [{ enrollmentId, status, comment }]. */
export async function saveAttendanceSheet(seanceId, { entries, reason = '' }) {
  const { data } = await apiClient.put(ENDPOINTS.seances.attendance(seanceId), {
    entries: entries.map((entry) => ({ enrollment: entry.enrollmentId, status: entry.status, comment: entry.comment ?? '' })),
    reason,
  })
  return data
}

/* ---------- Corrections ---------- */

function normalizeSubmission(item) {
  return {
    id: item.id,
    assignment: {
      id: item.assignment.id,
      title: item.assignment.title,
      kind: item.assignment.kind,
      cohortLabel: item.assignment.cohort ? item.assignment.cohort.shortName || item.assignment.cohort.name : null,
      module: item.assignment.module?.title ?? null,
      due: toDate(item.assignment.dueAt),
      maxScore: toNumber(item.assignment.maxScore),
    },
    enrollmentId: item.enrollment,
    student: item.student,
    link: item.link || null,
    fileHref: item.hasFile ? `${env.apiBaseUrl}${ENDPOINTS.submissions.file(item.id)}` : null,
    comment: item.comment,
    submittedAt: toDate(item.submittedAt),
    isLate: item.isLate,
    draft: item.grade
      ? {
          score: toNumber(item.grade.score),
          feedback: item.grade.feedback,
          rubricLevels: item.grade.rubricLevels ?? [],
        }
      : null,
  }
}

/** File de correction : rendus déposés sans note publiée, du plus ancien au plus récent. */
export async function getGradingQueue() {
  const items = await listAll(ENDPOINTS.submissions.toGrade)
  return items.map(normalizeSubmission)
}

/** Consignes et grille d'évaluation du devoir (critères définis par le formateur). */
export async function getAssignmentRubric(assignmentId) {
  const { data } = await apiClient.get(ENDPOINTS.assignments.detail(assignmentId))
  return {
    instructions: data.instructions,
    criteria: (data.rubric ?? []).map((criterion) => criterion.label),
    submissionMode: data.submissionMode,
  }
}

/** Note (brouillon si `publish` est faux) : la publication rend la note visible de l'apprenant. */
export async function gradeSubmission(submissionId, { score, feedback, rubricLevels, publish }) {
  const { data } = await apiClient.put(ENDPOINTS.submissions.grade(submissionId), {
    score: String(score),
    feedback,
    rubricLevels,
    publish,
  })
  return normalizeSubmission(data)
}

/* ---------- Suivi des apprenants ---------- */

function normalizeAlert(alert) {
  return {
    id: alert.id,
    enrollmentId: alert.enrollment.id,
    student: alert.enrollment.student,
    cohortId: alert.enrollment.cohort?.id ?? null,
    cohortLabel: alert.enrollment.cohort ? alert.enrollment.cohort.shortName || alert.enrollment.cohort.name : null,
    origin: alert.origin,
    state: alert.state,
    isOpen: alert.isOpen,
    openedAt: toDate(alert.openedAt),
    owner: alert.owner?.fullName ?? null,
    facts: (alert.facts ?? []).map((fact, index) => ({
      key: fact.fingerprint ?? `${index}`,
      label: fact.label,
      level: fact.level,
      observedAt: toDate(fact.observedAt),
      signals: fact.values?.labels ?? [],
      reportedBy: fact.reportedBy ?? null,
    })),
    events: (alert.events ?? []).map(normalizeEvent),
  }
}

function normalizeEvent(event) {
  return {
    id: event.id,
    kind: event.kind,
    payload: event.payload ?? {},
    text: event.text,
    author: event.author?.fullName ?? null,
    at: toDate(event.createdAt),
  }
}

/** Alertes ouvertes des apprenants du formateur, avec leur historique. */
export async function getOpenAlerts() {
  const list = await listAll(ENDPOINTS.retention.alerts, { isOpen: true })
  const details = await Promise.all(list.map((item) => apiClient.get(ENDPOINTS.retention.alert(item.id)).then(({ data }) => data)))
  return details.map(normalizeAlert).sort((a, b) => b.openedAt - a.openedAt)
}

/** Alertes ouvertes, sans leur historique (compteurs de l'accueil et des promotions). */
export async function listOpenAlerts() {
  const list = await listAll(ENDPOINTS.retention.alerts, { isOpen: true })
  return list.map(normalizeAlert)
}

/** Apprenants des sessions en cours, pour le signalement. */
export async function getActiveLearners() {
  const cohorts = await listAll(ENDPOINTS.cohorts.list, { status: 'active' })
  const lists = await Promise.all(
    cohorts.map((cohort) =>
      apiClient
        .get(ENDPOINTS.cohorts.students(cohort.id))
        .then(({ data }) =>
          data
            .filter((row) => ['confirmed', 'suspended'].includes(row.status))
            .map((row) => ({ enrollmentId: row.id, name: row.student.fullName, cohortLabel: cohort.shortName || cohort.name })),
        ),
    ),
  )
  return lists.flat().sort((a, b) => a.name.localeCompare(b.name, 'fr'))
}

/** Signalement : crée l'alerte ou complète l'alerte ouverte de l'apprenant (le serveur décide). */
export async function reportLearner({ enrollmentId, signals, comment }) {
  const { data } = await apiClient.post(ENDPOINTS.retention.alerts, { enrollment: enrollmentId, signals, comment })
  return normalizeAlert(data)
}

export async function addAlertNote(alertId, text) {
  const { data } = await apiClient.post(ENDPOINTS.retention.notes(alertId), { text })
  return normalizeEvent(data)
}

export async function giveAlertOpinion(alertId, { opinion, comment }) {
  const { data } = await apiClient.post(ENDPOINTS.retention.opinion(alertId), { opinion, comment })
  return normalizeEvent(data)
}

/* ---------- Annonces (ESP-005) ---------- */

/** Annonces d'une session du formateur, les plus récentes d'abord. */
export async function getCohortAnnouncements(cohortId) {
  const items = await listAll(ENDPOINTS.announcements.list, { cohort: cohortId })
  return items.map(normalizeAnnouncement)
}

/** Graphiques de l'accueil : assiduité par session et aux six dernières séances, calculées par le serveur. */
export async function getTrainerCharts() {
  const { data } = await apiClient.get(ENDPOINTS.dashboard.trainer)
  return {
    cohorts: data.cohorts.map((cohort) => ({ id: cohort.id, label: cohort.shortName || cohort.name, rate: cohort.attendanceRate })),
    seances: data.recentSeances.map((row) => ({
      id: row.id,
      start: toDate(row.startsAt),
      cohort: row.cohort.shortName || row.cohort.name,
      rate: row.rate,
    })),
  }
}

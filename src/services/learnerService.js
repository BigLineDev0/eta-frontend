import { env } from '@/config/env'
import { MODULE_TRACK_STATES } from '@/config/statusLabels'
import { parseIsoDate } from '@/utils/format'
import { apiClient } from './api/client'
import { ENDPOINTS } from './api/endpoints'
import { downloadFile } from './api/files'
import { isoDay, normalizeSeance, toDate, toNumber } from './spaceFormat'

/**
 * Espace apprenant branché sur l'API (`me/…`). Le serveur ne renvoie que les données de l'apprenant
 * connecté et calcule les statuts (devoirs, échéances, assiduité, conditions d'attestation) : les
 * fonctions ci-dessous ne font que convertir les formats (dates, montants) pour l'affichage.
 */

/** Inscription affichée dans l'espace : en cours (confirmée ou suspendue), sinon terminée, sinon la plus récente. */
const PRIORITY = ['confirmed', 'suspended', 'completed', 'withdrawn']

export function currentEnrollment(enrollments) {
  for (const status of PRIORITY) {
    const match = enrollments.find((item) => item.status === status)
    if (match) return match
  }
  return enrollments[0] ?? null
}

function normalizeEnrollment(item) {
  return {
    id: item.id,
    status: item.status,
    course: item.session.course,
    cohort: item.cohort,
    promotionLabel: item.cohort ? item.cohort.shortName || item.cohort.name : null,
    session: {
      label: item.session.label,
      status: item.session.status,
      start: parseIsoDate(item.session.startDate),
      end: parseIsoDate(item.session.endDate),
    },
  }
}

export async function getMyEnrollments() {
  const { data } = await apiClient.get(ENDPOINTS.me.enrollments)
  return data.map(normalizeEnrollment)
}

/* ---------- Programme et ressources ---------- */

function normalizeResource(resource) {
  return {
    ...resource,
    href: resource.hasFile ? `${env.apiBaseUrl}${ENDPOINTS.resources.download(resource.id)}` : resource.url,
  }
}

export async function getMyProgram(enrollment) {
  const { data } = await apiClient.get(ENDPOINTS.me.program)
  const program = data.find((item) => item.enrollment === enrollment.id)
  if (!program) return null
  return {
    progress: program.progress,
    modules: program.modules.map((module) => ({
      id: module.id,
      index: module.order - 1,
      title: module.title,
      topics: module.topics ?? [],
      topicsDone: module.topicsDone ?? [],
      state: MODULE_TRACK_STATES[module.status] ?? 'upcoming',
      resources: module.resources.map(normalizeResource),
    })),
    otherResources: (program.otherResources ?? []).map(normalizeResource),
  }
}

/** Leçon marquée (ou non) comme étudiée : repère personnel, sans effet sur les résultats. */
export async function setLessonDone({ enrollmentId, moduleId, topic, done }) {
  await apiClient.put(ENDPOINTS.me.lessons, { enrollment: enrollmentId, module: moduleId, topic, done })
}

/* ---------- Planning et présences ---------- */

/** Séances de la session entre deux jours inclus. */
export async function getMySeances(enrollment, from, to) {
  const { data } = await apiClient.get(ENDPOINTS.me.seances, { params: { from: isoDay(from), to: isoDay(to) } })
  return data.map(normalizeSeance).filter((seance) => !enrollment.cohort || seance.cohortId === enrollment.cohort.id)
}

export async function getMyAttendance(enrollment) {
  const { data } = await apiClient.get(ENDPOINTS.me.attendance)
  const item = data.find((entry) => entry.enrollment === enrollment.id)
  if (!item) return { rate: null, counts: { present: 0, late: 0, excused: 0, absent: 0 }, records: [] }
  return {
    rate: item.rate,
    counts: item.counts,
    records: item.records.map((record) => ({
      id: record.id,
      status: record.status,
      seance: { id: record.seance.id, title: record.seance.title, start: toDate(record.seance.startsAt) },
    })),
  }
}

/* ---------- Devoirs et notes ---------- */

function normalizeAssignment(assignment) {
  return {
    id: assignment.id,
    title: assignment.title,
    instructions: assignment.instructions,
    kind: assignment.kind,
    module: assignment.module,
    due: toDate(assignment.dueAt),
    maxScore: toNumber(assignment.maxScore),
    submissionMode: assignment.submissionMode,
    isMandatory: assignment.isMandatory,
  }
}

function normalizeWork(row) {
  return {
    assignment: normalizeAssignment(row.assignment),
    status: row.workStatus,
    canSubmit: row.canSubmit,
    submission: row.submission ? { ...row.submission, submittedAt: toDate(row.submission.submittedAt) } : null,
    grade: row.grade ? { score: toNumber(row.grade.score), feedback: row.grade.feedback } : null,
  }
}

export async function getMyAssignments(enrollment) {
  const { data } = await apiClient.get(ENDPOINTS.me.assignments, { params: { enrollment: enrollment.id } })
  return data.filter((row) => row.enrollment === enrollment.id).map(normalizeWork)
}

/** Dépôt ou remplacement d'un rendu : lien et/ou fichier, selon le mode du devoir. */
export async function submitAssignment(assignmentId, { link = '', file = null, comment = '' }) {
  const body = new FormData()
  body.append('link', link)
  body.append('comment', comment)
  if (file) body.append('file', file)
  const { data } = await apiClient.post(ENDPOINTS.me.submission(assignmentId), body)
  return normalizeWork(data)
}

/** Quiz en ligne : les bonnes réponses n'arrivent qu'avec la correction, après l'échéance. */
function normalizeQuiz(data) {
  return {
    work: normalizeWork(data.work),
    correctionAvailable: data.correctionAvailable,
    questions: data.questions.map((question) => ({ ...question, points: toNumber(question.points) })),
  }
}

export async function getMyQuiz(assignmentId) {
  const { data } = await apiClient.get(ENDPOINTS.me.quiz(assignmentId))
  return normalizeQuiz(data)
}

/** `answers` : `{ [idQuestion]: [rang des réponses cochées] }`. Une seule tentative, notée par le serveur. */
export async function submitQuiz(assignmentId, answers) {
  const { data } = await apiClient.post(ENDPOINTS.me.quiz(assignmentId), {
    answers: Object.entries(answers).map(([question, choices]) => ({ question: Number(question), choices })),
  })
  return normalizeQuiz(data)
}

export async function getMyGrades(enrollment) {
  const { data } = await apiClient.get(ENDPOINTS.me.grades)
  const item = data.find((entry) => entry.enrollment === enrollment.id)
  if (!item) return { average: null, items: [] }
  return {
    average: toNumber(item.average),
    items: item.grades.map((grade) => ({
      assignment: normalizeAssignment(grade.assignment),
      scoreOn20: toNumber(grade.scoreOn20),
      feedback: grade.feedback,
      publishedAt: toDate(grade.publishedAt),
    })),
  }
}

/* ---------- Annonces ---------- */

/** Annonces générales et de la session de l'inscription, les plus récentes d'abord (filtrées par le serveur). */
export async function getMyAnnouncements(enrollment, count = 6) {
  const { data } = await apiClient.get(ENDPOINTS.announcements.list, { params: { pageSize: 25 } })
  return data.results
    .filter((item) => !item.cohort || item.cohort.id === enrollment.cohort?.id)
    .slice(0, count)
    .map((item) => ({
      id: item.id,
      title: item.title,
      body: item.body,
      author: item.author?.fullName ?? 'Équipe ETA',
      at: toDate(item.publishedAt),
      editedAt: toDate(item.editedAt),
    }))
}

/* ---------- Paiements ---------- */

export async function getMyBilling(enrollment) {
  const { data } = await apiClient.get(ENDPOINTS.me.billing)
  const item = data.find((entry) => entry.enrollment.id === enrollment.id)
  if (!item) return null
  const balances = Object.fromEntries(
    Object.entries(item.balances).map(([key, value]) => [key, key.endsWith('count') ? value : toNumber(value)]),
  )
  // Reçus des paiements validés, rattachés aux échéances qu'ils ont réglées.
  const receipts = {}
  for (const payment of item.payments) {
    if (payment.status === 'cancelled' || !payment.receipt) continue
    for (const allocation of payment.allocations) {
      receipts[allocation.installment] = [...(receipts[allocation.installment] ?? []), payment.receipt]
    }
  }
  const pending = item.payments.filter((payment) => payment.status === 'pending_verification')
  return {
    balances,
    pendingCount: pending.length,
    installments: item.installments.map((installment) => ({
      id: installment.id,
      label: installment.label,
      due: parseIsoDate(installment.dueDate),
      amount: toNumber(installment.amountDue),
      paid: toNumber(installment.paidAmount),
      remaining: toNumber(installment.remaining),
      status: installment.status,
      daysLate: installment.daysLate,
      receipts: [...new Set(receipts[installment.id] ?? [])],
    })),
  }
}

/* ---------- Attestation ---------- */

/** Part atteinte d'un critère, pour la jauge : seuil, ou éléments faits sur le total. */
function ratioOf(criterion) {
  if (criterion.threshold !== null && criterion.value !== null && Number(criterion.threshold) > 0) {
    return Math.min(1, Number(criterion.value) / Number(criterion.threshold))
  }
  if (criterion.total) return criterion.done / criterion.total
  return criterion.met ? 1 : 0
}

export async function getMyCertificate(enrollment) {
  const { data } = await apiClient.get(ENDPOINTS.me.certificate)
  const item = data.find((entry) => entry.enrollment === enrollment.id)
  if (!item) return null
  return {
    state: item.state,
    allMet: item.allMet,
    paymentSettled: item.paymentSettled,
    paymentRemaining: item.paymentRemaining === null ? null : Number(item.paymentRemaining),
    criteria: item.criteria.map((criterion) => ({ ...criterion, ratio: ratioOf(criterion) })),
    certificate: item.certificate
      ? {
          ...item.certificate,
          issuedOn: parseIsoDate(item.certificate.issuedOn),
          revokedOn: parseIsoDate(item.certificate.revokedOn),
        }
      : null,
  }
}

/** Mon reçu en PDF (404 pour le reçu d'un autre apprenant). */
export function downloadMyReceipt(number) {
  return downloadFile(ENDPOINTS.me.receiptPdf(number), `recu-${number}.pdf`)
}

/** Mon attestation en PDF : délivrée et non révoquée seulement. */
export function downloadMyCertificate(number) {
  return downloadFile(ENDPOINTS.me.certificatePdf(number), `attestation-${number}.pdf`)
}

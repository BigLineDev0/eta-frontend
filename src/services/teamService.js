import { MODULE_TRACK_STATES } from '@/config/statusLabels'
import { parseIsoDate } from '@/utils/format'
import { apiClient } from './api/client'
import { ENDPOINTS } from './api/endpoints'
import { AUDIENCES, normalizeAnnouncement } from './announcementService'
import { downloadFile, fetchFile } from './api/files'
import { isoDay, listAll, normalizeSeance, toDate, toNumber } from './spaceFormat'

/**
 * Espace équipe branché sur l'API. Chaque route vérifie la permission du membre connecté et le
 * serveur calcule statuts, soldes, retards, critères et transitions possibles : ce module réunit les
 * réponses utiles à un écran et convertit les formats pour l'affichage, sans règle métier.
 */

const cohortLabel = (cohort) => (cohort ? cohort.shortName || cohort.name : null)
const page = async (url, params) => {
  const { data } = await apiClient.get(url, { params })
  return data
}

/* ---------- Demandes d'admission ---------- */

function ownerOf(lead) {
  return typeof lead.owner === 'object' && lead.owner ? lead.owner : (lead.ownerDetail ?? null)
}

function normalizeLead(lead) {
  return {
    id: lead.id,
    reference: lead.reference,
    status: lead.status,
    channel: lead.originChannel,
    name: lead.fullName,
    email: lead.email,
    phone: lead.phone,
    course: lead.course ?? lead.courseDetail ?? null,
    // Liste : `owner` est la personne ; fiche : `owner` est son identifiant et `ownerDetail` la personne.
    owner: ownerOf(lead)?.fullName ?? null,
    ownerId: ownerOf(lead)?.id ?? null,
    nextFollowUpAt: toDate(lead.nextFollowUpAt),
    possibleDuplicateOf: lead.possibleDuplicateOf,
    createdAt: toDate(lead.createdAt),
  }
}

function normalizeActivity(activity) {
  return {
    id: activity.id,
    kind: activity.kind,
    outcome: activity.outcome,
    text: activity.text,
    at: toDate(activity.occurredAt),
    author: activity.author?.fullName ?? null,
    fromStatus: activity.fromStatus || null,
    toStatus: activity.toStatus || null,
  }
}

/** Compteurs par statut (permission `lead.stats`). */
export async function getLeadSummary({ owner } = {}) {
  const params = owner === 'none' ? { unassigned: true } : owner ? { owner } : {}
  const { data } = await apiClient.get(ENDPOINTS.leads.summary, { params })
  return { total: data.total, byStatus: data.byStatus }
}

/** Une page de demandes, les plus récentes d'abord. */
export async function listLeads({ status, search, owner, pageNumber = 1 }) {
  const data = await page(ENDPOINTS.leads.list, {
    status: status || undefined,
    search: search || undefined,
    // `owner` : identifiant d'une personne, ou 'none' pour les demandes non attribuées.
    ...(owner === 'none' ? { unassigned: true } : owner ? { owner } : {}),
    page: pageNumber,
    pageSize: 25,
  })
  return { count: data.count, hasMore: Boolean(data.next), items: data.results.map(normalizeLead) }
}

/** Membres de l'équipe à qui une demande peut être attribuée (ADM-003). */
export async function listLeadOwners() {
  const { data } = await apiClient.get(ENDPOINTS.leads.owners)
  return data.map((person) => ({ id: person.id, name: person.fullName }))
}

/** Attribue la demande (`ownerId`), ou la libère (`null`). Le serveur vérifie la personne et notifie. */
export async function assignLead(id, ownerId) {
  await apiClient.patch(ENDPOINTS.leads.detail(id), { owner: ownerId })
}

/** Fiche d'une demande : détail et historique des échanges. */
export async function getLead(id) {
  const [detail, activities] = await Promise.all([
    apiClient.get(ENDPOINTS.leads.detail(id)).then(({ data }) => data),
    apiClient.get(ENDPOINTS.leads.activities(id)).then(({ data }) => data),
  ])
  const session = detail.preferredSessionDetail
  return {
    ...normalizeLead(detail),
    message: detail.message,
    situation: detail.situation,
    level: detail.level,
    preferredMode: detail.preferredMode,
    preferredSession: session ? { id: session.id, label: session.label, start: parseIsoDate(session.startDate) } : null,
    decisionComment: detail.decisionComment,
    decidedBy: detail.decidedBy?.fullName ?? null,
    decidedAt: toDate(detail.decidedAt),
    cancelReason: detail.cancelReason,
    enrollment: detail.enrollment,
    activities: activities.map(normalizeActivity),
  }
}

export async function logLeadExchange(id, { kind, outcome, text }) {
  await apiClient.post(ENDPOINTS.leads.activities(id), { kind, outcome, text })
}

export async function changeLeadStatus(id, { status, comment }) {
  await apiClient.post(ENDPOINTS.leads.status(id), { status, comment })
}

export async function decideLead(id, { decision, comment }) {
  await apiClient.post(ENDPOINTS.leads.decision(id), { decision, comment })
}

export async function cancelLead(id, reason) {
  await apiClient.post(ENDPOINTS.leads.cancel(id), { reason })
}

/** Sessions de la formation visée, ouvertes ou en cours, où l’on peut inscrire. */
export async function getConversionTargets(courseId) {
  const sessions = await listAll(ENDPOINTS.sessions.list, courseId ? { course: courseId } : {})
  return sessions
    .filter((session) => ['published', 'in_progress'].includes(session.status))
    .map((session) => ({
      id: session.id,
      label: session.label,
      start: parseIsoDate(session.startDate),
      status: session.status,
      capacity: session.capacity,
    }))
}

/**
 * « Accepter et inscrire » : décision, compte, inscription confirmée et échéancier, en une action
 * (le serveur vérifie droits, capacité et conditions de la session).
 */
export async function enrollLead(id, { session, comment = '', forceCapacity = false, reason = '' }) {
  const { data } = await apiClient.post(ENDPOINTS.leads.enroll(id), { session, comment, forceCapacity, reason })
  return data
}

/**
 * Inscrit et confirme des apprenants déjà enregistrés sur une session (tout ou rien). Le serveur nomme
 * l'apprenant qui bloque (déjà inscrit, capacité, session fermée).
 */
export async function enrollStudents({ session, students, forceCapacity = false, reason = '' }) {
  const { data } = await apiClient.post(ENDPOINTS.enrollments.group, { session, students, forceCapacity, reason })
  return data
}

/* ---------- Apprenants ---------- */

function normalizeEnrollment(enrollment) {
  return {
    id: enrollment.id,
    status: enrollment.status,
    participation: enrollment.participationStatus,
    confirmedAt: toDate(enrollment.confirmedAt),
    cohortId: enrollment.cohort?.id ?? null,
    cohortLabel: cohortLabel(enrollment.cohort),
    session: {
      id: enrollment.session.id,
      label: enrollment.session.label,
      start: parseIsoDate(enrollment.session.startDate),
      end: parseIsoDate(enrollment.session.endDate),
      status: enrollment.session.status,
    },
    course: enrollment.session.course,
  }
}

const ENROLLMENT_RANK = { confirmed: 0, suspended: 1, pending: 2, completed: 3, withdrawn: 4, cancelled: 5 }
/** Inscription mise en avant : la plus « vivante », puis la plus récente. */
const mainEnrollment = (enrollments) =>
  [...enrollments].sort(
    (a, b) => (ENROLLMENT_RANK[a.status] ?? 9) - (ENROLLMENT_RANK[b.status] ?? 9) || (b.session.start ?? 0) - (a.session.start ?? 0),
  )[0] ?? null

function normalizeStudent(student) {
  const enrollments = (student.enrollments ?? []).map(normalizeEnrollment)
  return {
    id: student.id,
    reference: student.reference,
    name: student.fullName,
    email: student.email,
    phone: student.phone,
    city: student.city,
    enrollments,
    main: mainEnrollment(enrollments),
  }
}

/** Promotions (toutes, pour les filtres), les sessions en cours d'abord. */
export async function getCohorts() {
  const cohorts = await listAll(ENDPOINTS.cohorts.list)
  const rank = { active: 0, closed: 1, archived: 2 }
  return cohorts
    .map((cohort) => ({
      id: cohort.id,
      label: cohortLabel(cohort),
      name: cohort.name,
      status: cohort.status,
      session: cohort.session,
      sessionLabel: cohort.sessionLabel,
      course: cohort.course,
      studentsCount: cohort.studentsCount,
      trainer: cohort.leadTrainer ?? null,
      room: cohort.roomName,
    }))
    .sort((a, b) => (rank[a.status] ?? 3) - (rank[b.status] ?? 3) || a.label.localeCompare(b.label, 'fr'))
}

/** Une page d'apprenants (recherche, promotion), avec les retards de paiement si `withFinance`. */
export async function listStudents({ search, cohort, pageNumber = 1, withFinance = false }) {
  const [data, overdue] = await Promise.all([
    page(ENDPOINTS.students.list, { search: search || undefined, cohort: cohort || undefined, page: pageNumber, pageSize: 25 }),
    withFinance ? listAll(ENDPOINTS.finance.overdue, cohort ? { cohort } : {}) : null,
  ])
  const late = {}
  for (const installment of overdue ?? []) {
    late[installment.enrollment.id] = (late[installment.enrollment.id] ?? 0) + 1
  }
  return {
    count: data.count,
    hasMore: Boolean(data.next),
    items: data.results.map((student) => {
      const item = normalizeStudent(student)
      return { ...item, overdueCount: withFinance && item.main ? (late[item.main.id] ?? 0) : null }
    }),
  }
}

/** Échéancier et paiements d'une inscription (finances). */
export async function getEnrollmentBilling(enrollmentId) {
  const { data } = await apiClient.get(ENDPOINTS.finance.billing(enrollmentId))
  return normalizeBilling(data)
}

function normalizeBilling(data) {
  const balances = Object.fromEntries(
    Object.entries(data.balances).map(([key, value]) => [key, key.endsWith('count') ? value : toNumber(value)]),
  )
  return {
    balances,
    installments: data.installments.map((installment) => ({
      id: installment.id,
      label: installment.label,
      due: parseIsoDate(installment.dueDate),
      amount: toNumber(installment.amountDue),
      paid: toNumber(installment.paidAmount),
      pending: toNumber(installment.pendingAmount),
      remaining: toNumber(installment.remaining),
      status: installment.status,
      daysLate: installment.daysLate,
    })),
    payments: (data.payments ?? []).map(normalizePayment),
  }
}

/**
 * Fiche d'un apprenant : dossier, inscriptions, et pour l'inscription choisie l'assiduité et les
 * résultats (pédagogie), l'échéancier (si `finance.view`) et les alertes (si `alert.view`).
 */
export async function getStudentFile(id, can) {
  let detail
  try {
    detail = (await apiClient.get(ENDPOINTS.students.detail(id))).data
  } catch (error) {
    if (error.status === 404) return null
    throw error
  }
  const student = {
    ...normalizeStudent(detail),
    situation: detail.situation,
    level: detail.level,
    account: detail.account,
    createdAt: toDate(detail.createdAt),
  }
  const main = student.main
  if (!main) return { student, attendance: null, results: null, billing: null, alerts: null }

  const hasCohort = Boolean(main.cohortId)
  const [attendance, results, billing, alerts] = await Promise.all([
    hasCohort && can('attendance.view')
      ? apiClient.get(ENDPOINTS.attendance.history, { params: { enrollment: main.id } }).then(({ data }) => data)
      : null,
    hasCohort && (can('grade.view') || can('grade.stats'))
      ? apiClient
          .get(ENDPOINTS.cohorts.results(main.cohortId))
          .then(({ data }) => data.students.find((row) => row.enrollment === main.id) ?? null)
      : null,
    can('finance.view') && main.status !== 'pending'
      ? apiClient.get(ENDPOINTS.finance.billing(main.id)).then(({ data }) => normalizeBilling(data))
      : null,
    can('alert.view') ? listAll(ENDPOINTS.retention.alerts, { enrollment: main.id }).then((list) => list.map(normalizeAlert)) : null,
  ])

  return {
    student,
    attendance: attendance && {
      rate: toNumber(attendance.rate),
      counts: attendance.counts,
      records: attendance.records.slice(0, 8).map((record) => ({
        id: record.id,
        status: record.status,
        title: record.seance.title || record.seance.module?.title || 'Séance',
        start: toDate(record.seance.startsAt),
        comment: record.comment,
      })),
    },
    results: results && {
      average: toNumber(results.average),
      gradedCount: results.gradedCount,
      submittedCount: results.submittedCount,
      lateCount: results.lateCount,
      missingCount: results.missingCount,
      mandatoryMissing: results.mandatoryMissing ?? [],
    },
    billing,
    alerts,
  }
}

/** Confirmation explicite d'une inscription : jamais déclenchée par un paiement. */
export async function confirmEnrollment(enrollmentId) {
  await apiClient.post(ENDPOINTS.enrollments.confirm(enrollmentId))
}

/* ---------- Sessions ---------- */

export async function getSessionsOverview() {
  const [sessions, cohorts] = await Promise.all([listAll(ENDPOINTS.sessions.list), getCohorts()])
  return sessions
    .map((session) => ({
      id: session.id,
      label: session.label,
      course: session.courseDetail,
      start: parseIsoDate(session.startDate),
      end: parseIsoDate(session.endDate),
      mode: session.deliveryMode,
      capacity: session.capacity,
      status: session.status,
      registrationOpen: session.registrationOpen,
      // Une session = une session : son groupe (formateur, effectif, clôture) et son organisation.
      cohort: cohorts.find((cohort) => cohort.session === session.id) ?? null,
      organisation: session.cohort
        ? {
            weekdays: session.cohort.weekdays ?? [],
            startTime: session.cohort.startTime?.slice(0, 5) ?? '',
            endTime: session.cohort.endTime?.slice(0, 5) ?? '',
            roomName: session.cohort.roomName,
          }
        : null,
    }))
    .sort((a, b) => (a.start ?? 0) - (b.start ?? 0))
}

/* ---------- Clôture d'une session (parcours G, PIL-007) ---------- */

/** Éléments à régler avant la clôture : bloquants, rendus sans note (dérogation), effets sur les inscriptions. */
export async function getCohortClosure(cohortId) {
  const { data } = await apiClient.get(ENDPOINTS.cohorts.closure(cohortId))
  const seance = (item) => ({ id: item.id, title: item.title, start: toDate(item.startsAt), end: toDate(item.endsAt) })
  return {
    status: data.status,
    canClose: data.canClose,
    waiverRequired: data.waiverRequired,
    pendingRollCalls: data.pendingRollCalls.map(seance),
    upcomingSeances: data.upcomingSeances.map(seance),
    pendingEnrollments: data.pendingEnrollments.map((item) => ({ id: item.id, studentName: item.studentName })),
    ungradedSubmissions: data.ungradedSubmissions.map((item) => ({
      id: item.id,
      assignmentTitle: item.assignmentTitle,
      studentName: item.studentName,
      submittedAt: toDate(item.submittedAt),
    })),
    toComplete: data.toComplete,
    suspended: data.suspended,
  }
}

export async function closeCohort(cohortId, { waiverReason = '' } = {}) {
  const { data } = await apiClient.post(ENDPOINTS.cohorts.close(cohortId), { waiverReason })
  return data
}

export async function archiveCohort(cohortId, { reason = '' } = {}) {
  const { data } = await apiClient.post(ENDPOINTS.cohorts.archive(cohortId), { reason })
  return data
}

/* ---------- Finances ---------- */

function normalizeSummary(data) {
  return {
    expected: toNumber(data.expected),
    collected: toNumber(data.collected),
    refunded: toNumber(data.refunded),
    pendingVerification: toNumber(data.pendingVerification),
    remaining: toNumber(data.remaining),
    totalPlanned: toNumber(data.totalPlanned),
    overdue: { amount: toNumber(data.overdue.amount), installments: data.overdue.installments, enrollments: data.overdue.enrollments },
    recoveryRate: toNumber(data.recoveryRate),
    asOf: parseIsoDate(data.overdue.asOf ?? data.period.to),
  }
}

export function normalizePayment(payment) {
  return {
    id: payment.id,
    reference: payment.reference,
    enrollmentId: payment.enrollment,
    student: payment.student?.fullName ?? null,
    amount: toNumber(payment.amount),
    paidOn: parseIsoDate(payment.paidOn),
    method: payment.method?.label ?? payment.method,
    externalReference: payment.externalReference,
    status: payment.status,
    receipt: payment.receipt,
    recordedBy: payment.recordedBy?.fullName ?? null,
    allocations: (payment.allocations ?? []).map((allocation) => allocation.label),
    cancelRequest: payment.cancelRequest
      ? {
          requestedBy: payment.cancelRequest.requestedBy?.fullName ?? null,
          requestedAt: toDate(payment.cancelRequest.requestedAt),
          reason: payment.cancelRequest.reason,
        }
      : null,
    refunds: (payment.refunds ?? []).map(normalizeRefund),
  }
}

function normalizeRefund(refund) {
  return {
    id: refund.id,
    payment: refund.payment,
    amount: toNumber(refund.amount),
    method: refund.method?.label ?? null,
    status: refund.status,
    reason: refund.reason,
    requestedBy: refund.requestedBy?.fullName ?? null,
    requestedAt: toDate(refund.requestedAt),
    decidedBy: refund.decidedBy?.fullName ?? null,
  }
}

/* ---------- Opérations sur les paiements (FIN-007, FIN-008) ---------- */

/** Validation d'un paiement « à vérifier », par une autre personne que l'auteur de la saisie. */
export async function verifyPayment(paymentId, reason) {
  const { data } = await apiClient.post(ENDPOINTS.finance.paymentAction(paymentId, 'verify'), { reason })
  return normalizePayment(data)
}

/** Annulation : immédiate le jour de la saisie, sinon demande soumise à l'administration (`requested`). */
export async function cancelPayment(paymentId, reason) {
  const { data } = await apiClient.post(ENDPOINTS.finance.paymentAction(paymentId, 'cancel'), { reason })
  return { payment: normalizePayment(data), requested: Boolean(data.cancellationRequested) }
}

export async function decideCancellation(paymentId, { approve, reason }) {
  const { data } = await apiClient.post(ENDPOINTS.finance.paymentAction(paymentId, approve ? 'approve-cancel' : 'reject-cancel'), {
    reason,
  })
  return normalizePayment(data)
}

/** Paiements dont l'annulation attend l'approbation de l'administration. */
export async function getCancellationRequests() {
  const items = await listAll(ENDPOINTS.finance.payments, { cancelRequested: true })
  return items.map(normalizePayment)
}

/** Paiements saisis en attente de vérification (si la double vérification est activée). */
export async function getPaymentsToVerify() {
  const items = await listAll(ENDPOINTS.finance.payments, { status: 'pending_verification' })
  return items.map(normalizePayment)
}

export async function requestRefund({ paymentId, amount, method, reason, externalReference }) {
  const { data } = await apiClient.post(ENDPOINTS.finance.refunds, { payment: paymentId, amount, method, reason, externalReference })
  return normalizeRefund(data)
}

export async function getRefundRequests() {
  const items = await listAll(ENDPOINTS.finance.refunds, { status: 'requested' })
  return items.map(normalizeRefund)
}

export async function decideRefund(refundId, { approve, reason }) {
  const { data } = await apiClient.post(ENDPOINTS.finance.refundAction(refundId, approve ? 'approve' : 'reject'), { reason })
  return normalizeRefund(data)
}

/* ---------- Relances (FIN-008) ---------- */

export async function getReminders(enrollmentId) {
  const items = await listAll(ENDPOINTS.finance.reminders, { enrollment: enrollmentId })
  return items
    .map((item) => ({
      id: item.id,
      installment: item.installment,
      kind: item.kind,
      channel: item.channel,
      outcome: item.outcome,
      note: item.note,
      occurredAt: toDate(item.occurredAt),
      nextFollowUpAt: toDate(item.nextFollowUpAt),
      author: item.author?.fullName ?? null,
    }))
    .sort((a, b) => b.occurredAt - a.occurredAt)
}

export async function recordReminder({ enrollmentId, installmentId, channel, outcome, note, nextFollowUpAt }) {
  const { data } = await apiClient.post(ENDPOINTS.finance.reminders, {
    enrollment: enrollmentId,
    installment: installmentId || null,
    channel,
    outcome,
    note,
    nextFollowUpAt: nextFollowUpAt ? nextFollowUpAt.toISOString() : null,
  })
  return data
}

function normalizeOverdue(installment) {
  return {
    id: installment.id,
    label: installment.label,
    due: parseIsoDate(installment.dueDate),
    amount: toNumber(installment.amountDue),
    remaining: toNumber(installment.remaining),
    pending: toNumber(installment.pendingAmount),
    daysLate: installment.daysLate,
    enrollmentId: installment.enrollment.id,
    student: installment.enrollment.student,
    cohortLabel: cohortLabel(installment.enrollment.cohort),
    lastReminderAt: toDate(installment.lastReminderAt),
  }
}

/** Synthèse financière (permission `finance.summary`), sur une session ou toute l'académie. */
export async function getFinanceSummary({ cohort, from, to } = {}) {
  const { data } = await apiClient.get(ENDPOINTS.finance.summary, {
    params: { cohort: cohort || undefined, from: from ? isoDay(from) : undefined, to: to ? isoDay(to) : undefined },
  })
  return normalizeSummary(data)
}

/** Échéances en retard (les plus anciennes d'abord) et derniers paiements (permission `finance.view`). */
export async function getFinanceDetail({ cohort, paymentsCount = 15 } = {}) {
  const scope = cohort ? { cohort } : {}
  const [overdue, payments] = await Promise.all([
    listAll(ENDPOINTS.finance.overdue, scope),
    page(ENDPOINTS.finance.payments, { ...scope, pageSize: paymentsCount, page: 1 }),
  ])
  return {
    overdue: overdue.map(normalizeOverdue).sort((a, b) => b.daysLate - a.daysLate),
    payments: payments.results.map(normalizePayment),
    paymentsCount: payments.count,
  }
}

/** Moyens de paiement configurés par l'académie (et s'ils exigent une référence). */
export async function getPaymentMethods() {
  const { data } = await apiClient.get(ENDPOINTS.finance.paymentMethods)
  return data.map((method) => ({ code: method.code, label: method.label, requiresReference: method.requiresReference }))
}

/** Répartition proposée par le serveur d'un montant sur les échéances de l'inscription. */
export async function previewPayment({ enrollment, amount }) {
  const { data } = await apiClient.post(ENDPOINTS.finance.paymentPreview, { enrollment, amount: String(amount) })
  return data.allocations.map((allocation) => ({
    installment: allocation.installment,
    label: allocation.label,
    amount: toNumber(allocation.amount),
    remainingAfter: toNumber(allocation.remainingAfter),
  }))
}

/** Enregistrement d'un paiement : validé tout de suite ou « à vérifier » selon le réglage de l'académie. */
export async function recordPayment({ enrollment, amount, paidOn, method, externalReference, note }) {
  const { data } = await apiClient.post(ENDPOINTS.finance.payments, {
    enrollment,
    amount: String(amount),
    paidOn: isoDay(paidOn),
    method,
    externalReference,
    note,
  })
  return { ...normalizePayment(data), receiptEmailed: Boolean(data.receiptEmailed), contact: data.contact ?? null }
}

/**
 * Envoi par e-mail d'un document à l'apprenant (adresse de son compte, jamais une adresse libre).
 * Renvoie `{ delivery, to }` : `sent`, `not_configured` (aucun serveur d'envoi) ou `failed`.
 */
export async function emailReceipt(number) {
  const { data } = await apiClient.post(ENDPOINTS.finance.receiptSend(number))
  return data
}

export function receiptFile(number) {
  return fetchFile(ENDPOINTS.finance.receiptPdf(number), `recu-${number}.pdf`)
}

export async function emailCertificate(id) {
  const { data } = await apiClient.post(ENDPOINTS.certificates.send(id))
  return data
}

export function certificateFile(certificate) {
  return fetchFile(ENDPOINTS.certificates.pdf(certificate.id), `attestation-${certificate.number}.pdf`)
}

/** Rappels automatiques du jour (même traitement que la tâche quotidienne, sans doublon). */
export async function runPaymentReminders() {
  const { data } = await apiClient.post(ENDPOINTS.finance.remindersRun)
  return { ...data, lastRunAt: toDate(data.lastRunAt) }
}

/* ---------- Suivi du décrochage ---------- */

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

function normalizeAction(action) {
  return {
    id: action.id,
    type: action.actionType,
    description: action.description,
    owner: action.owner?.fullName ?? null,
    due: parseIsoDate(action.dueDate),
    status: action.status,
    outcome: action.outcome,
    at: toDate(action.createdAt),
  }
}

export function normalizeAlert(alert) {
  return {
    id: alert.id,
    enrollmentId: alert.enrollment.id,
    student: alert.enrollment.student,
    cohortLabel: cohortLabel(alert.enrollment.cohort),
    participation: alert.enrollment.participationStatus,
    origin: alert.origin,
    state: alert.state,
    isOpen: alert.isOpen,
    openedAt: toDate(alert.openedAt),
    closedAt: toDate(alert.closedAt),
    owner: alert.owner?.fullName ?? null,
    facts: (alert.facts ?? []).map((fact, index) => ({
      key: fact.fingerprint ?? `${index}`,
      label: fact.label,
      level: fact.level,
      observedAt: toDate(fact.observedAt),
      signals: fact.values?.labels ?? [],
      reportedBy: fact.reportedBy ?? null,
    })),
    closingSummary: alert.closingSummary ?? '',
    closureReason: alert.closureReason ?? null,
    allowedTransitions: alert.allowedTransitions ?? [],
    canConfirmDropout: Boolean(alert.canConfirmDropout),
    events: (alert.events ?? []).map(normalizeEvent),
    actions: (alert.actions ?? []).map(normalizeAction),
  }
}

const alertDetail = (id) => apiClient.get(ENDPOINTS.retention.alert(id)).then(({ data }) => normalizeAlert(data))

/** Alertes ouvertes ou clôturées, avec historique, mesures et transitions possibles. */
export async function getAlerts({ open }) {
  const list = await listAll(ENDPOINTS.retention.alerts, { isOpen: open })
  const details = await Promise.all(list.map((item) => alertDetail(item.id)))
  return details.sort((a, b) => (open ? b.openedAt - a.openedAt : (b.closedAt ?? 0) - (a.closedAt ?? 0)))
}

/** Compteurs par état (permission `alert.stats`). */
export async function getAlertStats() {
  const { data } = await apiClient.get(ENDPOINTS.retention.stats)
  return { openByState: data.openByState ?? {}, closedByState: data.closedByState ?? {}, opened: data.opened }
}

export async function transitionAlert(id, { state, reason }) {
  await apiClient.post(ENDPOINTS.retention.transition(id), { state, reason })
  return alertDetail(id)
}

export async function planAlertAction(id, { actionType, description, owner, dueDate }) {
  await apiClient.post(ENDPOINTS.retention.actions(id), { actionType, description, owner, dueDate })
  return alertDetail(id)
}

export async function updateAlertAction(alertId, actionId, { status, outcome }) {
  await apiClient.patch(ENDPOINTS.retention.action(actionId), { status, outcome })
  return alertDetail(alertId)
}

export async function recordAlertContact(id, { channel, result, comment }) {
  await apiClient.post(ENDPOINTS.retention.contacts(id), { channel, result, comment })
  return alertDetail(id)
}

export async function addTeamAlertNote(id, text) {
  await apiClient.post(ENDPOINTS.retention.notes(id), { text })
  return alertDetail(id)
}

/** Abandon confirmé : décision humaine, avec une catégorie de motif (jamais déduite d'une absence). */
export async function confirmAlertDropout(id, { reasonCategory, comment }) {
  await apiClient.post(ENDPOINTS.retention.confirmDropout(id), { reasonCategory, comment })
  return alertDetail(id)
}

/* ---------- Attestations ---------- */

export async function getEligibility(cohortId) {
  const { data } = await apiClient.get(ENDPOINTS.certificates.eligibility, { params: { cohort: cohortId } })
  return {
    documentLabel: data.documentLabel,
    course: data.course,
    rows: data.rows.map((row) => ({
      enrollmentId: row.enrollment,
      student: row.student,
      enrollmentStatus: row.enrollmentStatus,
      state: row.state,
      allMet: row.allMet,
      participationMet: row.participationMet,
      waiverRequired: row.waiverRequired,
      canIssue: row.canIssue,
      criteria: row.criteria,
      paymentSettled: row.paymentSettled,
      paymentRemaining: row.paymentRemaining === null ? null : toNumber(row.paymentRemaining),
      certificate: row.certificate
        ? {
            id: row.certificate.id,
            number: row.certificate.number,
            status: row.certificate.status,
            documentLabel: row.certificate.documentLabel,
            issuedAt: toDate(row.certificate.issuedAt),
          }
        : null,
    })),
  }
}

/** Délivrance : décision explicite, avec motif de dérogation si un critère n'est pas rempli. */
/** Modèles d'attestation (ATT-006) ; les critères de chacun sont appliqués par le serveur. */
export const CERTIFICATE_KINDS = [
  { value: 'achievement', label: 'Attestation de réussite', hint: 'Tous les critères de la formation.' },
  { value: 'participation', label: 'Attestation de participation', hint: 'Assiduité et programme achevé, sans moyenne.' },
]

export async function issueCertificate({ enrollment, kind, waiverReason, mention }) {
  const payload = { enrollment, kind, confirm: true, waiverReason, mention: kind === 'participation' ? '' : mention }
  const { data } = await apiClient.post(ENDPOINTS.certificates.list, payload)
  return data
}

/* ---------- Accueil ---------- */

/** Séances d'une période, toutes promotions confondues. */
export async function getSeancesBetween(from, to) {
  const list = await listAll(ENDPOINTS.seances.list, { from: isoDay(from), to: isoDay(to) })
  return list.map(normalizeSeance).sort((a, b) => a.start - b.start)
}

/** Séances commencées dont l'appel n'est pas saisi, de la plus ancienne à la plus récente. */
export async function getPendingRollCalls() {
  const list = await listAll(ENDPOINTS.seances.list, { attendancePending: true })
  return list.map(normalizeSeance).sort((a, b) => a.start - b.start)
}

/** Sessions en cours avec programme (avancement des modules) et moyenne calculée par le serveur. */
export async function getActiveCohortsOverview({ withResults = true } = {}) {
  const cohorts = (await getCohorts()).filter((cohort) => cohort.status === 'active')
  return Promise.all(
    cohorts.map(async (cohort) => {
      const [detail, results] = await Promise.all([
        apiClient.get(ENDPOINTS.cohorts.detail(cohort.id)).then(({ data }) => data),
        withResults ? apiClient.get(ENDPOINTS.cohorts.results(cohort.id)).then(({ data }) => data) : null,
      ])
      return {
        ...cohort,
        modules: [...(detail.modules ?? [])]
          .sort((a, b) => a.order - b.order)
          .map((module) => ({
            id: module.module,
            index: module.order - 1,
            title: module.title,
            state: MODULE_TRACK_STATES[module.status] ?? 'upcoming',
          })),
        average: results ? toNumber(results.average) : null,
      }
    }),
  )
}

/** Alertes non clôturées, sans leur historique (accueil). */
export async function listOpenAlerts() {
  const list = await listAll(ENDPOINTS.retention.alerts, { isOpen: true })
  return list.map(normalizeAlert).sort((a, b) => b.openedAt - a.openedAt)
}

/** Nombre d'attestations aux critères remplis, en attente de validation, sur les promotions données. */
export async function countCertificatesToValidate(cohortIds) {
  const results = await Promise.all(cohortIds.map((id) => getEligibility(id)))
  return results.reduce((sum, data) => sum + data.rows.filter((row) => row.state === 'eligible').length, 0)
}

/** Demandes à traiter en premier : nouvelles et à contacter. */
export async function getLeadsToHandle() {
  const [fresh, toContact] = await Promise.all([listLeads({ status: 'new' }), listLeads({ status: 'to_contact' })])
  return {
    count: fresh.count + toContact.count,
    items: [...fresh.items, ...toContact.items].sort((a, b) => b.createdAt - a.createdAt).slice(0, 6),
  }
}

/* ---------- Pilotage ---------- */

/** Formations qui ont au moins une session (filtre du pilotage), par ordre alphabétique. */
export async function getSteeringCourses() {
  const sessions = await listAll(ENDPOINTS.sessions.list)
  const courses = new Map()
  for (const session of sessions) {
    if (session.courseDetail) courses.set(session.courseDetail.id, session.courseDetail)
  }
  return [...courses.values()].sort((a, b) => a.title.localeCompare(b.title, 'fr'))
}

/**
 * Vue globale de l'administrateur (direction, permission `dashboard.global`) : tous les indicateurs sont calculés par le
 * serveur ; un indicateur non calculable reste `null` et s'affiche « — ».
 */
export async function getDirectionDashboard({ course, from, to } = {}) {
  const { data } = await apiClient.get(ENDPOINTS.dashboard.direction, {
    params: { course: course || undefined, from: from ? isoDay(from) : undefined, to: to ? isoDay(to) : undefined },
  })
  return {
    period: { from: parseIsoDate(data.period.from), to: parseIsoDate(data.period.to) },
    headcount: data.headcount,
    leads: data.leads,
    attendance: data.attendance,
    success: data.success,
    dropouts: data.dropouts,
    alerts: { open: data.alerts.open, closedInPeriod: data.alerts.closedInPeriod, returnRate: data.alerts.returnRate },
    certificatesIssued: data.certificatesIssued,
    finance: normalizeSummary(data.finance),
    monthly: data.monthly.map(normalizeMonth),
  }
}

/** Mois « AAAA-MM » du serveur → { key, date, expected, collected } pour les graphiques. */
export function normalizeMonth(row) {
  const [year, month] = row.month.split('-').map(Number)
  return { key: row.month, date: new Date(year, month - 1, 1), expected: toNumber(row.expected), collected: toNumber(row.collected) }
}

/** Assiduité, moyenne et réalisation par session active (tableau de bord pédagogique, PIL-002). */
export async function getPedagogyCohortRates() {
  const { data } = await apiClient.get(ENDPOINTS.dashboard.pedagogy)
  return data.cohorts.map((cohort) => ({
    id: cohort.id,
    label: cohort.shortName || cohort.name,
    attendanceRate: cohort.attendanceRate,
    completionRate: cohort.completionRate,
  }))
}

/** Encaissé et attendu des six derniers mois (tableau de bord financier, PIL-002). */
export async function getCollectionsTrend() {
  const { data } = await apiClient.get(ENDPOINTS.dashboard.finance)
  return data.monthly.map(normalizeMonth)
}

/* ---------- Documents PDF ---------- */

/** Journal des paiements en CSV (FIN-012), filtré par session si besoin ; l'export est journalisé. */
export function exportPayments({ cohort } = {}) {
  return exportFinance(ENDPOINTS.finance.export, 'paiements', cohort)
}

export function exportInstallments({ cohort } = {}) {
  return exportFinance(ENDPOINTS.finance.exportInstallments, 'echeanciers', cohort)
}

export function exportRefunds({ cohort } = {}) {
  return exportFinance(ENDPOINTS.finance.exportRefunds, 'remboursements', cohort)
}

function exportFinance(endpoint, name, cohort) {
  return exportCsv(endpoint, name, { cohort })
}

/* ---------- Rapports du pilotage (PIL-004) : mêmes filtres que les tableaux de bord ---------- */

export function exportAttendanceReport(filters = {}) {
  return exportCsv(ENDPOINTS.dashboard.exportAttendance, 'presences', filters)
}

export function exportResultReport(filters = {}) {
  return exportCsv(ENDPOINTS.dashboard.exportResults, 'resultats', filters)
}

export function exportOverviewReport(filters = {}) {
  return exportCsv(ENDPOINTS.dashboard.exportOverview, 'vue-globale', filters)
}

function exportCsv(endpoint, name, filters) {
  const params = Object.entries(filters)
    .filter(([, value]) => value !== undefined && value !== null && value !== '')
    .map(([key, value]) => [key, value instanceof Date ? isoDay(value) : String(value)])
  const query = params.length ? `?${new URLSearchParams(params)}` : ''
  return downloadFile(`${endpoint}${query}`, `${name}-${isoDay(new Date())}.csv`)
}

/** Reçu en PDF (fonctions finances et administration). */
export function downloadReceipt(number) {
  return downloadFile(ENDPOINTS.finance.receiptPdf(number), `recu-${number}.pdf`)
}

/** Attestation en PDF (pédagogie et administration) ; une attestation révoquée porte la mention « RÉVOQUÉE ». */
export function downloadCertificate(certificate) {
  return downloadFile(ENDPOINTS.certificates.pdf(certificate.id), `attestation-${certificate.number}.pdf`)
}

/* ---------- Annonces (COM-001) ---------- */

export const ANNOUNCEMENT_AUDIENCES = Object.entries(AUDIENCES).map(([value, label]) => ({ value, label }))

/** Une page d'annonces (générales et de promotion), les plus récentes d'abord. */
export async function listAnnouncements({ scope = 'all', pageNumber = 1 } = {}) {
  const params = { page: pageNumber, pageSize: 20, ...(scope === 'general' ? { general: true } : scope !== 'all' ? { cohort: scope } : {}) }
  const data = await page(ENDPOINTS.announcements.list, params)
  return { count: data.count, hasMore: Boolean(data.next), items: data.results.map(normalizeAnnouncement) }
}

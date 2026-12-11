/**
 * Calculs dérivés des données d'exemple (ce que le backend fournira en phase 2) :
 * assiduité, moyennes, échéanciers, progression, files de travail.
 */
import { courseBySlug, LEARNERS, PROMOTIONS, SESSIONS, STAFF, TRAINERS } from './fixtures'
import { addDays, TODAY } from './time'

export const END_OF_TODAY = addDays(TODAY, 1)

/* ---------- Référentiels ---------- */
export const learnerById = (id) => LEARNERS.find((person) => person.id === id)
export const promotionById = (id) => PROMOTIONS.find((promotion) => promotion.id === id)
export const sessionOf = (promotion) => SESSIONS.find((session) => session.id === promotion.sessionId)
export const courseOf = (promotion) => courseBySlug(sessionOf(promotion).courseSlug)
export const trainerById = (id) => TRAINERS.find((trainer) => trainer.id === id)
export const personName = (id) => [...LEARNERS, ...TRAINERS, ...STAFF].find((person) => person.id === id)?.name ?? '—'
export const learnersOf = (promotionId) => LEARNERS.filter((person) => person.promotionId === promotionId)
export const activePromotions = () => PROMOTIONS.filter((promotion) => sessionOf(promotion).status === 'en-cours')
export const promotionsOfTrainer = (trainerId) => PROMOTIONS.filter((promotion) => promotion.trainerId === trainerId)

export const SESSION_STATES = {
  'en-cours': { label: 'En cours', tone: 'success' },
  planifiee: { label: 'Planifiée', tone: 'info' },
  cloturee: { label: 'Clôturée', tone: 'neutral' },
}

export const ENROLLMENT_STATES = {
  active: { label: 'En formation', tone: 'success' },
  terminee: { label: 'Parcours terminé', tone: 'neutral' },
  abandon: { label: 'Interruption confirmée', tone: 'danger' },
}

/* ---------- Présences ---------- */
export const ATTENDANCE_STATES = [
  { id: 'present', label: 'Présent', short: 'P', tone: 'success' },
  { id: 'retard', label: 'Retard', short: 'R', tone: 'warning' },
  { id: 'excuse', label: 'Absence justifiée', short: 'J', tone: 'neutral' },
  { id: 'absent', label: 'Absent', short: 'A', tone: 'danger' },
]
export const attendanceState = (id) => ATTENDANCE_STATES.find((item) => item.id === id)

/** Taux d'assiduité : présences et retards sur les séances dont l'appel est saisi (absences justifiées exclues). */
function rateOf(statuses) {
  const counted = statuses.filter((status) => status && status !== 'excuse')
  if (!counted.length) return null
  return counted.filter((status) => status === 'present' || status === 'retard').length / counted.length
}

export const attendanceHistory = (state, learnerId) =>
  state.seances
    .filter((seance) => seance.attendance && learnerId in seance.attendance)
    .map((seance) => ({ seance, status: seance.attendance[learnerId] }))

export const attendanceRate = (state, learnerId) => rateOf(attendanceHistory(state, learnerId).map((entry) => entry.status))

export const promotionAttendanceRate = (state, promotionId) =>
  rateOf(
    state.seances
      .filter((seance) => seance.promotionId === promotionId && seance.attendance)
      .flatMap((seance) => Object.values(seance.attendance)),
  )

/* ---------- Devoirs et résultats ---------- */
export const ASSIGNMENT_TYPES = { quiz: 'Quiz', exercice: 'Exercice', projet: 'Projet' }

export const assignmentsOf = (state, promotionId) => state.assignments.filter((assignment) => assignment.promotionId === promotionId)

/** Statut vu par l'apprenant : à rendre, en retard, rendu, corrigé. */
export function submissionStatus(assignment, learnerId) {
  const submission = assignment.submissions[learnerId] ?? { status: 'a-rendre' }
  if (submission.status === 'a-rendre' && assignment.due < new Date()) return { ...submission, status: 'en-retard' }
  return submission
}

export const SUBMISSION_STATES = {
  'a-rendre': { label: 'À rendre', tone: 'info' },
  'en-retard': { label: 'Non rendu', tone: 'danger' },
  rendu: { label: 'Rendu, en correction', tone: 'accent' },
  corrige: { label: 'Corrigé', tone: 'success' },
}

export function gradesOf(state, learnerId) {
  return state.assignments
    .filter((assignment) => assignment.submissions[learnerId]?.status === 'corrige')
    .map((assignment) => ({ assignment, ...assignment.submissions[learnerId] }))
    .sort((a, b) => b.assignment.due - a.assignment.due)
}

export function averageOf(grades) {
  if (!grades.length) return null
  return grades.reduce((sum, entry) => sum + entry.grade, 0) / grades.length
}

export const learnerAverage = (state, learnerId) => averageOf(gradesOf(state, learnerId))

export function promotionAverage(state, promotionId) {
  const averages = learnersOf(promotionId)
    .map((person) => learnerAverage(state, person.id))
    .filter((value) => value !== null)
  return averages.length ? averages.reduce((sum, value) => sum + value, 0) / averages.length : null
}

/** Rendus en attente de correction pour un ensemble de promotions. */
export const toGrade = (state, promotionIds) =>
  state.assignments
    .filter((assignment) => promotionIds.includes(assignment.promotionId))
    .flatMap((assignment) =>
      Object.entries(assignment.submissions)
        .filter(([, submission]) => submission.status === 'rendu')
        .map(([learnerId, submission]) => ({ assignment, learnerId, submission })),
    )
    .sort((a, b) => a.submission.submittedAt - b.submission.submittedAt)

/* ---------- Séances ---------- */
export const seancesOf = (state, promotionIds) => state.seances.filter((seance) => promotionIds.includes(seance.promotionId))

/** Séances passées ou du jour dont l'appel n'est pas saisi. */
export const pendingRollCalls = (state, promotionIds) =>
  seancesOf(state, promotionIds).filter((seance) => seance.status !== 'annulee' && !seance.attendance && seance.start < END_OF_TODAY)

export const nextSeance = (state, promotionIds, from = new Date()) =>
  seancesOf(state, promotionIds).find((seance) => seance.status !== 'annulee' && seance.end > from) ?? null

/* ---------- Progression du programme ---------- */
export function programProgress(promotion) {
  const course = courseOf(promotion)
  const total = course.program.length
  const done = Math.min(promotion.currentModule, total)
  return {
    course,
    total,
    done,
    ratio: done / total,
    modules: course.program.map((module, index) => ({
      ...module,
      index,
      state: index < promotion.currentModule ? 'done' : index === promotion.currentModule ? 'current' : 'upcoming',
    })),
  }
}

/* ---------- Échéanciers ---------- */
export const BILLING_STATES = {
  paye: { label: 'Réglée', tone: 'success' },
  retard: { label: 'En retard', tone: 'danger' },
  bientot: { label: 'À régler bientôt', tone: 'warning' },
  avenir: { label: 'À venir', tone: 'neutral' },
}

export function billingOf(state, learnerId) {
  const items = state.schedules
    .filter((item) => item.learnerId === learnerId)
    .map((item) => {
      const payment = state.payments.find((entry) => entry.scheduleId === item.id) ?? null
      let status = 'avenir'
      if (payment) status = 'paye'
      else if (item.due < TODAY) status = 'retard'
      else if (item.due < addDays(TODAY, 10)) status = 'bientot'
      return { ...item, payment, status }
    })
    .sort((a, b) => a.due - b.due)
  const expected = items.reduce((sum, item) => sum + item.amount, 0)
  const paid = items.filter((item) => item.payment).reduce((sum, item) => sum + item.payment.amount, 0)
  const late = items.filter((item) => item.status === 'retard')
  return { items, expected, paid, remaining: expected - paid, late, next: items.find((item) => !item.payment) ?? null }
}

/** Échéances en retard de tous les apprenants inscrits (hors abandons confirmés). */
export const lateItems = (state) =>
  LEARNERS.filter((person) => person.enrollmentStatus !== 'abandon')
    .flatMap((person) => billingOf(state, person.id).late.map((item) => ({ ...item, learner: person })))
    .sort((a, b) => a.due - b.due)

export const learnerAlerts = (state, learnerId) =>
  state.alerts.filter((alert) => alert.learnerId === learnerId && alert.status !== 'cloturee')

/* ---------- Alertes ---------- */
export const ALERT_LEVELS = { eleve: { label: 'Risque élevé', tone: 'danger' }, modere: { label: 'Vigilance', tone: 'warning' } }
export const ALERT_STATES = {
  ouverte: { label: 'Ouverte', tone: 'accent' },
  'en-suivi': { label: 'En suivi', tone: 'info' },
  cloturee: { label: 'Clôturée', tone: 'neutral' },
}
export const ALERT_SIGNALS = [
  'Absences répétées',
  'Retards fréquents',
  'Travaux non rendus',
  'Résultats en recul',
  'Baisse de participation',
]

/* ---------- Finances (équipe) ---------- */
const monthKey = (date) => `${date.getFullYear()}-${date.getMonth()}`

/** Encaissements et montants attendus par mois, sur les `count` derniers mois (mois en cours inclus, arrêté à aujourd'hui). */
export function monthlyFinance(state, { count = 6, learnerIds } = {}) {
  const months = Array.from({ length: count }, (_, index) => {
    const date = new Date(TODAY.getFullYear(), TODAY.getMonth() - (count - 1 - index), 1)
    return { key: monthKey(date), date, expected: 0, collected: 0 }
  })
  const byKey = Object.fromEntries(months.map((month) => [month.key, month]))
  const keep = (id) => !learnerIds || learnerIds.includes(id)
  // Mois en cours : seules les échéances déjà passées comptent, pour comparer à date.
  for (const item of state.schedules)
    if (keep(item.learnerId) && item.due <= TODAY && byKey[monthKey(item.due)]) byKey[monthKey(item.due)].expected += item.amount
  for (const payment of state.payments)
    if (keep(payment.learnerId) && byKey[monthKey(payment.paidOn)]) byKey[monthKey(payment.paidOn)].collected += payment.amount
  return months
}

/** Synthèse à date : attendu échu, encaissé, retards. */
export function financeSummary(state, learnerIds) {
  const keep = (id) => !learnerIds || learnerIds.includes(id)
  const due = state.schedules.filter((item) => keep(item.learnerId) && item.due <= TODAY)
  const paidIds = new Set(state.payments.map((payment) => payment.scheduleId))
  const late = due.filter(
    (item) => !paidIds.has(item.id) && LEARNERS.find((person) => person.id === item.learnerId).enrollmentStatus !== 'abandon',
  )
  const expected = due.reduce((sum, item) => sum + item.amount, 0)
  const collected = state.payments.filter((payment) => keep(payment.learnerId)).reduce((sum, payment) => sum + payment.amount, 0)
  return {
    expected,
    collected,
    late,
    lateAmount: late.reduce((sum, item) => sum + item.amount, 0),
    recoveryRate: expected ? 1 - late.reduce((sum, item) => sum + item.amount, 0) / expected : null,
  }
}

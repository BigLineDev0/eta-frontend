import { apiClient } from './api/client'
import { ENDPOINTS } from './api/endpoints'
import { isoDay, toDate } from './spaceFormat'

/** Administration : journal des opérations sensibles, paramètres de l'académie (administrateur seulement). */

/* ---------- Journal ---------- */

function normalizeEntry(entry) {
  return {
    id: entry.id,
    at: toDate(entry.createdAt),
    actor: entry.actor?.name ?? null,
    source: entry.source,
    action: entry.action,
    target: entry.targetLabel,
    before: entry.before ?? {},
    after: entry.after ?? {},
    reason: entry.reason,
  }
}

/** `domain` : familles de codes séparées par des virgules ('payment,refund'). Dates : `Date` ou `null`. */
export async function listAuditEntries({ domain = '', search = '', from = null, to = null, pageNumber = 1 } = {}) {
  const { data } = await apiClient.get(ENDPOINTS.administration.auditLogs, {
    params: {
      page: pageNumber,
      pageSize: 25,
      ...(domain && { domain }),
      ...(search && { search }),
      ...(from && { from: isoDay(from) }),
      ...(to && { to: isoDay(to) }),
    },
  })
  return { count: data.count, hasMore: Boolean(data.next), items: data.results.map(normalizeEntry) }
}

/* ---------- Paramètres de l'académie ---------- */

const normalizeSettings = (data) => ({
  ...data,
  updatedAt: toDate(data.updatedAt),
  remindersLastRunAt: toDate(data.remindersLastRunAt),
})

export async function getAcademySettings() {
  const { data } = await apiClient.get(ENDPOINTS.administration.settings)
  return normalizeSettings(data)
}

export async function updateAcademySettings(changes) {
  const { data } = await apiClient.patch(ENDPOINTS.administration.settings, changes)
  return normalizeSettings(data)
}

/** Message de contrôle à l'adresse de l'administrateur connecté : { delivery, to }. */
export async function sendTestEmail() {
  const { data } = await apiClient.post(ENDPOINTS.administration.testEmail)
  return data
}

/** Journal des e-mails : nature, destinataire, résultat (sans le contenu des messages). */
export async function listEmailLog({ delivery = '', search = '', pageNumber = 1 } = {}) {
  const { data } = await apiClient.get(ENDPOINTS.administration.emailLog, {
    params: { page: pageNumber, pageSize: 25, ...(delivery && { delivery }), ...(search && { search }) },
  })
  return {
    count: data.count,
    hasMore: Boolean(data.next),
    items: data.results.map((row) => ({ ...row, at: toDate(row.createdAt) })),
  }
}

/* ---------- Règles d'alerte ---------- */

export async function getAlertRules() {
  const { data } = await apiClient.get(ENDPOINTS.retention.rules)
  return data.map((rule) => ({
    ...rule,
    updatedAt: toDate(rule.updatedAt),
    updatedBy: rule.updatedBy?.fullName ?? rule.updatedBy?.name ?? null,
  }))
}

/** `params` : noms attendus par le serveur ({ count, windowDays, minRate, drop }). */
export async function updateAlertRule(code, { params, level, isActive }) {
  const { data } = await apiClient.patch(ENDPOINTS.retention.rule(code), { params, level, isActive })
  return data
}

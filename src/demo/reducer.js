import { STAFF, TRAINERS } from './fixtures'
import { TODAY } from './time'

let sequence = 0
const nextId = (prefix) => `${prefix}-${Date.now().toString(36)}-${(sequence += 1)}`

const updateById = (list, id, update) => list.map((item) => (item.id === id ? update(item) : item))

/**
 * Actions du prototype : elles modifient l'état en mémoire uniquement
 * (tout est réinitialisé au rechargement de la page).
 */
export function demoReducer(state, action) {
  const now = new Date()
  switch (action.type) {
    case 'attendance/save':
      return {
        ...state,
        seances: updateById(state.seances, action.seanceId, (seance) => ({ ...seance, attendance: action.attendance, note: action.note })),
      }

    case 'assignment/submit':
      return {
        ...state,
        assignments: updateById(state.assignments, action.assignmentId, (assignment) => ({
          ...assignment,
          submissions: {
            ...assignment.submissions,
            [action.learnerId]: { status: 'rendu', submittedAt: now, link: action.link, comment: action.comment },
          },
        })),
      }

    case 'assignment/grade':
      return {
        ...state,
        assignments: updateById(state.assignments, action.assignmentId, (assignment) => ({
          ...assignment,
          submissions: {
            ...assignment.submissions,
            [action.learnerId]: {
              ...assignment.submissions[action.learnerId],
              status: 'corrige',
              grade: action.grade,
              feedback: action.feedback,
              criteria: action.criteria,
              gradedAt: now,
            },
          },
        })),
      }

    case 'announcement/publish':
      return {
        ...state,
        announcements: [{ id: nextId('ann'), at: now, ...action.announcement }, ...state.announcements],
      }

    case 'lead/update':
      return {
        ...state,
        leads: updateById(state.leads, action.leadId, (lead) => ({
          ...lead,
          status: action.status ?? lead.status,
          ownerId: lead.ownerId ?? action.by,
          history: [
            ...lead.history,
            ...(action.status && action.status !== lead.status
              ? [{ at: now, by: action.by, text: `Statut : ${action.statusLabel}.` }]
              : []),
            ...(action.note ? [{ at: now, by: action.by, text: action.note }] : []),
          ],
        })),
      }

    case 'payment/record': {
      const count = state.payments.length + 200
      return {
        ...state,
        payments: [
          {
            id: nextId('pay'),
            scheduleId: action.scheduleId,
            learnerId: action.learnerId,
            amount: action.amount,
            paidOn: action.paidOn ?? TODAY,
            method: action.method,
            reference: action.reference,
            receipt: `REC-${TODAY.getFullYear()}-${String(count).padStart(4, '0')}`,
            recordedBy: action.by,
          },
          ...state.payments,
        ],
      }
    }

    case 'certificate/validate': {
      const issued = state.certificates.filter((item) => item.reference).length
      return {
        ...state,
        certificates: state.certificates.map((item) =>
          item.learnerId === action.learnerId
            ? {
                ...item,
                status: 'delivree',
                issuedOn: TODAY,
                validatedBy: action.by,
                reference: `ETA-DW-${TODAY.getFullYear()}-${String(issued + 7).padStart(4, '0')}`,
              }
            : item,
        ),
      }
    }

    case 'alert/log':
      return {
        ...state,
        alerts: updateById(state.alerts, action.alertId, (alert) => ({
          ...alert,
          status: action.status ?? alert.status,
          log: [...alert.log, { at: now, by: action.by, text: action.text }],
        })),
      }

    case 'alert/create':
      return {
        ...state,
        alerts: [
          {
            id: nextId('alt'),
            learnerId: action.learnerId,
            promotionId: action.promotionId,
            level: action.level,
            status: 'ouverte',
            createdAt: now,
            signals: action.signals,
            log: [{ at: now, by: action.by, text: action.text }],
          },
          ...state.alerts,
        ],
      }

    default:
      return state
  }
}

/** Nom d'un membre de l'équipe ou d'un formateur (historiques). */
export const authorName = (id) => [...STAFF, ...TRAINERS].find((person) => person.id === id)?.name ?? 'Système'

import { CalendarRange, Users } from 'lucide-react'
import { Meter } from '@/components/app/Meter'
import { SpaceHeader } from '@/components/app/SpaceHeader'
import { StatusPill } from '@/components/app/StatusPill'
import { courseBySlug, LEARNERS, PROMOTIONS, SESSIONS } from '@/demo/fixtures'
import { learnersOf, SESSION_STATES, trainerById } from '@/demo/selectors'
import { formatDateShort } from '@/demo/time'
import { DELIVERY_MODES } from '@/data/courses'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'

const ORDER = ['en-cours', 'planifiee', 'cloturee']
const GROUP_TITLES = { 'en-cours': 'Sessions en cours', planifiee: 'Sessions planifiées', cloturee: 'Sessions clôturées' }
const modeLabel = (id) => DELIVERY_MODES.find((mode) => mode.id === id)?.label

export default function TeamSessionsPage() {
  useDocumentMeta({ title: 'Sessions et promotions · Espace équipe' })

  return (
    <div className="flex flex-col gap-8">
      <SpaceHeader
        eyebrow="Organisation"
        title="Sessions et promotions"
        description="Une formation se décline en sessions datées ; chaque session accueille une ou plusieurs promotions."
      />
      {ORDER.map((status) => {
        const sessions = SESSIONS.filter((session) => session.status === status)
        if (!sessions.length) return null
        return (
          <section key={status} aria-labelledby={`sessions-${status}`} className="flex flex-col gap-4">
            <h2 id={`sessions-${status}`} className="text-overline font-semibold tracking-[0.12em] text-muted uppercase">
              {GROUP_TITLES[status]}
            </h2>
            <ul className="grid gap-4 xl:grid-cols-2">
              {sessions.map((session) => {
                const promotions = PROMOTIONS.filter((promotion) => promotion.sessionId === session.id)
                const enrolled = promotions.reduce(
                  (sum, promotion) => sum + LEARNERS.filter((person) => person.promotionId === promotion.id).length,
                  0,
                )
                return (
                  <li key={session.id} className="flex flex-col gap-5 rounded-xl border border-line bg-white p-5 md:p-6">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex flex-col gap-1">
                        <p className="text-caption font-semibold text-orange-700">{session.label}</p>
                        <h3 className="text-h4 font-semibold text-blue-800">{courseBySlug(session.courseSlug).title}</h3>
                        <p className="flex items-center gap-2 text-caption text-muted tabular">
                          <CalendarRange className="size-3.5" aria-hidden="true" />
                          {formatDateShort(session.start)} → {formatDateShort(session.end)} · {modeLabel(session.mode)}
                        </p>
                      </div>
                      <StatusPill tone={SESSION_STATES[session.status].tone}>{SESSION_STATES[session.status].label}</StatusPill>
                    </div>
                    <div className="flex flex-col gap-2">
                      <p className="flex items-center justify-between text-small">
                        <span className="flex items-center gap-2 text-muted">
                          <Users className="size-4" aria-hidden="true" />
                          Places occupées
                        </span>
                        <span className="font-semibold text-text tabular">
                          {enrolled}/{session.capacity}
                        </span>
                      </p>
                      <Meter value={enrolled / session.capacity} label="Places occupées" thresholds={{ warning: 0, danger: 0 }} size="sm" />
                    </div>
                    {promotions.length > 0 ? (
                      <ul className="flex flex-col divide-y divide-line border-t border-line">
                        {promotions.map((promotion) => (
                          <li key={promotion.id} className="flex flex-wrap items-center justify-between gap-2 pt-3 text-small">
                            <span className="font-semibold text-text">{promotion.short}</span>
                            <span className="text-muted">
                              {trainerById(promotion.trainerId).name} · {learnersOf(promotion.id).length} apprenants · {promotion.room}
                            </span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="border-t border-line pt-3 text-small text-muted">
                        Inscriptions ouvertes : les promotions seront constituées à l’approche du démarrage.
                      </p>
                    )}
                  </li>
                )
              })}
            </ul>
          </section>
        )
      })}
    </div>
  )
}

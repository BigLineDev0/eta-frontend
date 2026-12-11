import { Avatar } from './Avatar'
import { StatusPill } from './StatusPill'
import { authorName } from '@/demo/reducer'
import { ALERT_LEVELS, ALERT_STATES, learnerById, promotionById } from '@/demo/selectors'
import { formatDayShort, formatRelativeDay, formatTime } from '@/demo/time'

/**
 * Alerte de décrochage (cahier des charges §8.6) : signaux observés, historique des actions,
 * jamais de conclusion automatique. `actions` : boutons selon le rôle.
 */
export function AlertCard({ alert, actions }) {
  const learner = learnerById(alert.learnerId)
  const level = ALERT_LEVELS[alert.level]
  const status = ALERT_STATES[alert.status]

  return (
    <article className="flex flex-col rounded-xl border border-line bg-white">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-5 md:px-6">
        <div className="flex items-center gap-3">
          <Avatar name={learner.name} />
          <div className="flex flex-col">
            <h2 className="text-body font-semibold text-blue-800">{learner.name}</h2>
            <p className="text-caption text-muted">
              {promotionById(alert.promotionId).short} · signalée {formatRelativeDay(alert.createdAt).toLowerCase()}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <StatusPill tone={level.tone}>{level.label}</StatusPill>
          <StatusPill tone={status.tone}>{status.label}</StatusPill>
        </div>
      </header>

      <div className="grid gap-6 p-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] md:px-6">
        <div className="flex flex-col gap-2">
          <p className="text-caption font-semibold text-muted">Signaux observés</p>
          <ul className="flex flex-col gap-1.5">
            {alert.signals.map((signal) => (
              <li key={signal} className="flex items-start gap-2 text-small text-text">
                <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full bg-orange-500" />
                {signal}
              </li>
            ))}
          </ul>
        </div>
        <div className="flex flex-col gap-2">
          <p className="text-caption font-semibold text-muted">Historique</p>
          <ol className="flex flex-col gap-3 border-l border-line pl-4">
            {alert.log.map((entry, index) => (
              <li key={`${entry.at.getTime()}-${index}`} className="relative flex flex-col gap-0.5">
                <span
                  aria-hidden="true"
                  className="absolute top-1.5 -left-[21px] size-2.5 rounded-full border-2 border-white bg-blue-600"
                />
                <p className="text-caption text-muted">
                  {authorName(entry.by)} · {formatDayShort(entry.at)}, {formatTime(entry.at)}
                </p>
                <p className="text-small text-text">{entry.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>

      {actions && <footer className="flex flex-wrap gap-3 border-t border-line bg-surface/60 px-5 py-4 md:px-6">{actions}</footer>}
    </article>
  )
}

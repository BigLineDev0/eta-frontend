import { Avatar } from './Avatar'
import { StatusPill } from './StatusPill'
import { authorName } from '@/demo/reducer'
import { ALERT_LEVELS, ALERT_STATES, learnerById, promotionById } from '@/demo/selectors'
import { formatDayShort, formatRelativeDay, formatTime } from '@/demo/time'

/**
 * Alerte de décrochage (cahier des charges §8.6) : signaux observés, historique des actions,
 * jamais de conclusion automatique. `actions` : boutons selon le rôle. Données du prototype.
 */
export function AlertCard({ alert, actions }) {
  const learner = learnerById(alert.learnerId)
  const level = ALERT_LEVELS[alert.level]
  const status = ALERT_STATES[alert.status]

  return (
    <AlertCardView
      name={learner.name}
      subtitle={`${promotionById(alert.promotionId).short} · signalée ${formatRelativeDay(alert.createdAt).toLowerCase()}`}
      pills={[level, status]}
      signals={alert.signals}
      log={alert.log.map((entry, index) => ({
        key: `${entry.at.getTime()}-${index}`,
        meta: `${authorName(entry.by)} · ${formatDayShort(entry.at)}, ${formatTime(entry.at)}`,
        text: entry.text,
      }))}
      actions={actions}
    />
  )
}

/**
 * Présentation d'une alerte, quelle que soit la source des données.
 * `pills` : [{ tone, label }] ; `log` : [{ key, meta, tag?, text }] du plus ancien au plus récent.
 */
export function AlertCardView({ name, subtitle, pills, signals, log, actions }) {
  return (
    <article className="flex flex-col rounded-xl border border-line bg-white">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-5 md:px-6">
        <div className="flex items-center gap-3">
          <Avatar name={name} />
          <div className="flex flex-col">
            <h2 className="text-body font-semibold text-blue-800">{name}</h2>
            <p className="text-caption text-muted">{subtitle}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {pills.map((pill) => (
            <StatusPill key={pill.label} tone={pill.tone}>
              {pill.label}
            </StatusPill>
          ))}
        </div>
      </header>

      <div className="grid grid-cols-1 gap-6 p-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] md:px-6">
        <div className="flex flex-col gap-2">
          <p className="text-caption font-semibold text-muted">Signaux observés</p>
          <ul className="flex list-disc flex-col gap-1.5 pl-4 marker:text-subtle">
            {signals.map((signal) => (
              <li key={signal} className="text-small text-text">
                {signal}
              </li>
            ))}
          </ul>
        </div>
        <div className="flex flex-col gap-2">
          <p className="text-caption font-semibold text-muted">Historique</p>
          {log.length === 0 ? (
            <p className="text-small text-muted">Aucune action enregistrée pour l’instant.</p>
          ) : (
            <ol className="flex flex-col gap-3 border-l border-line pl-4">
              {log.map((entry) => (
                <li key={entry.key} className="relative flex flex-col gap-0.5">
                  <span
                    aria-hidden="true"
                    className="absolute top-1.5 -left-[21px] size-2.5 rounded-full border-2 border-white bg-blue-600"
                  />
                  <p className="text-caption text-muted">
                    {entry.tag && <span className="font-semibold text-blue-800">{entry.tag} · </span>}
                    {entry.meta}
                  </p>
                  {entry.text && <p className="text-small text-text">{entry.text}</p>}
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>

      {actions && <footer className="flex flex-wrap gap-3 border-t border-line bg-surface/60 px-5 py-4 md:px-6">{actions}</footer>}
    </article>
  )
}

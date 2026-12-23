import { Megaphone, Pencil, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { formatDayShort, formatRelativeDay } from '@/demo/time'
import { StatusPill } from './StatusPill'

/**
 * Liste d'annonces. L'auteur voit ses brouillons (« Brouillon ») et peut modifier ses annonces ;
 * un brouillon se publie ou se supprime. `showScope` : portée et destinataires (vue de l'équipe).
 */
export function AnnouncementItems({ items, userId, showScope = false, busyId = null, onEdit, onPublish, onDelete, empty }) {
  if (!items.length) return <p className="text-small text-muted">{empty}</p>
  return (
    <ul className="flex flex-col divide-y divide-line">
      {items.map((item) => {
        const mine = item.authorId === userId
        return (
          <li key={item.id} className="flex flex-col gap-2 py-5 first:pt-0 last:pb-0">
            <div className="flex flex-wrap items-center gap-2">
              {item.isDraft && <StatusPill tone="warning">Brouillon</StatusPill>}
              {showScope && <StatusPill tone={item.cohort ? 'info' : 'accent'}>{item.cohort ? item.cohort.label : 'Générale'}</StatusPill>}
              <span className="text-caption text-muted">
                {showScope && `${item.audienceLabel} · `}
                {item.author}
                {item.at && ` · ${formatRelativeDay(item.at)}`}
                {item.editedAt && ` · modifiée le ${formatDayShort(item.editedAt)}`}
                {item.isDraft && ' · visible de vous seul'}
              </span>
            </div>
            <p className="text-body font-semibold text-text">{item.title}</p>
            <p className="max-w-[72ch] text-small whitespace-pre-line text-muted">{item.body}</p>
            {mine && (onEdit || onPublish || onDelete) && (
              <div className="flex flex-wrap gap-2 pt-1">
                {item.isDraft && onPublish && (
                  <Button
                    size="sm"
                    icon={Megaphone}
                    iconPosition="left"
                    loading={busyId === item.id}
                    disabled={busyId === item.id}
                    onClick={() => onPublish(item)}
                  >
                    Publier
                  </Button>
                )}
                {onEdit && (
                  <Button size="sm" variant="secondary" icon={Pencil} iconPosition="left" onClick={() => onEdit(item)}>
                    Modifier
                  </Button>
                )}
                {item.isDraft && onDelete && (
                  <Button
                    size="sm"
                    variant="ghost"
                    icon={Trash2}
                    iconPosition="left"
                    disabled={busyId === item.id}
                    onClick={() => onDelete(item)}
                  >
                    Supprimer
                  </Button>
                )}
              </div>
            )}
          </li>
        )
      })}
    </ul>
  )
}

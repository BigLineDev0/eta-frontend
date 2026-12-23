import { AnimatePresence, m } from 'framer-motion'
import { Bell, CheckCheck } from 'lucide-react'
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { EASE_OUT } from '@/animations/variants'
import { formatRelativeDay, formatTime } from '@/demo/time'
import { getUnreadCount, listNotifications, markAllNotificationsRead, markNotificationRead } from '@/services/notificationService'
import { useDismiss } from '@/hooks/useDismiss'
import { cn } from '@/utils/cn'

const REFRESH_MS = 60_000

/**
 * Notifications de l'utilisateur connecté (COM-003) : compteur des non lues, actualisé chaque minute
 * et au retour sur l'onglet ; liste des plus récentes ; une notification ouverte est marquée lue.
 */
export function NotificationCenter({ className }) {
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [unread, setUnread] = useState(0)
  const [list, setList] = useState({ status: 'idle', items: [] })
  const rootRef = useRef(null)
  const panelId = useId()

  const refreshCount = useCallback(() => {
    getUnreadCount()
      .then(setUnread)
      .catch(() => {})
  }, [])

  useEffect(() => {
    refreshCount()
    const timer = window.setInterval(refreshCount, REFRESH_MS)
    const onVisible = () => document.visibilityState === 'visible' && refreshCount()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [refreshCount])

  const load = useCallback(() => {
    setList((current) => ({ ...current, status: 'loading' }))
    listNotifications(10)
      .then(({ items }) => {
        setList({ status: 'success', items })
        setUnread((count) => Math.max(count, items.filter((item) => !item.isRead).length))
      })
      .catch(() => setList({ status: 'error', items: [] }))
  }, [])

  const close = useCallback(() => setOpen(false), [])
  useDismiss(rootRef, open, close)

  const toggle = () => {
    if (!open) load()
    setOpen((value) => !value)
  }

  const choose = (item) => {
    setOpen(false)
    if (!item.isRead) {
      setList((current) => ({ ...current, items: current.items.map((row) => (row.id === item.id ? { ...row, isRead: true } : row)) }))
      setUnread((count) => Math.max(0, count - 1))
      markNotificationRead(item.id).catch(refreshCount)
    }
    if (item.link) navigate(item.link)
  }

  const readAll = async () => {
    try {
      await markAllNotificationsRead()
      setUnread(0)
      setList((current) => ({ ...current, items: current.items.map((row) => ({ ...row, isRead: true })) }))
    } catch {
      refreshCount()
    }
  }

  const label = unread ? `Notifications, ${unread} non lue${unread > 1 ? 's' : ''}` : 'Notifications'

  return (
    <div ref={rootRef} className={cn('relative', className)}>
      <button
        type="button"
        aria-label={label}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={toggle}
        className="relative grid size-10 place-items-center rounded-md text-muted transition-colors hover:bg-surface hover:text-blue-800"
      >
        <Bell className="size-5" aria-hidden="true" />
        {unread > 0 && (
          <span
            aria-hidden="true"
            className="absolute top-0 right-0 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-danger px-1 text-[0.625rem] leading-none font-semibold text-white ring-2 ring-white tabular"
          >
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>
      <AnimatePresence>
        {open && (
          <m.div
            id={panelId}
            role="region"
            aria-label="Notifications"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.2, ease: EASE_OUT }}
            className="fixed inset-x-3 top-[60px] z-50 rounded-lg md:absolute md:inset-x-auto md:top-full md:right-0 md:mt-2 md:w-[380px] border border-line bg-white shadow-lg"
          >
            <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
              <p className="text-small font-semibold text-text">Notifications</p>
              {unread > 0 && (
                <button
                  type="button"
                  onClick={readAll}
                  className="inline-flex items-center gap-1.5 rounded-sm text-caption font-semibold text-blue-600 hover:text-blue-900"
                >
                  <CheckCheck className="size-4" aria-hidden="true" />
                  Tout marquer comme lu
                </button>
              )}
            </div>
            <NotificationList list={list} onChoose={choose} onRetry={load} />
          </m.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function NotificationList({ list, onChoose, onRetry }) {
  if (list.status === 'loading' && !list.items.length) {
    return (
      <div className="flex flex-col gap-2 p-4" aria-busy="true">
        <span className="sr-only">Chargement en cours…</span>
        {[0, 1, 2].map((index) => (
          <div key={index} className="h-12 animate-pulse rounded-md bg-sunken" aria-hidden="true" />
        ))}
      </div>
    )
  }
  if (list.status === 'error') {
    return (
      <div className="flex flex-col items-start gap-2 px-4 py-5 text-small text-muted">
        Les notifications n’ont pas pu être chargées.
        <button type="button" onClick={onRetry} className="font-semibold text-blue-600 hover:text-blue-900">
          Réessayer
        </button>
      </div>
    )
  }
  if (!list.items.length) {
    return <p className="px-4 py-6 text-small text-muted">Aucune notification pour le moment.</p>
  }
  return (
    <ul className="max-h-[min(420px,70vh)] overflow-y-auto py-1">
      {list.items.map((item) => (
        <li key={item.id}>
          <button
            type="button"
            onClick={() => onChoose(item)}
            className="flex w-full gap-3 px-4 py-3 text-left transition-colors hover:bg-surface"
          >
            <span
              className={cn('mt-1.5 size-2 shrink-0 rounded-full', item.isRead ? 'bg-transparent' : 'bg-orange-500')}
              aria-hidden="true"
            />
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className={cn('text-small text-text', !item.isRead && 'font-semibold')}>
                {item.title}
                {!item.isRead && <span className="sr-only"> (non lue)</span>}
              </span>
              {item.body && <span className="line-clamp-2 text-caption text-muted">{item.body}</span>}
              {item.at && (
                <span className="text-caption text-subtle">
                  {formatRelativeDay(item.at)} à {formatTime(item.at)}
                </span>
              )}
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}

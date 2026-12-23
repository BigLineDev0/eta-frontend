import { ArrowLeft, Flag, MessageSquarePlus, MessagesSquare, RefreshCw, Send } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useAuth } from '@/auth/authContext'
import { Dialog } from '@/components/app/Dialog'
import { useNotify } from '@/components/app/notifyContext'
import { SpaceHeader } from '@/components/app/SpaceHeader'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { SelectField, TextAreaField } from '@/components/ui/form/Inputs'
import { env } from '@/config/env'
import { useAsync } from '@/hooks/useAsync'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { useSubmit } from '@/hooks/useSubmit'
import { getThread, listContacts, listConversations, reportConversation, sendMessage, startConversation } from '@/services/messagingService'
import { cn } from '@/utils/cn'
import { messageTime } from './messageTime'
import PendingScreen from './PendingScreen'
import { ActionError } from './Team/teamLive'

const MAX_LENGTH = 2000
const REFRESH_MS = 30_000

/**
 * Messagerie (COM-006), commune aux espaces apprenant et formateur : un apprenant écrit aux formateurs
 * de sa session, un formateur à ses apprenants. Texte seul ; seuls les deux participants lisent le fil,
 * la pédagogie seulement s'il est signalé.
 */
export default function MessagesPage({ space }) {
  useDocumentMeta({ title: 'Messages' })
  if (!env.liveSpaces) return <PendingScreen space={space} title="Messages" />
  return <LiveMessages space={space} />
}

function LiveMessages({ space }) {
  const [params, setParams] = useSearchParams()
  const selected = params.get('conversation')
  const [version, setVersion] = useState(0)
  const [starting, setStarting] = useState(false)
  const conversations = useAsync(listConversations, `messages:list:${version}`)
  // Dernière liste reçue : une actualisation ne vide pas l'écran et ne referme pas le fil ouvert.
  const [items, setItems] = useState(null)
  if (conversations.data && conversations.data !== items) setItems(conversations.data)
  const select = (id) => setParams(id ? { conversation: String(id) } : {}, { replace: false })
  const refresh = useCallback(() => setVersion((value) => value + 1), [])
  const current = (items ?? []).find((item) => String(item.id) === selected) ?? null

  return (
    <div className="flex flex-col gap-6">
      <SpaceHeader
        title="Messages"
        description={
          space === 'learner'
            ? 'Échangez avec les formateurs de votre session. Seuls vous et votre interlocuteur lisez la conversation.'
            : 'Échangez avec les apprenants de vos sessions. Seuls vous et votre interlocuteur lisez la conversation.'
        }
        actions={
          <Button icon={MessageSquarePlus} iconPosition="left" onClick={() => setStarting(true)}>
            Nouveau message
          </Button>
        }
      />
      <div className="grid min-h-[480px] grid-cols-1 overflow-hidden rounded-lg border border-line bg-white lg:grid-cols-[320px_minmax(0,1fr)]">
        <aside aria-label="Conversations" className={cn('flex flex-col border-line lg:border-r', selected ? 'hidden lg:flex' : 'flex')}>
          {!items && conversations.isLoading && <p className="p-4 text-small text-muted">Chargement…</p>}
          {conversations.isError && (
            <p role="alert" className="p-4 text-small text-danger">
              Conversations indisponibles pour le moment.
            </p>
          )}
          {items && items.length === 0 && (
            <p className="p-4 text-small text-muted">Aucune conversation. Commencez par « Nouveau message ».</p>
          )}
          <ul className="flex flex-col divide-y divide-line">
            {(items ?? []).map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => select(item.id)}
                  aria-current={String(item.id) === selected ? 'true' : undefined}
                  className={cn(
                    'flex w-full flex-col gap-0.5 px-4 py-3 text-left transition-colors hover:bg-sunken',
                    String(item.id) === selected && 'bg-blue-100',
                  )}
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="truncate text-small font-semibold text-text">{item.other}</span>
                    {item.unread > 0 && (
                      <span className="rounded-full bg-orange-500 px-2 text-caption font-semibold text-white">
                        {item.unread}
                        <span className="sr-only"> non lu{item.unread > 1 ? 's' : ''}</span>
                      </span>
                    )}
                  </span>
                  <span className="truncate text-caption text-muted">{item.cohort}</span>
                  {item.lastMessage && <span className="truncate text-caption text-subtle">{item.lastMessage}</span>}
                </button>
              </li>
            ))}
          </ul>
        </aside>
        <section className={cn('flex min-w-0 flex-col', selected ? 'flex' : 'hidden lg:flex')}>
          {current ? (
            <Thread key={current.id} conversation={current} onBack={() => select(null)} onChanged={refresh} />
          ) : (
            <div className="grid flex-1 place-items-center p-8 text-center">
              <p className="flex flex-col items-center gap-3 text-small text-muted">
                <MessagesSquare className="size-8 text-blue-600" aria-hidden="true" />
                {selected && items ? 'Conversation introuvable.' : 'Choisissez une conversation.'}
              </p>
            </div>
          )}
        </section>
      </div>
      {starting && (
        <StartDialog
          onClose={() => setStarting(false)}
          onStarted={(id) => {
            setStarting(false)
            refresh()
            select(id)
          }}
        />
      )}
    </div>
  )
}

function Thread({ conversation, onBack, onChanged }) {
  const { user } = useAuth()
  const notify = useNotify()
  const [tick, setTick] = useState(0)
  const [body, setBody] = useState('')
  const [reporting, setReporting] = useState(false)
  const query = useAsync(() => getThread(conversation.id), `messages:thread:${conversation.id}:${tick}`)
  const [data, setData] = useState(null)
  if (query.data && query.data !== data) setData(query.data)
  const { saving, failure, run } = useSubmit()
  const endRef = useRef(null)
  const wasUnread = useRef(conversation.unread > 0)

  // Actualisation périodique tant que le fil est ouvert : pas de temps réel, mais rien ne reste caché.
  useEffect(() => {
    const timer = setInterval(() => setTick((value) => value + 1), REFRESH_MS)
    return () => clearInterval(timer)
  }, [])

  const count = data?.messages.length ?? 0
  useEffect(() => {
    endRef.current?.scrollIntoView?.({ block: 'end' })
    // L'ouverture a marqué les messages comme lus : la liste se met à jour une fois.
    if (count && wasUnread.current) {
      wasUnread.current = false
      onChanged()
    }
  }, [count, onChanged])

  const send = (event) => {
    event.preventDefault()
    const text = body.trim()
    if (!text) return
    run(async () => {
      await sendMessage(conversation.id, text)
      setBody('')
      setTick((value) => value + 1)
      onChanged()
    })
  }

  return (
    <>
      <header className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={onBack}
            aria-label="Retour aux conversations"
            className="grid size-10 place-items-center rounded-md text-muted hover:bg-sunken lg:hidden"
          >
            <ArrowLeft className="size-5" aria-hidden="true" />
          </button>
          <div className="min-w-0">
            <h2 className="truncate text-body font-semibold text-text">{conversation.other}</h2>
            <p className="truncate text-caption text-muted">{conversation.cohort}</p>
          </div>
        </div>
        <div className="flex shrink-0 gap-1">
          <Button size="sm" variant="ghost" icon={RefreshCw} iconPosition="left" onClick={() => setTick((value) => value + 1)}>
            Actualiser
          </Button>
          {!conversation.reported && (
            <Button size="sm" variant="ghost" icon={Flag} iconPosition="left" onClick={() => setReporting(true)}>
              Signaler
            </Button>
          )}
        </div>
      </header>
      {conversation.reported && (
        <p className="border-b border-warning-line bg-warning-bg px-4 py-2 text-caption text-text">
          Conversation signalée : la pédagogie peut la lire jusqu’au traitement du signalement.
        </p>
      )}
      <div className="flex max-h-[60dvh] min-h-[280px] flex-1 flex-col gap-3 overflow-y-auto bg-sunken p-4" aria-live="polite">
        {query.isError && (
          <p role="alert" className="text-small text-danger">
            Messages indisponibles pour le moment.
          </p>
        )}
        {data && data.messages.length === 0 && <p className="text-small text-muted">Aucun message pour l’instant. Écrivez le premier.</p>}
        {(data?.messages ?? []).map((message) => {
          const mine = message.authorId === user.id
          return (
            <div key={message.id} className={cn('flex max-w-[85%] flex-col gap-1', mine ? 'self-end items-end' : 'self-start')}>
              <p
                className={cn(
                  'rounded-lg px-3 py-2 text-small break-words whitespace-pre-line',
                  mine ? 'bg-blue-800 text-white' : 'border border-line bg-white text-text',
                )}
              >
                {message.body}
              </p>
              <p className="text-caption text-subtle">
                {mine ? 'Vous' : message.author} · {messageTime(message.createdAt)}
                {mine && message.readAt ? ' · Lu' : ''}
              </p>
            </div>
          )
        })}
        <div ref={endRef} />
      </div>
      {data && !data.canWrite ? (
        <p className="border-t border-line px-4 py-3 text-small text-muted">
          Conversation close : l’inscription ou l’affectation a pris fin. Elle reste consultable.
        </p>
      ) : (
        <form onSubmit={send} className="flex flex-col gap-2 border-t border-line p-4" aria-label="Écrire un message">
          <TextAreaField
            label="Votre message"
            rows={3}
            maxLength={MAX_LENGTH}
            value={body}
            hint={`${body.length} / ${MAX_LENGTH} caractères. Texte seul.`}
            onChange={(event) => setBody(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) send(event)
            }}
          />
          <ActionError error={failure} />
          <Button type="submit" icon={Send} iconPosition="left" loading={saving} disabled={saving || !body.trim()} className="self-end">
            Envoyer
          </Button>
        </form>
      )}
      {reporting && (
        <ReportDialog
          conversation={conversation}
          onClose={() => setReporting(false)}
          onReported={() => {
            setReporting(false)
            onChanged()
            notify('Conversation signalée à la pédagogie.')
          }}
        />
      )}
    </>
  )
}

function StartDialog({ onClose, onStarted }) {
  const contacts = useAsync(listContacts, 'messages:contacts')
  const [choice, setChoice] = useState('')
  const { saving, failure, run } = useSubmit()
  const options = (contacts.data ?? []).map((row) => ({ value: `${row.cohortId}:${row.personId}`, label: `${row.person} · ${row.cohort}` }))
  const start = () => {
    const row = (contacts.data ?? []).find((item) => `${item.cohortId}:${item.personId}` === choice)
    if (!row) return
    if (row.conversationId) {
      onStarted(row.conversationId)
      return
    }
    run(async () => onStarted((await startConversation(row)).id))
  }
  return (
    <Dialog
      open
      onClose={onClose}
      title="Nouveau message"
      description="Choisissez votre interlocuteur ; une conversation existante est rouverte."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Annuler
          </Button>
          <Button icon={MessageSquarePlus} iconPosition="left" loading={saving} disabled={saving || !choice} onClick={start}>
            Ouvrir la conversation
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        {contacts.isLoading && <p className="text-small text-muted">Chargement…</p>}
        {contacts.data && contacts.data.length === 0 ? (
          <p className="text-small text-muted">Personne à qui écrire pour l’instant : la messagerie s’ouvre avec une session en cours.</p>
        ) : (
          <SelectField
            label="Interlocuteur"
            value={choice}
            placeholder="Choisir…"
            options={options}
            onChange={(event) => setChoice(event.target.value)}
          />
        )}
        <ActionError error={failure} />
      </div>
    </Dialog>
  )
}

function ReportDialog({ conversation, onClose, onReported }) {
  const [reason, setReason] = useState('')
  const { saving, failure, run } = useSubmit()
  return (
    <Dialog
      open
      onClose={onClose}
      title="Signaler la conversation"
      description={`Avec ${conversation.other} · ${conversation.cohort}`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Annuler
          </Button>
          <Button
            icon={Flag}
            iconPosition="left"
            loading={saving}
            disabled={saving || !reason.trim()}
            onClick={() =>
              run(async () => {
                await reportConversation(conversation.id, reason.trim())
                onReported()
              })
            }
          >
            Signaler
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <Alert tone="info" title="Ce que fait un signalement">
          La pédagogie est prévenue et peut alors lire toute la conversation. Votre interlocuteur n’est pas notifié.
        </Alert>
        <TextAreaField
          label="Motif"
          required
          rows={3}
          maxLength={1000}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
        />
        <ActionError error={failure} />
      </div>
    </Dialog>
  )
}

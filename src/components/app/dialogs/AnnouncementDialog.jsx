import { Send } from 'lucide-react'
import { useState } from 'react'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { TextAreaField, TextField } from '@/components/ui/form/Inputs'
import { Dialog } from '../Dialog'

/**
 * Publication d'une annonce à une session (ESP-005) : visible aussitôt dans l'espace des apprenants.
 * `onPublish` peut être asynchrone (API) : la fenêtre attend sa réponse et affiche son erreur.
 */
export function AnnouncementDialog({
  open,
  onClose,
  promotion,
  onPublish,
  note = 'Les apprenants la voient sur leur page d’accueil. Une notification leur sera envoyée avec la plateforme.',
}) {
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [errors, setErrors] = useState({})
  const [status, setStatus] = useState({ saving: false, error: null })

  const submit = async (event) => {
    event.preventDefault()
    const next = {}
    if (title.trim().length < 4) next.title = 'Donnez un titre court à l’annonce.'
    if (body.trim().length < 10) next.body = 'Précisez le message (au moins une phrase).'
    setErrors(next)
    if (Object.keys(next).length) return
    setStatus({ saving: true, error: null })
    try {
      await onPublish({ title: title.trim(), body: body.trim() })
    } catch (error) {
      setStatus({ saving: false, error })
      return
    }
    setStatus({ saving: false, error: null })
    setTitle('')
    setBody('')
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Publier une annonce"
      description={`Destinataires : ${promotion.name}`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Annuler
          </Button>
          <Button type="submit" form="announcement-form" icon={Send} iconPosition="left" disabled={status.saving}>
            {status.saving ? 'Publication…' : 'Publier'}
          </Button>
        </>
      }
    >
      <form id="announcement-form" noValidate onSubmit={submit} className="flex flex-col gap-5">
        <TextField
          label="Titre"
          required
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          error={errors.title}
          maxLength={80}
        />
        <TextAreaField
          label="Message"
          required
          rows={5}
          value={body}
          onChange={(event) => setBody(event.target.value)}
          error={errors.body}
        />
        <p className="text-caption text-muted">{note}</p>
        {status.error && (
          <Alert tone="error" title="L’annonce n’a pas été publiée">
            {Object.values(status.error.fieldErrors ?? {}).flat()[0] ?? status.error.message}
          </Alert>
        )}
      </form>
    </Dialog>
  )
}

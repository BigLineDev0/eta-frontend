import { FilePen, Megaphone, Save } from 'lucide-react'
import { useState } from 'react'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { SelectField, TextAreaField, TextField } from '@/components/ui/form/Inputs'
import { createAnnouncement, publishAnnouncementDraft, updateAnnouncement } from '@/services/announcementService'
import { Dialog } from '../Dialog'

/**
 * Rédaction d'une annonce : nouvelle annonce, brouillon ou annonce déjà publiée.
 * - Nouvelle annonce ou brouillon : « Enregistrer le brouillon » (visible de l'auteur seul) ou « Publier »
 *   (les destinataires sont notifiés).
 * - Annonce publiée : titre et message modifiables, sans nouvelle notification ; elle est marquée « modifiée ».
 * `targets` : portées possibles ({ value, label }, `general` pour toute l'académie) ; `cohortId` : portée
 * imposée (formateur) ; `withAudience` : choix des destinataires.
 */
export function AnnouncementEditor({
  announcement = null,
  targets = null,
  cohortId = null,
  withAudience = false,
  audiences = [],
  onClose,
  onSaved,
}) {
  const published = announcement && !announcement.isDraft
  const [values, setValues] = useState({
    target: announcement ? (announcement.cohort ? String(announcement.cohort.id) : 'general') : (targets?.[0]?.value ?? ''),
    audience: announcement?.audience ?? 'students',
    title: announcement?.title ?? '',
    body: announcement?.body ?? '',
  })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(null)
  const [failure, setFailure] = useState(null)
  const set = (name) => (event) => setValues((current) => ({ ...current, [name]: event.target.value }))
  const canChooseTarget = Boolean(targets) && !published

  const save = async (action) => {
    const next = {}
    if (canChooseTarget && !values.target) next.target = 'Choisissez les destinataires.'
    if (values.title.trim().length < 3) next.title = 'Donnez un titre à l’annonce.'
    if (values.body.trim().length < 10) next.body = 'Rédigez le message (10 caractères au moins).'
    setErrors(next)
    if (Object.keys(next).length) return
    const target = canChooseTarget ? (values.target === 'general' ? null : Number(values.target)) : (cohortId ?? undefined)
    const data = {
      title: values.title.trim(),
      body: values.body.trim(),
      ...(published ? {} : { cohortId: target, audience: withAudience ? values.audience : 'students' }),
    }
    setSaving(action)
    setFailure(null)
    try {
      let result
      if (!announcement) result = await createAnnouncement({ ...data, cohortId: target ?? null, publish: action === 'publish' })
      else {
        result = await updateAnnouncement(announcement.id, data)
        if (action === 'publish') result = await publishAnnouncementDraft(announcement.id)
      }
      onSaved(result, action)
    } catch (error) {
      setFailure(error)
      setSaving(null)
    }
  }

  const title = !announcement ? 'Nouvelle annonce' : published ? 'Modifier l’annonce' : 'Modifier le brouillon'
  const description = published
    ? 'Les destinataires verront la nouvelle version, marquée « modifiée ». Ils ne sont pas notifiés une seconde fois.'
    : 'Un brouillon n’est visible que de vous. La publication avertit les destinataires.'

  return (
    <Dialog
      open
      side
      onClose={onClose}
      title={title}
      description={description}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Annuler
          </Button>
          {published ? (
            <Button icon={Save} iconPosition="left" loading={saving === 'save'} disabled={Boolean(saving)} onClick={() => save('save')}>
              Enregistrer les modifications
            </Button>
          ) : (
            <>
              <Button
                variant="secondary"
                icon={FilePen}
                iconPosition="left"
                loading={saving === 'draft'}
                disabled={Boolean(saving)}
                onClick={() => save('draft')}
              >
                Enregistrer le brouillon
              </Button>
              <Button
                icon={Megaphone}
                iconPosition="left"
                loading={saving === 'publish'}
                disabled={Boolean(saving)}
                onClick={() => save('publish')}
              >
                Publier
              </Button>
            </>
          )}
        </>
      }
    >
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          save(published ? 'save' : 'draft')
        }}
        className="flex flex-col gap-5"
      >
        {canChooseTarget && (
          <SelectField label="Portée" required value={values.target} onChange={set('target')} options={targets} error={errors.target} />
        )}
        {withAudience && !published && (
          <SelectField label="Destinataires" required value={values.audience} onChange={set('audience')} options={audiences} />
        )}
        {published && (
          <p className="text-small text-muted">
            Destinataires : {announcement.cohort ? announcement.cohort.label : 'toute l’académie'} (
            {announcement.audienceLabel.toLowerCase()})
          </p>
        )}
        <TextField label="Titre" required maxLength={120} value={values.title} onChange={set('title')} error={errors.title} />
        <TextAreaField label="Message" required rows={7} maxLength={5000} value={values.body} onChange={set('body')} error={errors.body} />
        {failure && (
          <Alert tone="error" title="Rien n’a été enregistré">
            {Object.values(failure.fieldErrors ?? {}).flat()[0] ?? failure.message}
          </Alert>
        )}
      </form>
    </Dialog>
  )
}

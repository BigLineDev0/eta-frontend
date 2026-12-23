import { useState } from 'react'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { SelectField, TextAreaField } from '@/components/ui/form/Inputs'
import { Dialog } from '../Dialog'

/**
 * Saisie d'une action de suivi : texte libre, avec un choix optionnel (mesure proposée, motif de clôture…).
 * onSave({ choice, text }) : peut renvoyer une promesse ; une erreur rejetée s'affiche dans la fenêtre.
 */
export function NoteDialog({
  open,
  onClose,
  title,
  description,
  label = 'Observation',
  choices,
  choiceLabel,
  submitLabel = 'Enregistrer',
  onSave,
}) {
  const [choice, setChoice] = useState('')
  const [text, setText] = useState('')
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const submit = async (event) => {
    event.preventDefault()
    const next = {}
    if (choices && !choice) next.choice = 'Faites un choix.'
    if (text.trim().length < 6) next.text = 'Précisez en une phrase.'
    setErrors(next)
    if (Object.keys(next).length) return
    setSaving(true)
    try {
      await onSave({ choice: choices?.find((item) => item.value === choice), text: text.trim() })
      setChoice('')
      setText('')
    } catch (error) {
      setErrors({ form: error.message })
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Annuler
          </Button>
          <Button type="submit" form="note-form" disabled={saving}>
            {saving ? 'Enregistrement…' : submitLabel}
          </Button>
        </>
      }
    >
      <form id="note-form" noValidate onSubmit={submit} className="flex flex-col gap-5">
        {choices && (
          <SelectField
            label={choiceLabel}
            required
            options={choices}
            value={choice}
            onChange={(event) => setChoice(event.target.value)}
            error={errors.choice}
          />
        )}
        <TextAreaField label={label} required rows={4} value={text} onChange={(event) => setText(event.target.value)} error={errors.text} />
        {errors.form && (
          <Alert tone="error" title="Rien n’a été enregistré">
            {errors.form}
          </Alert>
        )}
      </form>
    </Dialog>
  )
}

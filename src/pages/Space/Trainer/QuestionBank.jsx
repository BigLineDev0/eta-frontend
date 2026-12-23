import { Archive, Library, Plus } from 'lucide-react'
import { useId, useMemo, useState } from 'react'
import { Dialog } from '@/components/app/Dialog'
import { useNotify } from '@/components/app/notifyContext'
import { Button } from '@/components/ui/Button'
import { CheckboxField, SelectField, TextField } from '@/components/ui/form/Inputs'
import { useAsync } from '@/hooks/useAsync'
import { useSubmit } from '@/hooks/useSubmit'
import { addToBank, listBankQuestions, listBankThemes } from '@/services/questionBankService'
import { ActionError } from '../Team/teamLive'
import { draftErrors, toDraft, toQuestions } from './quizDraft'

/**
 * Banque de questions de la formation (PED-008) dans l'éditeur de quiz : reprendre des questions par
 * thème, ou y envoyer une question du quiz. Une question reprise est copiée dans le quiz : la modifier
 * ensuite ne change pas la banque, et inversement.
 */

const plural = (count, word) => `${count} ${word}${count > 1 ? 's' : ''}`

export function BankPickerButton({ courseId, onImport }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button size="sm" variant="secondary" icon={Library} iconPosition="left" className="self-start" onClick={() => setOpen(true)}>
        Ajouter depuis la banque
      </Button>
      {open && (
        <BankPickerDialog
          courseId={courseId}
          onClose={() => setOpen(false)}
          onImport={(questions) => {
            setOpen(false)
            onImport(questions)
          }}
        />
      )}
    </>
  )
}

function BankPickerDialog({ courseId, onClose, onImport }) {
  const [theme, setTheme] = useState('')
  const [picked, setPicked] = useState(() => new Map())
  const themes = useAsync(() => listBankThemes(courseId), `bank:themes:${courseId}`)
  const questions = useAsync(() => listBankQuestions({ courseId, theme }), `bank:questions:${courseId}:${theme}`)
  const toggle = (question) =>
    setPicked((previous) => {
      const next = new Map(previous)
      if (next.has(question.id)) next.delete(question.id)
      else next.set(question.id, question)
      return next
    })
  const themeOptions = (themes.data ?? []).map((row) => ({ value: row.theme, label: `${row.theme} (${row.count})` }))

  return (
    <Dialog
      open
      onClose={onClose}
      title="Banque de questions"
      description="Questions partagées entre les formateurs de la formation. Elles sont copiées dans le quiz."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Annuler
          </Button>
          <Button icon={Plus} iconPosition="left" disabled={picked.size === 0} onClick={() => onImport(toDraft([...picked.values()]))}>
            {picked.size ? `Ajouter ${plural(picked.size, 'question')}` : 'Ajouter'}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <SelectField
          label="Thème"
          value={theme}
          placeholder="Tous les thèmes"
          options={themeOptions}
          onChange={(event) => setTheme(event.target.value)}
        />
        {questions.isLoading && <p className="text-small text-muted">Chargement des questions…</p>}
        {(questions.error || themes.error) && (
          <p role="alert" className="text-small text-danger">
            Banque indisponible pour le moment. Réessayez.
          </p>
        )}
        {questions.data && questions.data.length === 0 && (
          <p className="rounded-md bg-sunken p-4 text-small text-muted">
            {theme
              ? 'Aucune question pour ce thème.'
              : 'La banque de cette formation est vide. Enregistrez une question d’un quiz avec « Envoyer à la banque ».'}
          </p>
        )}
        {questions.data && questions.data.length > 0 && (
          <ul className="flex flex-col divide-y divide-line rounded-lg border border-line">
            {questions.data.map((question) => (
              <li key={question.id} className="px-4 py-2">
                <CheckboxField
                  label={
                    <span className="flex flex-col gap-0.5">
                      <span className="font-semibold">{question.text}</span>
                      <span className="text-caption text-muted">
                        {question.theme} · {plural(question.choices.length, 'réponse')} · {plural(question.points, 'point')}
                        {question.author ? ` · ${question.author}` : ''}
                      </span>
                    </span>
                  }
                  checked={picked.has(question.id)}
                  onChange={() => toggle(question)}
                />
              </li>
            ))}
          </ul>
        )}
      </div>
    </Dialog>
  )
}

/** Envoi d'une question du quiz vers la banque de la formation, rangée sous un thème. */
export function SendToBankButton({ courseId, question, index }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button size="sm" variant="ghost" icon={Archive} iconPosition="left" className="self-start" onClick={() => setOpen(true)}>
        Envoyer à la banque
      </Button>
      {open && <SendToBankDialog courseId={courseId} question={question} index={index} onClose={() => setOpen(false)} />}
    </>
  )
}

function SendToBankDialog({ courseId, question, index, onClose }) {
  const notify = useNotify()
  const listId = useId()
  const [theme, setTheme] = useState('')
  const [error, setError] = useState(null)
  const themes = useAsync(() => listBankThemes(courseId), `bank:themes:${courseId}`)
  const { saving, failure, run } = useSubmit()
  const problem = useMemo(() => draftErrors([question])[question.key] ?? null, [question])

  const save = () => {
    const value = theme.trim().replace(/\s+/g, ' ')
    if (!value) {
      setError('Indiquez un thème, par exemple « HTML » ou « Sécurité ».')
      return
    }
    run(async () => {
      await addToBank(courseId, value, toQuestions([question]))
      notify(`Question ${index + 1} ajoutée à la banque (${value}).`)
      onClose()
    })
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title={`Envoyer la question ${index + 1} à la banque`}
      description="Elle sera proposée aux formateurs de la formation pour leurs prochains quiz."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Annuler
          </Button>
          <Button icon={Archive} iconPosition="left" loading={saving} disabled={saving || Boolean(problem)} onClick={save}>
            Envoyer
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <p className="rounded-md bg-sunken p-3 text-small text-text">{question.text.trim() || 'Question sans énoncé'}</p>
        {problem ? (
          <p role="alert" className="text-small text-danger">
            Complétez d’abord la question : {problem.charAt(0).toLowerCase() + problem.slice(1)}
          </p>
        ) : (
          <>
            <TextField
              label="Thème"
              required
              maxLength={80}
              list={listId}
              value={theme}
              error={error}
              hint="Choisissez un thème existant ou créez-en un."
              onChange={(event) => {
                setTheme(event.target.value)
                setError(null)
              }}
            />
            <datalist id={listId}>
              {(themes.data ?? []).map((row) => (
                <option key={row.theme} value={row.theme} />
              ))}
            </datalist>
          </>
        )}
        <ActionError error={failure} />
      </div>
    </Dialog>
  )
}

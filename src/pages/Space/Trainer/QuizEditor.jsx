import { ListChecks, Plus, Save, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Dialog } from '@/components/app/Dialog'
import { StatusPill } from '@/components/app/StatusPill'
import { Button } from '@/components/ui/Button'
import { SelectField, TextAreaField, TextField } from '@/components/ui/form/Inputs'
import { useAsync } from '@/hooks/useAsync'
import { useSubmit } from '@/hooks/useSubmit'
import { getQuiz, listQuizzes, saveQuizQuestions } from '@/services/trainerService'
import { ActionError } from '../Team/teamLive'
import { BankPickerButton, SendToBankButton } from './QuestionBank'
import { addChoice, draftErrors, newQuestion, toDraft, toQuestions } from './quizDraft'

const MAX_CHOICES = 8
const REMOVE = 'grid size-10 shrink-0 place-items-center rounded-md text-muted transition-colors hover:bg-sunken hover:text-danger'

/** Questions d'un quiz en ligne : énoncé, réponses, points et explication affichée avec la correction. */
export function QuizEditor({ questions, errors, onChange, currentId = null, courseId = null }) {
  const append = (imported) => onChange([...questions.filter((item) => item.text.trim()), ...imported])
  const update = (key, change) => onChange(questions.map((item) => (item.key === key ? { ...item, ...change(item) } : item)))
  const total = questions.reduce((sum, question) => sum + (Number(question.points) || 0), 0)
  return (
    <section aria-labelledby="quiz-editor-title" className="flex flex-col gap-4 border-t border-line pt-5">
      <div className="flex flex-col gap-1">
        <h3 id="quiz-editor-title" className="text-small font-semibold text-text">
          Questions
        </h3>
        <p className="text-caption text-muted">
          Cochez les bonnes réponses. Le quiz est corrigé automatiquement, en une seule tentative ; la correction s’affiche après
          l’échéance. Total : {total} point{total > 1 ? 's' : ''}, ramené à la note du devoir.
        </p>
      </div>
      <ImportQuestions currentId={currentId} onImport={append} />
      {courseId && <BankPickerButton courseId={courseId} onImport={append} />}
      <ol className="flex flex-col gap-4">
        {questions.map((question, index) => (
          <li key={question.key}>
            <fieldset className="flex flex-col gap-4 rounded-lg border border-line p-4">
              <legend className="sr-only">Question {index + 1}</legend>
              <div className="flex items-center justify-between gap-3">
                <p className="text-small font-semibold text-blue-800">Question {index + 1}</p>
                {questions.length > 1 && (
                  <button
                    type="button"
                    className={REMOVE}
                    aria-label={`Retirer la question ${index + 1}`}
                    onClick={() => onChange(questions.filter((item) => item.key !== question.key))}
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,1fr)_6rem]">
                <TextField
                  label="Énoncé"
                  required
                  value={question.text}
                  onChange={(event) => update(question.key, () => ({ text: event.target.value }))}
                />
                <TextField
                  label="Points"
                  type="number"
                  min="0.5"
                  step="0.5"
                  value={question.points}
                  onChange={(event) => update(question.key, () => ({ points: event.target.value }))}
                />
              </div>
              <ul className="flex flex-col gap-2">
                {question.choices.map((choice, position) => {
                  const setChoice = (change) =>
                    update(question.key, (item) => ({
                      choices: item.choices.map((entry) => (entry.key === choice.key ? { ...entry, ...change } : entry)),
                    }))
                  return (
                    <li key={choice.key} className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={choice.correct}
                        onChange={(event) => setChoice({ correct: event.target.checked })}
                        aria-label={`Réponse ${position + 1} de la question ${index + 1} : juste`}
                        className="size-[18px] shrink-0 accent-blue-800"
                      />
                      <input
                        type="text"
                        value={choice.text}
                        maxLength={300}
                        placeholder={`Réponse ${position + 1}`}
                        aria-label={`Réponse ${position + 1} de la question ${index + 1}`}
                        onChange={(event) => setChoice({ text: event.target.value })}
                        className="h-11 min-w-0 flex-1 rounded-md border border-line-strong bg-white px-3 text-small text-text placeholder:text-subtle focus:border-blue-600 focus:outline-none"
                      />
                      {question.choices.length > 2 && (
                        <button
                          type="button"
                          className={REMOVE}
                          aria-label={`Retirer la réponse ${position + 1} de la question ${index + 1}`}
                          onClick={() =>
                            update(question.key, (item) => ({ choices: item.choices.filter((entry) => entry.key !== choice.key) }))
                          }
                        >
                          <Trash2 className="size-4" aria-hidden="true" />
                        </button>
                      )}
                    </li>
                  )
                })}
              </ul>
              {question.choices.length < MAX_CHOICES && (
                <Button
                  size="sm"
                  variant="ghost"
                  icon={Plus}
                  iconPosition="left"
                  className="self-start"
                  onClick={() => update(question.key, addChoice)}
                >
                  Ajouter une réponse
                </Button>
              )}
              <TextAreaField
                label="Explication"
                rows={2}
                value={question.explanation}
                onChange={(event) => update(question.key, () => ({ explanation: event.target.value }))}
                hint="Facultative, affichée avec la correction."
              />
              {errors[question.key] && (
                <p role="alert" className="text-caption text-danger">
                  {errors[question.key]}
                </p>
              )}
              {courseId && <SendToBankButton courseId={courseId} question={question} index={index} />}
            </fieldset>
          </li>
        ))}
      </ol>
      <Button
        size="sm"
        variant="secondary"
        icon={Plus}
        iconPosition="left"
        className="self-start"
        onClick={() => onChange([...questions, newQuestion()])}
      >
        Ajouter une question
      </Button>
    </section>
  )
}

/** Reprise des questions d'un autre quiz du formateur : copiées, donc modifiables sans toucher à l'original. */
function ImportQuestions({ currentId, onImport }) {
  const quizzes = useAsync(listQuizzes, 'trainer:quizzes')
  const { saving, failure, run } = useSubmit()
  const options = (quizzes.data ?? [])
    .filter((quiz) => quiz.id !== currentId)
    .map((quiz) => ({ value: String(quiz.id), label: `${quiz.title} · ${quiz.cohort}` }))
  if (options.length === 0) return null
  return (
    <div className="flex flex-col gap-2">
      <SelectField
        label="Reprendre les questions d’un autre quiz"
        value=""
        disabled={saving}
        placeholder={saving ? 'Copie des questions…' : 'Choisir un quiz…'}
        options={options}
        onChange={(event) => {
          const id = event.target.value
          if (id) run(async () => onImport(toDraft((await getQuiz(id)).questions)))
        }}
      />
      <ActionError error={failure} />
    </div>
  )
}

/** Questions d'un quiz existant : modifiables avant la première réponse, puis réussite par question. */
export function QuizQuestionsDialog({ assignment, canEdit, onClose, onSaved, courseId = null }) {
  const query = useAsync(() => getQuiz(assignment.id), `trainer:quiz:${assignment.id}`)
  return query.data?.editable && canEdit ? (
    <QuizEditDialog assignment={assignment} quiz={query.data} courseId={courseId} onClose={onClose} onSaved={onSaved} />
  ) : (
    <Dialog
      open
      side
      onClose={onClose}
      title="Réponses au quiz"
      description={assignment.title}
      footer={
        <Button variant="ghost" onClick={onClose}>
          Fermer
        </Button>
      }
    >
      {query.isLoading && <div className="h-40 animate-pulse rounded-lg bg-sunken" aria-busy="true" aria-label="Chargement du quiz" />}
      {query.isError && <ActionError error={query.error} />}
      {query.data && <QuizStatistics quiz={query.data} />}
    </Dialog>
  )
}

function QuizStatistics({ quiz }) {
  return (
    <div className="flex flex-col gap-5">
      <p className="text-small text-muted">
        {quiz.answersCount === 0
          ? 'Aucune réponse reçue.'
          : `${quiz.answersCount} réponse${quiz.answersCount > 1 ? 's' : ''} reçue${quiz.answersCount > 1 ? 's' : ''} : les questions ne peuvent plus changer.`}
      </p>
      <ol className="flex flex-col gap-4">
        {quiz.questions.map((question) => (
          <li key={question.id} className="flex flex-col gap-3 rounded-lg border border-line p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <p className="min-w-0 flex-1 text-small font-semibold text-text">
                {question.order}. {question.text}
              </p>
              {quiz.answersCount > 0 && (
                <StatusPill tone={question.correctCount * 2 >= quiz.answersCount ? 'success' : 'warning'}>
                  {question.correctCount}/{quiz.answersCount} juste{question.correctCount > 1 ? 's' : ''}
                </StatusPill>
              )}
            </div>
            <ul className="flex flex-col gap-1 text-small">
              {question.choices.map((choice) => (
                <li key={choice.text} className={choice.correct ? 'font-semibold text-success' : 'text-muted'}>
                  {choice.text}
                  {choice.correct && <span className="font-normal"> (bonne réponse)</span>}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
    </div>
  )
}

function QuizEditDialog({ assignment, quiz, courseId, onClose, onSaved }) {
  const [questions, setQuestions] = useState(() => (quiz.questions.length ? toDraft(quiz.questions) : [newQuestion()]))
  const [errors, setErrors] = useState({})
  const { saving, failure, run } = useSubmit()
  const save = () => {
    const found = draftErrors(questions)
    setErrors(found)
    if (Object.keys(found).length) return
    run(async () => {
      await saveQuizQuestions(assignment.id, toQuestions(questions))
      onSaved()
    })
  }
  return (
    <Dialog
      open
      side
      onClose={onClose}
      title="Questions du quiz"
      description={assignment.title}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Annuler
          </Button>
          <Button icon={Save} iconPosition="left" loading={saving} disabled={saving} onClick={save}>
            Enregistrer les questions
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-5">
        <p className="flex items-start gap-2 rounded-lg bg-surface p-4 text-small text-muted">
          <ListChecks className="mt-0.5 size-4 shrink-0 text-blue-600" aria-hidden="true" />
          Modifiables tant qu’aucun apprenant n’a répondu.
        </p>
        <QuizEditor questions={questions} errors={errors} onChange={setQuestions} currentId={assignment.id} courseId={courseId} />
        <ActionError error={failure} />
      </div>
    </Dialog>
  )
}

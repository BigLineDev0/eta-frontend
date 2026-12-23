import { Check, Send, X } from 'lucide-react'
import { useState } from 'react'
import { Dialog } from '@/components/app/Dialog'
import { StatusPill } from '@/components/app/StatusPill'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { formatDayShort, formatTime } from '@/demo/time'
import { useAsync } from '@/hooks/useAsync'
import { useSubmit } from '@/hooks/useSubmit'
import { getMyQuiz, submitQuiz } from '@/services/learnerService'
import { cn } from '@/utils/cn'
import { ActionError } from '../Team/teamLive'

const formatNumber = (value) => String(Math.round(value * 100) / 100).replace('.', ',')

/** Quiz en ligne : réponses (une seule tentative), note immédiate, correction après l'échéance. */
export function LearnerQuizDialog({ assignment, onClose, onAnswered }) {
  const query = useAsync(() => getMyQuiz(assignment.id), `learner:quiz:${assignment.id}`)
  const [result, setResult] = useState(null)
  const [answers, setAnswers] = useState({})
  const [confirming, setConfirming] = useState(false)
  const { saving, failure, run } = useSubmit()
  const quiz = result ?? query.data
  const open = Boolean(quiz?.work.canSubmit)
  const answered = Object.values(answers).filter((choices) => choices.length).length
  const missing = quiz ? quiz.questions.length - answered : 0

  const pick = (question, index) => {
    setConfirming(false)
    setAnswers((current) => {
      const picked = current[question.id] ?? []
      if (!question.multiple) return { ...current, [question.id]: [index] }
      return { ...current, [question.id]: picked.includes(index) ? picked.filter((item) => item !== index) : [...picked, index] }
    })
  }
  const submit = (event) => {
    event.preventDefault()
    // Les questions oubliées comptent zéro : une confirmation évite l'envoi par mégarde.
    if (missing > 0 && !confirming) {
      setConfirming(true)
      return
    }
    run(async () => {
      const next = await submitQuiz(assignment.id, answers)
      setResult(next)
      onAnswered(next.work)
    })
  }

  return (
    <Dialog
      open
      side
      onClose={onClose}
      title={assignment.title}
      description={open ? 'Une seule tentative : relisez vos réponses avant de les envoyer.' : 'Quiz en ligne'}
      footer={
        open ? (
          <>
            <Button variant="ghost" onClick={onClose}>
              Plus tard
            </Button>
            <Button type="submit" form="quiz-form" icon={Send} iconPosition="left" loading={saving} disabled={saving || answered === 0}>
              {confirming ? 'Envoyer quand même' : 'Envoyer mes réponses'}
            </Button>
          </>
        ) : (
          <Button variant="ghost" onClick={onClose}>
            Fermer
          </Button>
        )
      }
    >
      {query.isLoading && <div className="h-48 animate-pulse rounded-lg bg-sunken" aria-busy="true" aria-label="Chargement du quiz" />}
      {query.isError && <ActionError error={query.error} />}
      {quiz && (
        <form id="quiz-form" noValidate onSubmit={submit} className="flex flex-col gap-6">
          {quiz.work.grade ? (
            <div className="flex flex-col gap-1 rounded-lg bg-surface p-4" role="status">
              <p className="text-h3 font-semibold text-blue-800 tabular">
                {formatNumber(quiz.work.grade.score)}/{formatNumber(quiz.work.assignment.maxScore)}
              </p>
              <p className="text-small text-muted">
                {quiz.correctionAvailable
                  ? 'Voici la correction de vos réponses.'
                  : `La correction s’affichera ici après l’échéance, le ${formatDayShort(quiz.work.assignment.due)} à ${formatTime(quiz.work.assignment.due)}.`}
              </p>
            </div>
          ) : (
            !open && <Alert tone="info">Ce quiz n’accepte plus de réponse.</Alert>
          )}
          {quiz.work.assignment.instructions && (
            <p className="rounded-lg bg-surface p-4 text-small whitespace-pre-line text-muted">{quiz.work.assignment.instructions}</p>
          )}
          <ol className="flex flex-col gap-6">
            {quiz.questions.map((question, index) => (
              <li key={question.id}>
                <Question
                  question={question}
                  index={index}
                  picked={open ? (answers[question.id] ?? []) : question.picked}
                  onPick={open ? (choice) => pick(question, choice) : null}
                />
              </li>
            ))}
          </ol>
          {confirming && (
            <Alert tone="warning">
              {missing} question{missing > 1 ? 's' : ''} sans réponse : {missing > 1 ? 'elles compteront' : 'elle comptera'} zéro.
            </Alert>
          )}
          <ActionError error={failure} />
        </form>
      )}
    </Dialog>
  )
}

function Question({ question, index, picked, onPick }) {
  const corrected = question.correctChoices !== null
  return (
    <fieldset disabled={!onPick} className="flex flex-col gap-3">
      <legend className="mb-3 flex w-full flex-wrap items-start justify-between gap-2">
        <span className="min-w-0 flex-1 text-body font-semibold text-text">
          {index + 1}. {question.text}
        </span>
        {corrected && question.isCorrect !== null ? (
          <StatusPill tone={question.isCorrect ? 'success' : 'danger'}>{question.isCorrect ? 'Juste' : 'Faux'}</StatusPill>
        ) : (
          <span className="text-caption text-muted tabular">
            {formatNumber(question.points)} point{question.points > 1 ? 's' : ''}
          </span>
        )}
      </legend>
      {question.multiple && <p className="-mt-2 text-caption text-muted">Plusieurs réponses possibles.</p>}
      {question.choices.map((choice, position) => {
        const checked = picked.includes(position)
        const right = corrected && question.correctChoices.includes(position)
        return (
          <label
            key={choice}
            className={cn(
              'flex min-h-11 items-center gap-3 rounded-md border px-3 py-2 text-small text-text transition-colors',
              onPick && 'cursor-pointer hover:border-line-strong',
              right ? 'border-success bg-success-bg' : checked ? 'border-blue-600 bg-blue-100/50' : 'border-line bg-white',
            )}
          >
            <input
              type={question.multiple ? 'checkbox' : 'radio'}
              name={`question-${question.id}`}
              checked={checked}
              onChange={() => onPick?.(position)}
              className="size-[18px] shrink-0 accent-blue-800"
            />
            <span className="min-w-0 flex-1">{choice}</span>
            {right && (
              <>
                <Check className="size-4 shrink-0 text-success" aria-hidden="true" />
                <span className="sr-only">Bonne réponse</span>
              </>
            )}
            {corrected && checked && !right && (
              <>
                <X className="size-4 shrink-0 text-danger" aria-hidden="true" />
                <span className="sr-only">Réponse fausse</span>
              </>
            )}
          </label>
        )
      })}
      {question.explanation && <p className="rounded-md bg-surface px-3 py-2 text-small text-muted">{question.explanation}</p>}
    </fieldset>
  )
}

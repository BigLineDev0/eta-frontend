import { Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Panel } from '@/components/app/Panel'
import { useNotify } from '@/components/app/notifyContext'
import { SelectField } from '@/components/ui/form/Inputs'
import { useAsync } from '@/hooks/useAsync'
import { deleteBankQuestion, listBankQuestions, listBankThemes } from '@/services/questionBankService'
import { ConfirmDialog } from './organizationDialogs'

const plural = (count, word) => `${count} ${word}${count > 1 ? 's' : ''}`

/**
 * Banque de questions de la formation (PED-008), alimentée par les formateurs depuis leurs quiz.
 * La pédagogie la consulte par thème et peut retirer une question (retrait journalisé) ; les quiz
 * qui l'ont reprise en gardent leur copie.
 */
export function QuestionBankPanel({ course, canEdit }) {
  const notify = useNotify()
  const [theme, setTheme] = useState('')
  const [version, setVersion] = useState(0)
  const [removing, setRemoving] = useState(null)
  const themes = useAsync(() => listBankThemes(course.id), `bank:themes:${course.id}:${version}`)
  const questions = useAsync(() => listBankQuestions({ courseId: course.id, theme }), `bank:questions:${course.id}:${theme}:${version}`)
  const total = (themes.data ?? []).reduce((sum, row) => sum + row.count, 0)

  return (
    <Panel
      id="question-bank"
      title="Banque de questions"
      description={
        themes.data
          ? `${plural(total, 'question')} · ${plural(themes.data.length, 'thème')}. Alimentée par les formateurs depuis leurs quiz.`
          : 'Alimentée par les formateurs depuis leurs quiz.'
      }
    >
      {themes.data && total === 0 ? (
        <p className="text-small text-muted">Aucune question pour l’instant.</p>
      ) : (
        <div className="flex flex-col gap-4">
          <SelectField
            label="Thème"
            value={theme}
            placeholder="Tous les thèmes"
            options={(themes.data ?? []).map((row) => ({ value: row.theme, label: `${row.theme} (${row.count})` }))}
            onChange={(event) => setTheme(event.target.value)}
          />
          {(questions.isError || themes.isError) && (
            <p role="alert" className="text-small text-danger">
              Banque indisponible pour le moment.
            </p>
          )}
          <ul className="flex flex-col divide-y divide-line">
            {(questions.data ?? []).map((question) => (
              <li key={question.id} className="flex items-start justify-between gap-3 py-3">
                <div className="flex min-w-0 flex-col gap-1">
                  <p className="text-small font-semibold text-text">{question.text}</p>
                  <ul className="flex flex-col gap-0.5 text-caption text-muted">
                    {question.choices.map((choice) => (
                      <li key={choice.text} className={choice.correct ? 'font-semibold text-success' : undefined}>
                        {choice.correct ? '✓ ' : '· '}
                        {choice.text}
                      </li>
                    ))}
                  </ul>
                  <p className="text-caption text-subtle">
                    {question.theme} · {plural(question.points, 'point')}
                    {question.author ? ` · ${question.author}` : ''}
                  </p>
                </div>
                {canEdit && (
                  <button
                    type="button"
                    aria-label={`Retirer de la banque : ${question.text}`}
                    onClick={() => setRemoving(question)}
                    className="grid size-10 shrink-0 place-items-center rounded-md text-muted transition-colors hover:bg-sunken hover:text-danger"
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
      {removing && (
        <ConfirmDialog
          title="Retirer de la banque"
          description={removing.text}
          intro="Les quiz qui ont déjà repris cette question en gardent leur copie."
          confirmLabel="Retirer"
          icon={Trash2}
          onClose={() => setRemoving(null)}
          onConfirm={async () => {
            await deleteBankQuestion(removing.id)
            setRemoving(null)
            setVersion((value) => value + 1)
            notify('Question retirée de la banque.')
          }}
        />
      )}
    </Panel>
  )
}

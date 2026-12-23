/** Brouillon des questions d'un quiz, dans la forme du formulaire (`key` stable pour React). */

const newChoice = (text = '', correct = false) => ({ key: crypto.randomUUID(), text, correct })

export const newQuestion = () => ({
  key: crypto.randomUUID(),
  text: '',
  points: '1',
  explanation: '',
  choices: [newChoice('', true), newChoice()],
})

export const addChoice = (question) => ({ ...question, choices: [...question.choices, newChoice()] })

/** Questions de l'API → formulaire. */
export const toDraft = (questions) =>
  questions.map((question) => ({
    key: crypto.randomUUID(),
    text: question.text,
    points: String(question.points),
    explanation: question.explanation,
    choices: question.choices.map((choice) => newChoice(choice.text, choice.correct)),
  }))

/** Formulaire → API ; les lignes de réponse laissées vides sont ignorées. */
export const toQuestions = (draft) =>
  draft.map((question) => ({
    text: question.text.trim(),
    points: Number(question.points),
    explanation: question.explanation.trim(),
    choices: question.choices.filter((choice) => choice.text.trim()).map(({ text, correct }) => ({ text: text.trim(), correct })),
  }))

/** Premier défaut d'une question, ou `null` ; le serveur refait ces contrôles. */
function questionError(question) {
  if (!question.text) return 'Rédigez la question.'
  if (!(question.points > 0)) return 'Indiquez un nombre de points positif.'
  if (question.choices.length < 2) return 'Proposez au moins deux réponses.'
  if (new Set(question.choices.map((choice) => choice.text)).size < question.choices.length) return 'Deux réponses sont identiques.'
  if (!question.choices.some((choice) => choice.correct)) return 'Cochez la ou les bonnes réponses.'
  return null
}

/** `{ [key]: message }` pour les questions à corriger. */
export function draftErrors(draft) {
  const questions = toQuestions(draft)
  return Object.fromEntries(draft.map((item, index) => [item.key, questionError(questions[index])]).filter(([, message]) => message))
}

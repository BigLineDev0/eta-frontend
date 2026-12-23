import { Send } from 'lucide-react'
import { useEffect, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ConsentLabel } from '@/components/common/ConsentLabel'
import { SubmissionFeedback } from '@/components/common/SubmissionFeedback'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { CheckboxField, SelectField, TextAreaField, TextField } from '@/components/ui/form/Inputs'
import { DELIVERY_MODES } from '@/data/courses'
import { LEARNER_SITUATIONS, LEVELS, ORIGIN_CHANNELS } from '@/data/formOptions'
import { useCourses } from '@/hooks/useCourses'
import { useAsync } from '@/hooks/useAsync'
import { useForm } from '@/hooks/useForm'
import { getOpenSessions } from '@/services/courseService'
import { submitPreRegistration } from '@/services/leadService'
import { formatIsoDate } from '@/utils/format'
import { email, maxLength, minLength, phone, required } from '@/utils/validators'

const SCHEMA = {
  firstName: [required('Indiquez votre prénom.'), minLength(2, 'Prénom trop court.'), maxLength(60)],
  lastName: [required('Indiquez votre nom.'), minLength(2, 'Nom trop court.'), maxLength(60)],
  email: [required('Indiquez votre adresse e-mail.'), email()],
  phone: [required('Indiquez un numéro pour être recontacté.'), phone()],
  course: [required('Choisissez la formation qui vous intéresse.')],
  preferredSession: [],
  deliveryMode: [],
  situation: [required('Indiquez votre situation actuelle.')],
  level: [],
  originChannel: [],
  message: [maxLength(1000)],
  consent: [required('Votre accord est nécessaire pour traiter votre demande.')],
}

function Fieldset({ legend, step, children }) {
  return (
    <fieldset className="flex flex-col gap-5 border-t border-line pt-8 first-of-type:border-0 first-of-type:pt-0">
      <legend className="float-left mb-5 flex w-full items-center gap-3 text-h4 font-semibold text-blue-800">
        <span className="grid size-7 place-items-center rounded-md bg-blue-100 text-caption font-bold text-blue-800 tabular">{step}</span>
        {legend}
      </legend>
      <div className="clear-both flex flex-col gap-5">{children}</div>
    </fieldset>
  )
}

export function PreRegistrationForm() {
  const [searchParams] = useSearchParams()
  const { data: courses, isError: coursesError } = useCourses()

  const courseOptions = useMemo(() => (courses ?? []).map((course) => ({ value: course.slug, label: course.title })), [courses])

  const preselected = searchParams.get('formation') ?? ''
  const initialValues = useMemo(
    () => ({
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      course: preselected,
      preferredSession: '',
      deliveryMode: '',
      situation: '',
      level: '',
      originChannel: '',
      message: '',
      consent: false,
    }),
    [preselected],
  )

  const { field, handleSubmit, status, submitError, result, reset, values, setValues } = useForm({
    initialValues,
    schema: SCHEMA,
    onSubmit: submitPreRegistration,
  })

  // Formation présélectionnée par l'URL mais inconnue du catalogue : on la retire.
  useEffect(() => {
    if (courses && values.course && !courses.some((course) => course.slug === values.course)) {
      setValues((previous) => ({ ...previous, course: '' }))
    }
  }, [courses, values.course, setValues])

  const selectedCourse = courses?.find((course) => course.slug === values.course)

  // Sessions ouvertes de la formation choisie (API) : la liste n'apparaît que s'il y en a.
  const { data: openSessions } = useAsync(() => getOpenSessions(values.course), `open-sessions:${values.course}`)
  const sessionOptions = (openSessions ?? []).map((session) => ({
    value: String(session.id),
    label: `${session.label} — à partir du ${formatIsoDate(session.startDate)}`,
  }))
  const modeOptions = DELIVERY_MODES.filter((mode) => !selectedCourse || selectedCourse.deliveryModes.includes(mode.id)).map((mode) => ({
    value: mode.id,
    label: mode.label,
  }))

  // Une session ou une modalité qui ne correspond plus à la formation choisie est retirée.
  useEffect(() => {
    if (values.preferredSession && openSessions && !openSessions.some((session) => String(session.id) === values.preferredSession)) {
      setValues((previous) => ({ ...previous, preferredSession: '' }))
    }
  }, [openSessions, values.preferredSession, setValues])
  useEffect(() => {
    if (values.deliveryMode && selectedCourse && !selectedCourse.deliveryModes.includes(values.deliveryMode)) {
      setValues((previous) => ({ ...previous, deliveryMode: '' }))
    }
  }, [selectedCourse, values.deliveryMode, setValues])

  if (status === 'success') {
    return (
      <div className="rounded-xl border border-line bg-white p-6 shadow-md md:p-10">
        <SubmissionFeedback
          result={result}
          successTitle="Votre préinscription est enregistrée"
          successText={
            result?.acknowledgmentSent
              ? `Merci ! Un accusé de réception vient de partir à ${values.email}. L’équipe des admissions va étudier votre demande et vous recontactera par téléphone ou par e-mail.`
              : 'Merci ! L’équipe des admissions va étudier votre demande et vous recontactera par téléphone ou par e-mail.'
          }
          onReset={reset}
          resetLabel="Faire une autre préinscription"
        >
          {selectedCourse && (
            <p className="text-small text-text">
              Formation demandée : <strong className="font-semibold text-blue-800">{selectedCourse.title}</strong>
            </p>
          )}
        </SubmissionFeedback>
      </div>
    )
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      aria-label="Formulaire de préinscription"
      className="flex flex-col gap-8 rounded-xl border border-line bg-white p-6 shadow-md md:p-10"
    >
      <p className="text-small text-muted">
        Les champs marqués <span className="text-danger">*</span> sont obligatoires.
      </p>

      {status === 'error' && submitError && (
        <Alert tone="error" title="L’envoi a échoué">
          {submitError}
        </Alert>
      )}
      {coursesError && (
        <Alert tone="warning">
          La liste des formations n’a pas pu être chargée. Rechargez la page ou indiquez la formation dans votre message.
        </Alert>
      )}

      <Fieldset legend="Vos informations" step="1">
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <TextField label="Prénom" required autoComplete="given-name" {...field('firstName')} />
          <TextField label="Nom" required autoComplete="family-name" {...field('lastName')} />
        </div>
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <TextField
            label="E-mail"
            type="email"
            required
            autoComplete="email"
            inputMode="email"
            placeholder="nom@domaine.com"
            {...field('email')}
          />
          <TextField
            label="Téléphone"
            type="tel"
            required
            autoComplete="tel"
            inputMode="tel"
            placeholder="77 123 45 67"
            hint="De préférence joignable sur WhatsApp"
            {...field('phone')}
          />
        </div>
      </Fieldset>

      <Fieldset legend="Votre projet" step="2">
        <SelectField
          label="Formation souhaitée"
          required
          options={courseOptions}
          placeholder={courses ? 'Choisissez une formation' : 'Chargement des formations…'}
          {...field('course')}
        />
        {sessionOptions.length > 0 && (
          <SelectField label="Session souhaitée" options={sessionOptions} placeholder="Pas de préférence" {...field('preferredSession')} />
        )}
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <SelectField label="Modalité souhaitée" options={modeOptions} placeholder="Pas de préférence" {...field('deliveryMode')} />
          <SelectField label="Situation actuelle" required options={LEARNER_SITUATIONS} {...field('situation')} />
        </div>
        <SelectField label="Votre niveau dans ce domaine" options={LEVELS} placeholder="Je ne sais pas" {...field('level')} />
      </Fieldset>

      <Fieldset legend="Pour finir" step="3">
        <SelectField
          label="Comment avez-vous connu l’académie ?"
          options={ORIGIN_CHANNELS}
          placeholder="Facultatif"
          {...field('originChannel')}
        />
        <TextAreaField
          label="Votre message"
          rows={4}
          hint="Facultatif : vos objectifs, vos disponibilités, vos questions."
          {...field('message')}
        />
        <CheckboxField label={<ConsentLabel />} {...field('consent')} />
      </Fieldset>

      <div className="flex flex-col gap-3 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-caption text-muted">Vos données sont utilisées uniquement pour traiter votre demande.</p>
        <Button type="submit" size="lg" loading={status === 'submitting'} icon={Send} className="w-full sm:w-auto">
          {status === 'submitting' ? 'Envoi en cours…' : 'Envoyer ma préinscription'}
        </Button>
      </div>
    </form>
  )
}

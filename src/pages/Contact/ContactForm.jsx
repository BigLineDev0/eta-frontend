import { Send } from 'lucide-react'
import { ConsentLabel } from '@/components/common/ConsentLabel'
import { SubmissionFeedback } from '@/components/common/SubmissionFeedback'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { CheckboxField, SelectField, TextAreaField, TextField } from '@/components/ui/form/Inputs'
import { CONTACT_SUBJECTS } from '@/data/formOptions'
import { useForm } from '@/hooks/useForm'
import { sendContactMessage } from '@/services/leadService'
import { email, maxLength, minLength, phone, required } from '@/utils/validators'

const INITIAL_VALUES = { fullName: '', email: '', phone: '', subject: '', message: '', consent: false }

const SCHEMA = {
  fullName: [required('Indiquez votre nom complet.'), minLength(2, 'Nom trop court.'), maxLength(120)],
  email: [required('Indiquez votre adresse e-mail.'), email()],
  phone: [phone()],
  subject: [required('Choisissez l’objet de votre message.')],
  message: [required('Écrivez votre message.'), minLength(10, 'Votre message doit contenir au moins 10 caractères.'), maxLength(2000)],
  consent: [required('Votre accord est nécessaire pour traiter votre message.')],
}

export function ContactForm() {
  const { field, handleSubmit, status, submitError, result, reset } = useForm({
    initialValues: INITIAL_VALUES,
    schema: SCHEMA,
    onSubmit: sendContactMessage,
  })

  return (
    <div className="rounded-xl border border-line bg-white p-6 shadow-md md:p-10">
      {status === 'success' ? (
        <SubmissionFeedback
          result={result}
          successTitle="Message envoyé"
          successText="Merci pour votre message. Un membre de l’équipe vous répondra dans les meilleurs délais."
          onReset={reset}
          resetLabel="Écrire un autre message"
        />
      ) : (
        <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-5" aria-labelledby="contact-form-title">
          <div className="flex flex-col gap-1">
            <h2 id="contact-form-title" className="text-h3 font-semibold text-blue-800">
              Envoyer un message
            </h2>
            <p className="text-small text-muted">
              Les champs marqués <span className="text-danger">*</span> sont obligatoires.
            </p>
          </div>

          {status === 'error' && submitError && (
            <Alert tone="error" title="L’envoi a échoué">
              {submitError}
            </Alert>
          )}

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <TextField label="Nom complet" required autoComplete="name" placeholder="Ex. Awa Ndiaye" {...field('fullName')} />
            <TextField
              label="E-mail"
              type="email"
              required
              autoComplete="email"
              inputMode="email"
              placeholder="nom@domaine.com"
              {...field('email')}
            />
          </div>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <TextField
              label="Téléphone"
              type="tel"
              autoComplete="tel"
              inputMode="tel"
              placeholder="77 123 45 67"
              hint="Facultatif"
              {...field('phone')}
            />
            <SelectField label="Objet" required options={CONTACT_SUBJECTS} {...field('subject')} />
          </div>
          <TextAreaField label="Message" required rows={6} placeholder="Votre question, votre projet…" {...field('message')} />
          <CheckboxField label={<ConsentLabel purpose="répondre à mon message" />} {...field('consent')} />

          <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between">
            <Button type="submit" size="lg" loading={status === 'submitting'} icon={Send} className="w-full sm:w-auto">
              {status === 'submitting' ? 'Envoi en cours…' : 'Envoyer le message'}
            </Button>
          </div>
        </form>
      )}
    </div>
  )
}

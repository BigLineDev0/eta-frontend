import { Clock, Mail, MailCheck, Send } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { TextField } from '@/components/ui/form/Inputs'
import { ROUTES } from '@/config/routes'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { useForm } from '@/hooks/useForm'
import { requestPasswordReset } from '@/services/authService'
import { email, required } from '@/utils/validators'
import { AuthLayout } from './AuthLayout'

const SCHEMA = { email: [required('Indiquez votre adresse e-mail.'), email()] }
const INITIAL_VALUES = { email: '' }

const NOTES = [
  { icon: MailCheck, text: 'Si un compte correspond à cette adresse, un lien vous est envoyé par e-mail.' },
  { icon: Clock, text: 'Le lien est valable une heure et ne sert qu’une fois.' },
]

/** Demande d'un lien de réinitialisation. La réponse ne révèle pas si le compte existe. */
export default function ForgotPasswordPage() {
  useDocumentMeta({ title: 'Mot de passe oublié' })
  const { field, handleSubmit, status, submitError, values } = useForm({
    initialValues: INITIAL_VALUES,
    schema: SCHEMA,
    onSubmit: (form) => requestPasswordReset({ email: form.email.trim() }),
  })

  return (
    <AuthLayout
      title="Mot de passe oublié"
      lead="Indiquez l’adresse e-mail de votre compte : vous recevrez un lien pour choisir un nouveau mot de passe."
      notes={NOTES}
    >
      {status === 'success' ? (
        <div role="status" className="flex flex-col items-start gap-5">
          <h2 className="text-h3 font-semibold text-blue-800">Vérifiez votre messagerie</h2>
          <p className="text-body text-muted">
            Si un compte correspond à <strong className="font-semibold text-text">{values.email.trim()}</strong>, un e-mail vient de vous
            être envoyé. Pensez à regarder dans les courriers indésirables.
          </p>
          <Button to={ROUTES.login} variant="secondary">
            Retour à la connexion
          </Button>
        </div>
      ) : (
        <form noValidate onSubmit={handleSubmit} aria-label="Mot de passe oublié" className="flex flex-col gap-6">
          {status === 'error' && submitError && (
            <Alert tone="error" title="L’envoi a échoué">
              {submitError}
            </Alert>
          )}
          <TextField label="Adresse e-mail" type="email" icon={Mail} required autoComplete="email" inputMode="email" {...field('email')} />
          <Button type="submit" size="lg" loading={status === 'submitting'} icon={Send} className="w-full">
            {status === 'submitting' ? 'Envoi…' : 'Recevoir le lien'}
          </Button>
          <Link
            to={ROUTES.login}
            className="self-center rounded-sm text-small font-semibold text-blue-600 underline-offset-2 hover:text-blue-800 hover:underline"
          >
            Retour à la connexion
          </Link>
        </form>
      )}
    </AuthLayout>
  )
}

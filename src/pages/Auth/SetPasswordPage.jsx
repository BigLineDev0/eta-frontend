import { KeyRound, ListChecks, LogIn, ShieldCheck } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { PasswordField } from '@/components/ui/form/Inputs'
import { ROUTES } from '@/config/routes'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { useForm } from '@/hooks/useForm'
import { confirmPasswordReset } from '@/services/authService'
import { minLength, required } from '@/utils/validators'
import { AuthLayout } from './AuthLayout'

const sameAs = (other, message) => (value, values) => (value === values[other] ? null : message)

const SCHEMA = {
  newPassword: [required('Choisissez un mot de passe.'), minLength(10, '10 caractères minimum.')],
  confirmation: [required('Confirmez le mot de passe.'), sameAs('newPassword', 'Les deux mots de passe ne correspondent pas.')],
}
const INITIAL_VALUES = { newPassword: '', confirmation: '' }

const NOTES = [
  { icon: ListChecks, text: 'Au moins 10 caractères, ni trop courant ni trop proche de votre nom ou de votre e-mail.' },
  { icon: ShieldCheck, text: 'Vos autres sessions ouvertes sont fermées après le changement.' },
]

const TEXTS = {
  set: {
    meta: 'Activer mon compte',
    title: 'Activer mon compte',
    lead: 'Bienvenue à l’académie. Définissez le mot de passe de votre compte pour accéder à votre espace.',
    form: 'Mon mot de passe',
  },
  reset: {
    meta: 'Nouveau mot de passe',
    title: 'Nouveau mot de passe',
    lead: 'Choisissez le nouveau mot de passe de votre compte. Vous vous connecterez ensuite normalement.',
    form: 'Nouveau mot de passe',
  },
}

/**
 * Définition du mot de passe depuis un lien reçu par e-mail : invitation (`mode="set"`) ou
 * réinitialisation (`mode="reset"`). Le lien ne sert qu'une fois ; le serveur vérifie sa validité.
 */
export default function SetPasswordPage({ mode = 'reset' }) {
  const text = TEXTS[mode]
  useDocumentMeta({ title: text.meta })
  const [searchParams] = useSearchParams()
  const uid = searchParams.get('uid')
  const token = searchParams.get('token')

  const { field, handleSubmit, status, submitError } = useForm({
    initialValues: INITIAL_VALUES,
    schema: SCHEMA,
    onSubmit: (values) => confirmPasswordReset({ uid, token, newPassword: values.newPassword }),
  })

  const linkInvalid = !uid || !token

  return (
    <AuthLayout title={text.title} lead={text.lead} notes={NOTES}>
      {status === 'success' ? (
        <div role="status" className="flex flex-col items-start gap-5">
          <h2 className="text-h3 font-semibold text-blue-800">Mot de passe enregistré</h2>
          <p className="text-body text-muted">Vous pouvez maintenant vous connecter avec votre adresse e-mail et ce mot de passe.</p>
          <Button to={ROUTES.login} icon={LogIn} iconPosition="left">
            Se connecter
          </Button>
        </div>
      ) : linkInvalid ? (
        <div className="flex flex-col items-start gap-5">
          <Alert tone="warning" title="Lien incomplet">
            Ouvrez le lien tel qu’il figure dans l’e-mail reçu, ou demandez-en un nouveau.
          </Alert>
          <Button to={ROUTES.passwordForgot} variant="secondary">
            Demander un nouveau lien
          </Button>
        </div>
      ) : (
        <form noValidate onSubmit={handleSubmit} aria-label={text.form} className="flex flex-col gap-6">
          {status === 'error' && submitError && (
            <Alert tone="error" title="Enregistrement impossible">
              {submitError}
              {/lien/i.test(submitError) && (
                <>
                  {' '}
                  <Link to={ROUTES.passwordForgot} className="font-semibold text-blue-600 underline-offset-2 hover:underline">
                    Demander un nouveau lien
                  </Link>
                </>
              )}
            </Alert>
          )}
          <PasswordField label="Mot de passe" required autoComplete="new-password" {...field('newPassword')} />
          <PasswordField label="Confirmation" required autoComplete="new-password" {...field('confirmation')} />
          <Button type="submit" size="lg" loading={status === 'submitting'} icon={KeyRound} className="w-full">
            {status === 'submitting' ? 'Enregistrement…' : 'Enregistrer le mot de passe'}
          </Button>
        </form>
      )}
    </AuthLayout>
  )
}

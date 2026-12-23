import { ArrowRight, BookOpenCheck, CalendarCheck, Lock, Mail, Wallet } from 'lucide-react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '@/auth/authContext'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { PasswordField, TextField } from '@/components/ui/form/Inputs'
import { ROUTES } from '@/config/routes'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { useForm } from '@/hooks/useForm'
import { email, required } from '@/utils/validators'
import { AuthLayout } from './AuthLayout'

const SCHEMA = {
  email: [required('Indiquez votre adresse e-mail.'), email()],
  password: [required('Indiquez votre mot de passe.')],
}

const INITIAL_VALUES = { email: '', password: '' }

const NOTES = [
  { icon: CalendarCheck, text: 'Planning, séances et présences à jour' },
  { icon: BookOpenCheck, text: 'Cours, devoirs et résultats au même endroit' },
  { icon: Wallet, text: 'Échéancier et reçus de paiement consultables' },
]

/** Page demandée avant la connexion : seulement une adresse interne des espaces. */
function safeNext(value) {
  return value && value.startsWith('/espace') && !value.startsWith('//') ? value : null
}

/** Connexion aux espaces (e-mail et mot de passe). Les cookies de session sont posés par l'API. */
export default function LoginPage() {
  useDocumentMeta({ title: 'Se connecter' })
  const auth = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const next = safeNext(searchParams.get('next'))

  const { field, handleSubmit, status, submitError } = useForm({
    initialValues: INITIAL_VALUES,
    schema: SCHEMA,
    onSubmit: async (values) => {
      const user = await auth.login({ email: values.email.trim(), password: values.password })
      navigate(next ?? user.home, { replace: true })
      return user
    },
  })

  if (auth.status === 'authenticated' && status !== 'submitting') return <Navigate to={next ?? auth.user.home} replace />

  return (
    <AuthLayout title="Connexion" lead="Accédez à votre espace de l’académie." notes={NOTES}>
      <form noValidate onSubmit={handleSubmit} aria-label="Connexion" className="flex flex-col gap-5">
        {searchParams.get('expired') && status !== 'error' && (
          <Alert tone="info">Votre session a expiré. Reconnectez-vous pour continuer.</Alert>
        )}
        {status === 'error' && submitError && (
          <Alert tone="error" title="Connexion impossible">
            {submitError}
          </Alert>
        )}
        <TextField
          label="Adresse e-mail"
          type="email"
          icon={Mail}
          required
          autoComplete="username"
          inputMode="email"
          placeholder="prenom.nom@exemple.sn"
          {...field('email')}
        />
        <div className="flex flex-col gap-2">
          <PasswordField label="Mot de passe" icon={Lock} required autoComplete="current-password" {...field('password')} />
          <Link
            to={ROUTES.passwordForgot}
            className="self-end rounded-sm text-small font-semibold text-blue-600 underline-offset-2 hover:text-blue-800 hover:underline"
          >
            Mot de passe oublié ?
          </Link>
        </div>
        <Button type="submit" size="lg" loading={status === 'submitting'} icon={ArrowRight} className="w-full">
          {status === 'submitting' ? 'Connexion…' : 'Se connecter'}
        </Button>
      </form>
      <div className="flex flex-col gap-5">
        <p className="flex items-center gap-4 text-small text-subtle" aria-hidden="true">
          <span className="h-px flex-1 bg-line" />
          ou
          <span className="h-px flex-1 bg-line" />
        </p>
        <p className="text-center text-small text-muted">
          Pas encore inscrit ?{' '}
          <Link to={ROUTES.preRegistration} className="font-semibold text-blue-600 underline-offset-2 hover:text-blue-800 hover:underline">
            Se préinscrire à une formation
          </Link>
        </p>
        <p className="text-center text-caption text-subtle">
          Première connexion : utilisez le lien d’activation reçu par e-mail pour choisir votre mot de passe.
        </p>
      </div>
    </AuthLayout>
  )
}

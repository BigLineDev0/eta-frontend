import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router-dom'
import photo from '@/assets/images/photos/hero-apprenante-classe.webp'
import { Logo } from '@/components/common/Logo'
import { ROUTES } from '@/config/routes'
import { SITE } from '@/config/site'

const CURRENT_YEAR = new Date().getFullYear()

/**
 * Écrans d'authentification en pleine page : photo de l'académie à gauche (dès 1024 px), formulaire à
 * droite. `title` est le titre de la page (h1), `lead` sa phrase d'introduction, `notes` les repères
 * affichés sur la photo.
 */
export function AuthLayout({ title, lead, notes = [], children }) {
  return (
    <div className="flex min-h-dvh bg-white">
      <aside className="relative hidden w-1/2 overflow-hidden bg-blue-900 lg:flex">
        <img src={photo} alt="" className="absolute inset-0 size-full object-cover" decoding="async" />
        <div className="absolute inset-0 bg-blue-900/85" aria-hidden="true" />
        <div className="relative flex w-full flex-col justify-between p-12 text-white xl:p-16">
          <Link to={ROUTES.home} aria-label={`${SITE.name} : accueil`} className="self-start rounded-md">
            <Logo variant="white" linked={false} />
          </Link>
          <div className="flex max-w-lg flex-col gap-6">
            <p className="font-display text-[2.5rem] leading-tight font-extrabold">{SITE.tagline}</p>
            <p className="text-lead text-blue-100">
              Apprenants, formateurs et équipe : un seul espace pour les cours, les devoirs, les présences et les paiements.
            </p>
            {notes.length > 0 && (
              <ul className="flex flex-col gap-4 pt-2">
                {notes.map(({ icon: Icon, text }) => (
                  <li key={text} className="flex items-start gap-3 text-body text-white">
                    <span className="grid size-8 shrink-0 place-items-center rounded-md bg-white/12">
                      <Icon className="size-4" aria-hidden="true" />
                    </span>
                    <span className="pt-1">{text}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <p className="text-caption text-blue-200">
            © {CURRENT_YEAR} {SITE.name}
          </p>
        </div>
      </aside>

      <main className="flex w-full flex-col px-5 py-6 sm:px-10 lg:w-1/2 lg:px-12">
        <div className="flex items-center justify-between gap-4">
          <Link
            to={ROUTES.home}
            className="inline-flex items-center gap-2 rounded-md py-2 text-small font-medium text-muted transition-colors hover:text-blue-800"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Retour à l’accueil
          </Link>
          <span className="lg:hidden">
            <Logo linked={false} />
          </span>
        </div>
        <div className="flex flex-1 items-center justify-center py-10">
          <div className="flex w-full max-w-md flex-col gap-8">
            <header className="flex flex-col gap-2">
              <h1 className="font-display text-h2 font-extrabold text-blue-800">{title}</h1>
              {lead && <p className="text-body text-muted">{lead}</p>}
            </header>
            {children}
          </div>
        </div>
      </main>
    </div>
  )
}

import { ArrowRight, FlaskConical, KeyRound, RotateCcw } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Reveal, RevealGroup, RevealItem } from '@/animations/Reveal'
import { Avatar } from '@/components/app/Avatar'
import { Breadcrumb } from '@/components/common/Breadcrumb'
import { Container } from '@/components/ui/Container'
import { ROUTES } from '@/config/routes'
import { DEMO_PROFILES } from '@/demo/profiles'
import { storeDemoProfile } from '@/demo/storage'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'

const GROUPS = [
  { title: 'Apprenants et formateurs', spaces: ['learner', 'trainer'] },
  { title: 'Équipe de l’académie', spaces: ['team'] },
]

const NOTES = [
  { icon: FlaskConical, text: 'Personnes, notes, présences et paiements sont fictifs : ils illustrent les écrans.' },
  { icon: RotateCcw, text: 'Les actions fonctionnent (appel, dépôt de devoir, paiement…) et sont effacées au rechargement.' },
  { icon: KeyRound, text: 'La connexion par identifiant et mot de passe sera branchée avec le backend.' },
]

/**
 * Entrée des espaces privés pendant la phase de prototype : choix d'un profil de démonstration
 * (aucun faux formulaire d'identification).
 */
export default function DemoLoginPage() {
  useDocumentMeta({ title: 'Espaces personnels (prototype)' })
  const navigate = useNavigate()

  const enter = (profile) => {
    storeDemoProfile(profile.id)
    navigate(profile.home)
  }

  return (
    <section className="relative -mt-20 bg-surface pt-20">
      <Container className="grid grid-cols-1 gap-12 py-12 md:py-16 lg:grid-cols-12 lg:gap-16 lg:py-20">
        <Reveal className="flex flex-col gap-6 lg:col-span-5">
          <Breadcrumb items={[{ label: 'Accueil', to: ROUTES.home }, { label: 'Espaces personnels' }]} />
          <p className="inline-flex items-center gap-2 self-start rounded-sm bg-orange-100 px-2.5 py-1 text-caption font-semibold text-orange-700">
            <FlaskConical className="size-3.5" aria-hidden="true" />
            Prototype à données d’exemple
          </p>
          <h1 className="font-display text-h1 font-extrabold text-blue-800">Découvrez les espaces personnels.</h1>
          <p className="text-lead text-muted">
            Choisissez un profil pour parcourir l’espace correspondant, tel qu’il fonctionnera une fois la plateforme en service.
          </p>
          <ul className="flex flex-col gap-4 border-t border-line pt-6">
            {NOTES.map(({ icon: Icon, text }) => (
              <li key={text} className="flex gap-3 text-small text-muted">
                <Icon className="mt-0.5 size-4 shrink-0 text-blue-800" aria-hidden="true" />
                {text}
              </li>
            ))}
          </ul>
        </Reveal>

        <div className="flex flex-col gap-8 lg:col-span-7">
          {GROUPS.map((group) => (
            <div key={group.title} className="flex flex-col gap-3">
              <h2 className="text-overline font-semibold tracking-[0.12em] text-muted uppercase">{group.title}</h2>
              <RevealGroup as="ul" stagger={0.06} className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {DEMO_PROFILES.filter((profile) => group.spaces.includes(profile.space)).map((profile) => (
                  <RevealItem as="li" key={profile.id} className="flex">
                    <button
                      type="button"
                      onClick={() => enter(profile)}
                      className="group flex w-full flex-col gap-4 rounded-xl border border-line bg-white p-5 text-left transition-[border-color,box-shadow,translate] duration-300 ease-out-soft hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-lift"
                    >
                      <span className="flex items-center gap-3">
                        <Avatar name={profile.name} />
                        <span className="flex min-w-0 flex-col">
                          <span className="text-body font-semibold text-blue-800">{profile.title}</span>
                          <span className="truncate text-caption text-muted">
                            {profile.name} · {profile.detail}
                          </span>
                        </span>
                      </span>
                      <span className="text-small text-muted">{profile.summary}</span>
                      <span className="mt-auto inline-flex items-center gap-1.5 text-small font-semibold text-blue-600 group-hover:text-blue-800">
                        Entrer dans l’espace
                        <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
                      </span>
                    </button>
                  </RevealItem>
                ))}
              </RevealGroup>
            </div>
          ))}
        </div>
      </Container>
    </section>
  )
}

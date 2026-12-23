import { ArrowRight, Info } from 'lucide-react'
import { Reveal, RevealGroup, RevealItem } from '@/animations/Reveal'
import { Button } from '@/components/ui/Button'
import { Container } from '@/components/ui/Container'
import { SectionHeading } from '@/components/ui/SectionHeading'
import { ROUTES } from '@/config/routes'
import { ADMISSION_ACTORS, ADMISSION_PROCESS, PRE_REGISTRATION_NOTICE } from '@/data/admissions'
import { cn } from '@/utils/cn'

const ACTOR_TONES = {
  you: 'bg-orange-100 text-orange-700',
  team: 'bg-blue-100 text-blue-800',
  academy: 'bg-blue-800 text-white',
}

/** Parcours d'admission en quatre étapes, avec qui agit à chaque étape. */
export function ProcessSection() {
  return (
    <section aria-labelledby="process-title" className="section-y bg-white">
      <Container>
        <Reveal>
          <SectionHeading
            id="process-title"
            eyebrow="Le parcours d’admission"
            title="Six étapes, de la demande à la première séance."
            description="À chaque étape, vous savez qui agit et ce qui vient ensuite."
          />
        </Reveal>

        <RevealGroup as="ol" stagger={0.08} className="mt-12 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4 lg:gap-6">
          {ADMISSION_PROCESS.map((step, index) => (
            <RevealItem
              as="li"
              key={step.title}
              className="group relative flex flex-col gap-4 overflow-hidden rounded-xl border border-line bg-white p-6 transition-[border-color,box-shadow,translate] duration-500 ease-out-soft hover:-translate-y-1 hover:border-blue-200 hover:shadow-lift md:p-7"
            >
              <div className="flex items-center justify-between gap-4">
                <span className="font-display text-h2 leading-none font-extrabold text-blue-100 tabular transition-colors duration-500 group-hover:text-blue-200">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <span className={cn('rounded-sm px-2.5 py-1 text-overline font-semibold', ACTOR_TONES[step.actor])}>
                  {ADMISSION_ACTORS[step.actor]}
                </span>
              </div>
              <h3 className="text-h4 font-semibold text-blue-800">{step.title}</h3>
              <p className="text-small text-muted">{step.text}</p>
            </RevealItem>
          ))}
        </RevealGroup>

        <Reveal className="mt-10 flex flex-col gap-6 rounded-xl border border-blue-200 bg-blue-100/60 p-6 md:flex-row md:items-center md:justify-between md:p-8">
          <div className="flex gap-4">
            <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-white text-blue-800 shadow-sm">
              <Info className="size-5" aria-hidden="true" />
            </span>
            <div className="flex flex-col gap-1">
              <p className="text-h4 font-semibold text-blue-800">{PRE_REGISTRATION_NOTICE.title}</p>
              <p className="max-w-[64ch] text-small text-text">{PRE_REGISTRATION_NOTICE.text}</p>
            </div>
          </div>
          <Button to={ROUTES.preRegistration} icon={ArrowRight} className="shrink-0 self-start md:self-center">
            Commencer
          </Button>
        </Reveal>
      </Container>
    </section>
  )
}

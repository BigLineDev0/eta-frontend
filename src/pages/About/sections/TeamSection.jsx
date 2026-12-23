import { Reveal, RevealGroup, RevealItem } from '@/animations/Reveal'
import { Container } from '@/components/ui/Container'
import { SectionHeading } from '@/components/ui/SectionHeading'
import { TEAM } from '@/data/team'

function TeamCard({ member }) {
  return (
    <figure className="group relative aspect-[4/5] overflow-hidden rounded-xl bg-sunken shadow-sm">
      <img
        src={member.photo}
        alt={`Portrait de ${member.name}, ${member.role}`}
        loading="lazy"
        decoding="async"
        className="absolute inset-0 size-full object-cover transition-transform duration-700 ease-out-soft group-hover:scale-[1.04]"
        style={{ objectPosition: member.position ?? 'center top' }}
      />
      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-3/4 bg-linear-to-t from-blue-900 via-blue-900/60 to-transparent" />
      <figcaption className="glass-dark absolute inset-x-3 bottom-3 rounded-lg p-4 transition-[translate] duration-500 ease-out-soft group-hover:-translate-y-1">
        <p className="flex items-center gap-2 text-[0.6875rem] font-semibold tracking-[0.12em] text-orange-400 uppercase">
          <span aria-hidden="true" className="size-1.5 rounded-full bg-orange-400" />
          {member.status}
        </p>
        <p className="mt-1.5 font-display text-h4 font-extrabold text-white">{member.name}</p>
        <p className="mt-0.5 text-small text-blue-100">{member.role}</p>
      </figcaption>
    </figure>
  )
}

/** L'équipe : portraits 4:5, légende en verre dépoli. */
export function TeamSection() {
  return (
    <section aria-labelledby="team-title" className="section-y bg-white">
      <Container>
        <Reveal>
          <SectionHeading
            id="team-title"
            eyebrow="Notre équipe"
            title="Les visages derrière votre succès."
            description="Fondateurs, responsable technique et formateurs : des praticiens du développement et du design, impliqués au quotidien dans la progression de chaque apprenant."
          />
        </Reveal>

        <RevealGroup as="ul" stagger={0.1} className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
          {TEAM.map((member) => (
            <RevealItem as="li" key={member.id}>
              <TeamCard member={member} />
            </RevealItem>
          ))}
        </RevealGroup>
      </Container>
    </section>
  )
}

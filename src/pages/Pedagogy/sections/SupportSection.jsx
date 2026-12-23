import { ShieldCheck } from 'lucide-react'
import { Reveal, RevealGroup, RevealItem } from '@/animations/Reveal'
import supportPhoto from '@/assets/images/photos/hero-accompagnement.webp'
import { Container } from '@/components/ui/Container'
import { SectionHeading } from '@/components/ui/SectionHeading'
import { SUPPORT } from '@/data/pedagogy'

/**
 * Prévention du décrochage (cahier des charges §8.6) : section bleu nuit,
 * photo d'accompagnement assombrie, étapes en cartes de verre dépoli.
 */
export function SupportSection() {
  return (
    <section aria-labelledby="support-title" className="section-y on-dark relative isolate overflow-hidden bg-blue-900">
      <img
        src={supportPhoto}
        alt=""
        aria-hidden="true"
        loading="lazy"
        className="absolute inset-0 -z-10 size-full object-cover opacity-30"
      />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-r from-blue-900 via-blue-900/90 to-blue-900/70" />

      <Container className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16">
        <Reveal className="flex flex-col gap-8 lg:col-span-5">
          <SectionHeading id="support-title" tone="light" eyebrow={SUPPORT.eyebrow} title={SUPPORT.title} description={SUPPORT.text} />
          <p className="flex max-w-[52ch] gap-3 border-l-2 border-orange-500 pl-4 text-small text-blue-100">
            <ShieldCheck className="mt-0.5 size-5 shrink-0 text-orange-400" aria-hidden="true" />
            {SUPPORT.note}
          </p>
        </Reveal>

        <RevealGroup as="ol" stagger={0.1} className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7 lg:gap-5">
          {SUPPORT.steps.map((step, index) => (
            <RevealItem
              as="li"
              key={step.title}
              className="glass-dark flex flex-col gap-4 rounded-xl p-6 transition-[background-color,translate] duration-500 ease-out-soft hover:-translate-y-1 hover:bg-white/10 md:p-7"
            >
              <span className="text-caption font-semibold tracking-[0.12em] text-orange-400 uppercase tabular">Étape {index + 1}</span>
              <h3 className="text-h3 font-semibold text-white">{step.title}</h3>
              <p className="text-body text-blue-100">{step.text}</p>
            </RevealItem>
          ))}
        </RevealGroup>
      </Container>
    </section>
  )
}

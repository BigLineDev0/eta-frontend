import { Reveal } from '@/animations/Reveal'
import banner from '@/assets/images/photos/hero-apprenante-classe.webp'
import { PageHeader } from '@/components/common/PageHeader'
import { Container } from '@/components/ui/Container'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { AdmissionSteps } from './AdmissionSteps'
import { PreRegistrationForm } from './PreRegistrationForm'

export default function PreRegistrationPage() {
  useDocumentMeta({
    title: 'Préinscription',
    description: 'Préinscrivez-vous à une formation ELITE TECH ACADEMY : l’équipe des admissions étudie votre demande et vous recontacte.',
  })

  return (
    <>
      <PageHeader
        eyebrow="Préinscription"
        title="Faites le premier pas vers votre formation."
        description="Remplissez ce formulaire en quelques minutes. La préinscription n’est pas une inscription définitive : elle permet à l’équipe d’étudier votre projet et de vous recontacter."
        image={{ src: banner, position: 'center 30%' }}
      />
      <section className="section-y bg-white">
        <Container className="grid gap-12 lg:grid-cols-12 lg:gap-16">
          <Reveal className="lg:col-span-8">
            <PreRegistrationForm />
          </Reveal>
          <Reveal className="lg:col-span-4" delay={0.1}>
            <AdmissionSteps />
          </Reveal>
        </Container>
      </section>
    </>
  )
}

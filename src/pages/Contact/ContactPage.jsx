import { Reveal } from '@/animations/Reveal'
import banner from '@/assets/images/photos/banniere-contact.webp'
import { PageHeader } from '@/components/common/PageHeader'
import { Container } from '@/components/ui/Container'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { ContactDetails } from './ContactDetails'
import { ContactForm } from './ContactForm'

export default function ContactPage() {
  useDocumentMeta({
    title: 'Contact',
    description: 'Contactez ELITE TECH ACADEMY pour toute question sur nos formations, les admissions ou un partenariat.',
  })

  return (
    <>
      <PageHeader
        eyebrow="Contact"
        title="Parlons de votre projet de formation."
        description="Une question sur une formation, les modalités ou un partenariat ? Écrivez-nous : un membre de l’équipe vous répondra."
        image={{ src: banner, position: 'center 30%' }}
      />
      <section className="section-y bg-white">
        <Container className="grid gap-12 lg:grid-cols-12 lg:gap-16">
          <Reveal className="lg:col-span-5">
            <ContactDetails />
          </Reveal>
          <Reveal className="lg:col-span-7" delay={0.1}>
            <ContactForm />
          </Reveal>
        </Container>
      </section>
    </>
  )
}

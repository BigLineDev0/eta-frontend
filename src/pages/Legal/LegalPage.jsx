import { PageHeader } from '@/components/common/PageHeader'
import { Container } from '@/components/ui/Container'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'

/**
 * Gabarit des pages légales : rubriques numérotées.
 * Chaque rubrique porte un ou plusieurs paragraphes (`paragraphs`).
 */
export function LegalPage({ title, description, sections }) {
  useDocumentMeta({ title, description })
  return (
    <>
      <PageHeader title={title} description={description} />
      <section className="section-y bg-white">
        <Container className="max-w-[820px]">
          <ol className="flex flex-col gap-8">
            {sections.map((section, index) => (
              <li key={section.title} className="flex flex-col gap-3 border-b border-line pb-8 last:border-0">
                <h2 className="text-h3 font-semibold text-blue-800">
                  {index + 1}. {section.title}
                </h2>
                {section.paragraphs.map((paragraph) => (
                  <p key={paragraph} className="text-body text-muted">
                    {paragraph}
                  </p>
                ))}
              </li>
            ))}
          </ol>
        </Container>
      </section>
    </>
  )
}

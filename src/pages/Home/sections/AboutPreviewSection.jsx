import { ArrowRight } from 'lucide-react'
import { Reveal } from '@/animations/Reveal'
import { VideoBlock } from '@/components/common/VideoBlock'
import { Button } from '@/components/ui/Button'
import { Container } from '@/components/ui/Container'
import { SectionHeading } from '@/components/ui/SectionHeading'
import { ROUTES } from '@/config/routes'
import { ABOUT_PREVIEW } from '@/data/institution'
import { useSiteContent } from '@/hooks/useSiteContent'
import { textOf } from '@/services/siteContentService'

/** « Qui sommes-nous ? » : texte à gauche, vidéo 16:9 à droite. */
export function AboutPreviewSection() {
  const { eyebrow, video } = ABOUT_PREVIEW
  const { texts, presentationVideoId } = useSiteContent()
  const { title } = texts.aboutPreview
  const intro = textOf(texts.aboutPreview)
  const points = ['mission', 'vision', 'approach'].map((key) => ({ title: texts[key].title, text: textOf(texts[key]) }))

  return (
    <section aria-labelledby="about-preview-title" className="section-y bg-surface">
      <Container className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-16">
        <Reveal className="flex flex-col gap-8 lg:col-span-5">
          <SectionHeading id="about-preview-title" eyebrow={eyebrow} title={title} description={intro} />
          <dl className="flex flex-col gap-5">
            {points.map((point) => (
              <div key={point.title} className="flex gap-4">
                <span aria-hidden="true" className="mt-2 h-px w-6 shrink-0 bg-orange-500" />
                <div className="flex flex-col gap-1">
                  <dt className="text-h4 font-semibold text-blue-800">{point.title}</dt>
                  <dd className="text-body text-muted">{point.text}</dd>
                </div>
              </div>
            ))}
          </dl>
          <div>
            <Button to={ROUTES.about} variant="primary" size="lg" icon={ArrowRight}>
              En savoir plus sur l’académie
            </Button>
          </div>
        </Reveal>

        <Reveal className="lg:col-span-7" delay={0.15}>
          <VideoBlock youtubeId={presentationVideoId || null} title={video.title} poster={video.poster} />
        </Reveal>
      </Container>
    </section>
  )
}

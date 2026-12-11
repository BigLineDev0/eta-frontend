import { ArrowRight } from 'lucide-react'
import { Reveal, RevealGroup, RevealItem } from '@/animations/Reveal'
import { CourseCard } from '@/components/common/CourseCard'
import { CardGridSkeleton, EmptyState, ErrorState } from '@/components/common/StateViews'
import { Button } from '@/components/ui/Button'
import { Container } from '@/components/ui/Container'
import { SectionHeading } from '@/components/ui/SectionHeading'
import { ROUTES } from '@/config/routes'
import { useCourses } from '@/hooks/useCourses'

/** « Nos formations » : les formations mises en avant (featured), via le service. */
export function CoursesPreviewSection() {
  const { data: courses, isLoading, isError, error, retry } = useCourses({ featured: true })

  return (
    <section aria-labelledby="courses-preview-title" className="section-y bg-white">
      <Container>
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <Reveal>
            <SectionHeading
              id="courses-preview-title"
              eyebrow="Nos formations"
              title="Développez des compétences qui font la différence."
            />
          </Reveal>
          <Reveal delay={0.1} className="shrink-0">
            <Button to={ROUTES.courses} variant="secondary" icon={ArrowRight}>
              Voir toutes les formations
            </Button>
          </Reveal>
        </div>

        <div className="mt-12">
          {isLoading && <CardGridSkeleton count={3} />}
          {isError && <ErrorState error={error} onRetry={retry} />}
          {!isLoading && !isError && courses?.length === 0 && (
            <EmptyState
              title="Aucune formation publiée pour le moment"
              description="Revenez bientôt ou contactez-nous pour connaître les prochaines sessions."
            />
          )}
          {courses?.length > 0 && (
            <RevealGroup as="ul" className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {courses.slice(0, 3).map((course) => (
                <RevealItem as="li" key={course.id}>
                  <CourseCard course={course} />
                </RevealItem>
              ))}
            </RevealGroup>
          )}
        </div>
      </Container>
    </section>
  )
}

import { RevealGroup, RevealItem } from '@/animations/Reveal'
import { CourseCard } from '@/components/common/CourseCard'
import { Container } from '@/components/ui/Container'
import { SectionHeading } from '@/components/ui/SectionHeading'
import { useCourses } from '@/hooks/useCourses'

/** Autres formations : même catégorie d'abord, puis les autres. Masqué si vide. */
export function RelatedCourses({ currentCourse }) {
  const { data: courses } = useCourses()
  const related = (courses ?? [])
    .filter((course) => course.id !== currentCourse.id)
    .sort((a, b) => Number(b.category === currentCourse.category) - Number(a.category === currentCourse.category))
    .slice(0, 3)

  if (!related.length) return null

  return (
    <section aria-labelledby="related-title" className="section-y bg-surface">
      <Container>
        <SectionHeading id="related-title" eyebrow="Pour aller plus loin" title="Découvrez aussi" />
        <RevealGroup as="ul" className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {related.map((course) => (
            <RevealItem as="li" key={course.id}>
              <CourseCard course={course} />
            </RevealItem>
          ))}
        </RevealGroup>
      </Container>
    </section>
  )
}

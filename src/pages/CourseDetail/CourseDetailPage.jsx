import { SearchX } from 'lucide-react'
import { useParams } from 'react-router-dom'
import { EmptyState, ErrorState } from '@/components/common/StateViews'
import { Button } from '@/components/ui/Button'
import { Container } from '@/components/ui/Container'
import { ROUTES } from '@/config/routes'
import { useCourse } from '@/hooks/useCourses'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { CourseAside } from './components/CourseAside'
import { CourseDetailSkeleton } from './components/CourseDetailSkeleton'
import { CourseHeader } from './components/CourseHeader'
import { CourseProgram } from './components/CourseProgram'
import { CourseSection } from './components/CourseSection'
import { RelatedCourses } from './components/RelatedCourses'
import { CheckList } from './components/CheckList'
import { FiliereBlock, ProgramOnRequest } from './components/FiliereBlock'

export default function CourseDetailPage() {
  const { slug } = useParams()
  const { data: course, isLoading, isError, error, retry } = useCourse(slug)

  useDocumentMeta({
    title: course?.title ?? (isError ? 'Formation introuvable' : 'Formation'),
    description: course?.summary,
  })

  if (isLoading) return <CourseDetailSkeleton />

  if (isError) {
    return (
      <Container className="py-20">
        {error?.status === 404 ? (
          <EmptyState
            icon={SearchX}
            title="Formation introuvable"
            description="Cette formation n’existe pas ou n’est plus publiée. Consultez le catalogue pour découvrir les formations disponibles."
            action={<Button to={ROUTES.courses}>Voir le catalogue</Button>}
          />
        ) : (
          <ErrorState error={error} onRetry={retry} />
        )}
      </Container>
    )
  }

  // Fiche courte (brochure) : public et admission de la filière tant que la formation n'a pas les siens.
  const audience = course.audience?.length ? course.audience : (course.filiere?.audience ?? [])
  const prerequisites = course.prerequisites?.length ? course.prerequisites : (course.filiere?.admission ?? [])

  return (
    <>
      <CourseHeader course={course} />

      <section className="section-y bg-white">
        <Container className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-12">
          <div className="flex flex-col gap-14 lg:col-span-8">
            {course.description && (
              <CourseSection title="Présentation">
                <p className="text-lead text-text">{course.description}</p>
              </CourseSection>
            )}

            {course.objectives?.length > 0 && (
              <CourseSection title="Ce que vous saurez faire">
                <CheckList items={course.objectives} />
              </CourseSection>
            )}

            <CourseSection title="Programme">
              {course.program?.length > 0 ? <CourseProgram modules={course.program} /> : <ProgramOnRequest />}
            </CourseSection>

            {(audience.length > 0 || prerequisites.length > 0) && (
              <div className="grid grid-cols-1 gap-10 md:grid-cols-2">
                {audience.length > 0 && (
                  <CourseSection title="Pour qui ?" compact>
                    <CheckList items={audience} />
                  </CourseSection>
                )}
                {prerequisites.length > 0 && (
                  <CourseSection title={course.prerequisites?.length ? 'Prérequis' : 'Conditions d’admission'} compact>
                    <CheckList items={prerequisites} />
                  </CourseSection>
                )}
              </div>
            )}

            {course.filiere && <FiliereBlock filiere={course.filiere} />}
          </div>

          <div className="lg:col-span-4">
            <CourseAside course={course} />
          </div>
        </Container>
      </section>

      <RelatedCourses currentCourse={course} />
    </>
  )
}

import { ArrowRight, SearchX } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { Reveal, RevealGroup, RevealItem } from '@/animations/Reveal'
import banner from '@/assets/images/photos/banniere-formations.webp'
import { CourseCard } from '@/components/common/CourseCard'
import { PageHeader } from '@/components/common/PageHeader'
import { CardGridSkeleton, EmptyState, ErrorState } from '@/components/common/StateViews'
import { Button } from '@/components/ui/Button'
import { Container } from '@/components/ui/Container'
import { ROUTES } from '@/config/routes'
import { useCourses, useFiliere } from '@/hooks/useCourses'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { normalizeText } from '@/utils/format'
import { CheckList } from '../CourseDetail/components/CheckList'
import { CourseSection } from '../CourseDetail/components/CourseSection'

/** Clé de rapprochement d'une étape de parcours et d'un titre de formation (sans la parenthèse finale). */
const keyOf = (title) => normalizeText(title.replace(/\s*\(.*\)\s*$/, ''))

/** Étape d'un parcours : lien vers la formation du même titre si elle est publiée. */
function PathStep({ step, courses, index }) {
  const key = keyOf(step)
  const course = courses.find((item) => keyOf(item.title) === key) ?? courses.find((item) => keyOf(item.title).startsWith(key))
  return (
    <li className="flex items-start gap-3">
      <span className="grid size-7 shrink-0 place-items-center rounded-full bg-orange-500 text-caption font-bold text-white tabular">
        {index + 1}
      </span>
      {course ? (
        <Link
          to={ROUTES.courseDetail(course.slug)}
          className="pt-0.5 text-body font-semibold text-blue-800 underline-offset-4 hover:underline"
        >
          {step}
        </Link>
      ) : (
        <span className="pt-0.5 text-body text-text">{step}</span>
      )}
    </li>
  )
}

/**
 * Page d'une filière (décision du 21/12/2026) : présentation, public, admission, débouchés,
 * parcours conseillés, outils et formations publiées. Textes modifiables par l'administration.
 */
export default function FilierePage() {
  const { slug } = useParams()
  const { data: filiere, isLoading, isError, error, retry } = useFiliere(slug)
  const courses = useCourses({ category: slug })

  useDocumentMeta({
    title: filiere?.label ?? (isError ? 'Filière introuvable' : 'Filière'),
    description: filiere?.objective,
  })

  if (isError) {
    return (
      <Container className="py-32">
        {error?.status === 404 ? (
          <EmptyState
            icon={SearchX}
            title="Filière introuvable"
            description="Cette filière n’existe pas ou ne propose pas encore de formation publiée."
            action={<Button to={ROUTES.courses}>Voir le catalogue</Button>}
          />
        ) : (
          <ErrorState error={error} onRetry={retry} />
        )}
      </Container>
    )
  }

  const list = courses.data ?? []

  return (
    <>
      <PageHeader
        eyebrow="Filière"
        title={filiere?.label ?? 'Filière'}
        description={filiere?.objective}
        pageLabel={filiere?.label ?? 'Filière'}
        breadcrumb={[{ label: 'Formations', to: ROUTES.courses }]}
        image={{ src: banner, position: 'center 30%' }}
      />

      {isLoading ? (
        <Container className="section-y">
          <CardGridSkeleton count={3} />
        </Container>
      ) : (
        <>
          <section className="section-y bg-white">
            <Container className="grid grid-cols-1 gap-12 lg:grid-cols-12">
              <div className="flex flex-col gap-12 lg:col-span-7">
                {filiere.intro && (
                  <CourseSection title="Présentation">
                    <p className="text-lead text-text">{filiere.intro}</p>
                  </CourseSection>
                )}
                <div className="grid grid-cols-1 gap-10 md:grid-cols-2">
                  {filiere.audience.length > 0 && (
                    <CourseSection title="Pour qui ?" compact>
                      <CheckList items={filiere.audience} />
                    </CourseSection>
                  )}
                  {filiere.admission.length > 0 && (
                    <CourseSection title="Conditions d’admission" compact>
                      <CheckList items={filiere.admission} />
                    </CourseSection>
                  )}
                </div>
                {filiere.outcomes.length > 0 && (
                  <CourseSection title="Débouchés visés" compact>
                    <ul className="flex flex-wrap gap-2">
                      {filiere.outcomes.map((item) => (
                        <li key={item} className="rounded-md border border-line bg-surface px-3 py-1.5 text-small text-text">
                          {item}
                        </li>
                      ))}
                    </ul>
                  </CourseSection>
                )}
                {filiere.tools.length > 0 && (
                  <CourseSection title="Outils et technologies" compact>
                    <p className="text-body text-muted">{filiere.tools.join(' · ')}</p>
                  </CourseSection>
                )}
                {filiere.note && (
                  <p className="rounded-lg border-l-4 border-orange-500 bg-orange-100/50 p-4 text-small text-text">{filiere.note}</p>
                )}
              </div>

              {filiere.paths.length > 0 && (
                <aside aria-labelledby="paths-title" className="lg:col-span-5">
                  <div className="flex flex-col gap-6 rounded-xl bg-blue-800 p-6 text-white md:p-8 lg:sticky lg:top-28">
                    <div className="flex flex-col gap-2">
                      <span aria-hidden="true" className="h-0.5 w-10 bg-orange-500" />
                      <h2 id="paths-title" className="text-h3 font-bold text-white">
                        Parcours conseillés
                      </h2>
                      <p className="text-small text-white/75">Les étapes renvoient vers les formations correspondantes.</p>
                    </div>
                    {filiere.paths.map((path) => (
                      <div key={path.title} className="rounded-lg bg-white p-5">
                        <h3 className="text-h4 font-semibold text-blue-800">{path.title}</h3>
                        <ol className="mt-4 flex flex-col gap-3">
                          {path.steps.map((step, index) => (
                            <PathStep key={step} step={step} index={index} courses={list} />
                          ))}
                        </ol>
                      </div>
                    ))}
                  </div>
                </aside>
              )}
            </Container>
          </section>

          <section aria-labelledby="filiere-courses-title" className="section-y bg-surface">
            <Container>
              <Reveal className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
                <div className="flex flex-col gap-3">
                  <span aria-hidden="true" className="h-0.5 w-10 bg-orange-500" />
                  <h2 id="filiere-courses-title" className="font-display text-h2 font-bold text-blue-800">
                    Les formations de la filière
                  </h2>
                </div>
                <Button to={ROUTES.courses} variant="secondary" icon={ArrowRight}>
                  Tout le catalogue
                </Button>
              </Reveal>
              <div className="mt-10">
                {courses.isLoading && <CardGridSkeleton count={3} />}
                {courses.isError && <ErrorState error={courses.error} onRetry={courses.retry} />}
                {list.length > 0 && (
                  <RevealGroup as="ul" className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {list.map((course) => (
                      <RevealItem as="li" key={course.id}>
                        <CourseCard course={course} />
                      </RevealItem>
                    ))}
                  </RevealGroup>
                )}
              </div>
            </Container>
          </section>
        </>
      )}
    </>
  )
}

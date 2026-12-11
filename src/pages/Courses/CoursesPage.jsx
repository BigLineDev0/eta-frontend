import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { RevealGroup, RevealItem } from '@/animations/Reveal'
import { CourseCard } from '@/components/common/CourseCard'
import banner from '@/assets/images/photos/banniere-formations.webp'
import { PageHeader } from '@/components/common/PageHeader'
import { CardGridSkeleton, EmptyState, ErrorState } from '@/components/common/StateViews'
import { Button } from '@/components/ui/Button'
import { Container } from '@/components/ui/Container'
import { COURSE_CATEGORIES, DELIVERY_MODES } from '@/data/courses'
import { useCourses } from '@/hooks/useCourses'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { CourseFilters } from './CourseFilters'

/**
 * Catalogue des formations (cahier des charges WEB-002, WEB-003).
 * Les filtres sont reflétés dans l'URL (?q=…&categorie=…&modalite=…) : partageables
 * et conservés au retour arrière.
 */
export default function CoursesPage() {
  useDocumentMeta({
    title: 'Formations',
    description:
      'Catalogue des formations ELITE TECH ACADEMY : développement web, informatique et outils numériques, infographie et design, renforcement et initiation.',
  })

  const [searchParams, setSearchParams] = useSearchParams()
  const category = searchParams.get('categorie') ?? ''
  const mode = searchParams.get('modalite') ?? ''
  const [searchInput, setSearchInput] = useState(searchParams.get('q') ?? '')
  const search = useDebouncedValue(searchInput)

  const updateParam = (key, value) => {
    setSearchParams(
      (params) => {
        const next = new URLSearchParams(params)
        if (value) next.set(key, value)
        else next.delete(key)
        return next
      },
      { replace: true, preventScrollReset: true },
    )
  }

  useEffect(() => {
    updateParam('q', search.trim())
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search])

  const { data: courses, isLoading, isError, error, retry } = useCourses({ search: search.trim(), category, mode })
  const hasFilters = Boolean(search.trim() || category || mode)

  const resetFilters = () => {
    setSearchInput('')
    setSearchParams({}, { replace: true, preventScrollReset: true })
  }

  return (
    <>
      <PageHeader
        eyebrow="Catalogue"
        pageLabel="Formations"
        title="Nos formations"
        description="Des parcours pratiques en informatique et technologies numériques, en présentiel, en ligne ou en format hybride. Trouvez celui qui correspond à votre projet."
        image={{ src: banner, position: 'center 30%' }}
      />

      <section aria-labelledby="catalogue-title" className="section-y bg-white">
        <Container>
          <h2 id="catalogue-title" className="sr-only">
            Liste des formations
          </h2>
          <CourseFilters
            search={searchInput}
            onSearchChange={setSearchInput}
            category={category}
            onCategoryChange={(value) => updateParam('categorie', value)}
            mode={mode}
            onModeChange={(value) => updateParam('modalite', value)}
            categories={COURSE_CATEGORIES}
            modes={DELIVERY_MODES}
          />

          <div className="mt-8 flex items-center justify-between gap-4 border-b border-line pb-4">
            <p className="text-small text-muted" aria-live="polite">
              {isLoading ? 'Recherche en cours…' : `${courses?.length ?? 0} formation${courses?.length > 1 ? 's' : ''}`}
            </p>
            {hasFilters && (
              <Button variant="ghost" size="sm" onClick={resetFilters}>
                Réinitialiser les filtres
              </Button>
            )}
          </div>

          <div className="mt-10">
            {isLoading && <CardGridSkeleton count={3} />}
            {isError && <ErrorState error={error} onRetry={retry} />}
            {!isLoading && !isError && courses?.length === 0 && (
              <EmptyState
                title="Aucune formation ne correspond à votre recherche"
                description="Essayez d’autres mots-clés ou retirez un filtre. Vous pouvez aussi nous contacter : nous vous orienterons."
                action={
                  <Button variant="secondary" size="sm" onClick={resetFilters}>
                    Voir toutes les formations
                  </Button>
                }
              />
            )}
            {!isLoading && courses?.length > 0 && (
              <RevealGroup as="ul" key={`${search}-${category}-${mode}`} className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {courses.map((course) => (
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
  )
}

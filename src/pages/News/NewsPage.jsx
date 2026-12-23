import { Newspaper } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { RevealGroup, RevealItem } from '@/animations/Reveal'
import { Pagination } from '@/components/app/Pagination'
import { PageHeader } from '@/components/common/PageHeader'
import { CardGridSkeleton, EmptyState, ErrorState } from '@/components/common/StateViews'
import { Container } from '@/components/ui/Container'
import { useAsync } from '@/hooks/useAsync'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { listNews } from '@/services/siteContentService'
import { cn } from '@/utils/cn'
import { NewsCard } from './NewsCard'

const PAGE_SIZE = 25
const FILTERS = [
  { id: '', label: 'Tout' },
  { id: 'event', label: 'Événements' },
  { id: 'news', label: 'Actualités' },
]

/** Actualités et événements publiés par l'académie (WEB-005), du plus récent au plus ancien. */
export default function NewsPage() {
  useDocumentMeta({ page: 'news' })
  const [params, setParams] = useSearchParams()
  const kind = FILTERS.some((filter) => filter.id === params.get('type')) ? params.get('type') : ''
  const page = Math.max(1, Number(params.get('page')) || 1)
  const { data, isLoading, isError, error, retry } = useAsync(() => listNews({ kind, page }), `news?${kind}&${page}`)

  const go = (next) =>
    setParams(
      (current) => {
        const query = new URLSearchParams(current)
        Object.entries(next).forEach(([key, value]) => (value ? query.set(key, value) : query.delete(key)))
        return query
      },
      { preventScrollReset: false },
    )

  return (
    <>
      <PageHeader
        eyebrow="Actualités"
        pageLabel="Actualités"
        title="Actualités et événements"
        description="La vie de l’académie : rentrées, ateliers, journées portes ouvertes et projets des apprenants."
      />
      <section aria-labelledby="news-title" className="section-y bg-white">
        <Container className="flex flex-col gap-10">
          <h2 id="news-title" className="sr-only">
            Liste des publications
          </h2>
          <div role="group" aria-label="Type de publication" className="flex flex-wrap gap-2">
            {FILTERS.map((filter) => (
              <button
                key={filter.id || 'all'}
                type="button"
                aria-pressed={kind === filter.id}
                onClick={() => go({ type: filter.id, page: '' })}
                className={cn(
                  'h-10 rounded-md border px-4 text-small font-semibold transition-colors duration-200',
                  kind === filter.id
                    ? 'border-blue-800 bg-blue-800 text-white'
                    : 'border-line bg-white text-text hover:border-blue-200 hover:text-blue-800',
                )}
              >
                {filter.label}
              </button>
            ))}
          </div>

          {isLoading ? (
            <CardGridSkeleton count={3} />
          ) : isError ? (
            <ErrorState error={error} onRetry={retry} />
          ) : data.results.length === 0 ? (
            <EmptyState
              icon={Newspaper}
              title="Aucune publication pour le moment"
              description="Les prochaines nouvelles de l’académie paraîtront ici."
            />
          ) : (
            <>
              <RevealGroup as="ul" stagger={0.08} className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {data.results.map((item) => (
                  <RevealItem as="li" key={item.id}>
                    <NewsCard item={item} />
                  </RevealItem>
                ))}
              </RevealGroup>
              <Pagination
                page={page}
                pageCount={Math.ceil(data.count / PAGE_SIZE)}
                count={data.count}
                pageSize={PAGE_SIZE}
                onPage={(next) => go({ page: next > 1 ? String(next) : '' })}
                noun="publications"
              />
            </>
          )}
        </Container>
      </section>
    </>
  )
}

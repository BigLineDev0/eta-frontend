import { ArrowLeft, CalendarDays, MapPin, SearchX } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { PageHeader } from '@/components/common/PageHeader'
import { EmptyState, ErrorState } from '@/components/common/StateViews'
import { PageLoader } from '@/components/common/Loaders'
import { Button } from '@/components/ui/Button'
import { Container } from '@/components/ui/Container'
import { Media } from '@/components/ui/Media'
import { ROUTES } from '@/config/routes'
import { useAsync } from '@/hooks/useAsync'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { getNewsItem } from '@/services/siteContentService'
import { NEWS_KINDS, formatEventWhen, formatNewsDay, paragraphsOf } from './newsFormat'

export default function NewsDetailPage() {
  const { slug } = useParams()
  const { data: item, isLoading, isError, error, retry } = useAsync(() => getNewsItem(slug), `news-item-${slug}`)
  useDocumentMeta({ title: item?.title ?? (isError ? 'Publication introuvable' : 'Actualités'), description: item?.summary })

  if (isLoading) return <PageLoader />
  if (isError) {
    return (
      <Container className="py-20">
        {error?.status === 404 ? (
          <EmptyState
            icon={SearchX}
            title="Publication introuvable"
            description="Cette publication n’existe pas ou a été retirée."
            action={<Button to={ROUTES.news}>Toutes les actualités</Button>}
          />
        ) : (
          <ErrorState error={error} onRetry={retry} />
        )}
      </Container>
    )
  }

  const event = item.kind === 'event'
  return (
    <>
      <PageHeader
        eyebrow={NEWS_KINDS[item.kind]}
        pageLabel={item.title}
        breadcrumb={[{ label: 'Actualités', to: ROUTES.news }]}
        title={item.title}
        description={item.summary}
      />
      <section className="section-y bg-white">
        <Container className="flex max-w-[820px] flex-col gap-8">
          {event ? (
            <ul className="flex flex-col gap-3 rounded-lg border border-line bg-surface p-5 text-body text-text">
              <li className="flex items-start gap-3">
                <CalendarDays className="mt-0.5 size-5 shrink-0 text-orange-700" aria-hidden="true" />
                <span className="first-letter:uppercase">{formatEventWhen(item.eventStart, item.eventEnd)}</span>
              </li>
              {item.location && (
                <li className="flex items-start gap-3">
                  <MapPin className="mt-0.5 size-5 shrink-0 text-orange-700" aria-hidden="true" />
                  {item.location}
                </li>
              )}
            </ul>
          ) : (
            <p className="text-small text-muted">Publié le {formatNewsDay(item.publishedAt)}</p>
          )}
          {item.image && <Media image={{ src: item.image, alt: item.imageAlt }} ratio="16/9" priority className="rounded-lg" />}
          <div className="flex flex-col gap-5">
            {paragraphsOf(item.body).map((paragraph) => (
              <p key={paragraph} className="text-lead whitespace-pre-line text-text">
                {paragraph}
              </p>
            ))}
          </div>
          <Link
            to={ROUTES.news}
            className="inline-flex items-center gap-2 self-start rounded-sm text-small font-semibold text-blue-800 hover:text-blue-600"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Toutes les actualités
          </Link>
        </Container>
      </section>
    </>
  )
}

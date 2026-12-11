import { Search, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Reveal } from '@/animations/Reveal'
import { useSmoothScroll } from '@/animations/smoothScrollContext'
import { FaqAccordion } from '@/components/common/FaqAccordion'
import { HelpCard } from '@/components/common/HelpCard'
import { PageHeader } from '@/components/common/PageHeader'
import { Container } from '@/components/ui/Container'
import { controlClasses } from '@/components/ui/form/controlClasses'
import { FAQ, FAQ_CATEGORIES } from '@/data/faq'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { cn } from '@/utils/cn'
import { normalizeText } from '@/utils/format'

/** Données structurées FAQPage (résultats enrichis des moteurs de recherche). */
const STRUCTURED_DATA = JSON.stringify({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: FAQ.map((item) => ({
    '@type': 'Question',
    name: item.question,
    acceptedAnswer: { '@type': 'Answer', text: item.answer },
  })),
})

const SECTION_OFFSET = 112
const sectionId = (categoryId) => `faq-${categoryId}-rubrique`

/**
 * Rubrique en cours de lecture, pour surligner le sommaire : la dernière dont le titre
 * a franchi le premier tiers de l'écran (la première par défaut, en haut de page).
 */
function useActiveCategory(categoryIds) {
  const [active, setActive] = useState(categoryIds[0])

  useEffect(() => {
    const elements = categoryIds.map((id) => document.getElementById(sectionId(id))).filter(Boolean)
    if (!elements.length) return undefined
    let frame = 0
    const update = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const threshold = window.innerHeight * 0.35
        const passed = elements.filter((element) => element.getBoundingClientRect().top <= threshold)
        setActive((passed.at(-1) ?? elements[0]).dataset.category)
      })
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', update)
    }
  }, [categoryIds])

  return [active, setActive]
}

export default function FaqPage() {
  useDocumentMeta({
    title: 'Questions fréquentes',
    description:
      'Formations, admission, tarifs, suivi pédagogique, attestations : les réponses aux questions les plus posées sur ELITE TECH ACADEMY.',
  })

  const lenis = useSmoothScroll()
  const [query, setQuery] = useState('')
  const searching = normalizeText(query).length > 1

  const groups = useMemo(() => {
    const needle = normalizeText(query)
    return FAQ_CATEGORIES.map((category) => ({
      ...category,
      items: FAQ.filter(
        (item) => item.category === category.id && (!searching || normalizeText(`${item.question} ${item.answer}`).includes(needle)),
      ),
    })).filter((group) => group.items.length > 0)
  }, [query, searching])

  const categoryIds = useMemo(() => groups.map((group) => group.id), [groups])
  const [active, setActive] = useActiveCategory(categoryIds)
  const resultCount = groups.reduce((total, group) => total + group.items.length, 0)

  const goTo = (categoryId) => {
    const target = document.getElementById(sectionId(categoryId))
    if (!target) return
    setActive(categoryId)
    if (lenis) lenis.scrollTo(target, { offset: -SECTION_OFFSET })
    else window.scrollTo({ top: target.getBoundingClientRect().top + window.scrollY - SECTION_OFFSET })
  }

  return (
    <>
      <script type="application/ld+json">{STRUCTURED_DATA}</script>
      <PageHeader
        eyebrow="Questions fréquentes"
        pageLabel="FAQ"
        title="Toutes vos questions, des réponses claires."
        description="Choisir sa formation, s’inscrire, payer, être suivi, obtenir son attestation : retrouvez ici ce que les futurs apprenants et leurs familles nous demandent le plus souvent."
      >
        <div className="relative mt-2 max-w-[520px]">
          <label htmlFor="faq-search" className="sr-only">
            Rechercher une question
          </label>
          <Search className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input
            id="faq-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Rechercher une question"
            autoComplete="off"
            className={cn(controlClasses(false), 'h-14 rounded-lg pr-12 pl-12 shadow-sm [&::-webkit-search-cancel-button]:hidden')}
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Effacer la recherche"
              className="absolute top-1/2 right-2 grid size-10 -translate-y-1/2 place-items-center rounded-md text-muted hover:bg-sunken hover:text-blue-800"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </PageHeader>

      <section aria-label="Questions par rubrique" className="section-y bg-white">
        <Container className="grid gap-10 lg:grid-cols-12 lg:gap-16">
          <aside className="lg:col-span-4">
            <div className="flex flex-col gap-8 lg:sticky lg:top-32">
              <nav aria-label="Rubriques de la FAQ">
                <p className="mb-4 text-overline font-semibold tracking-[0.12em] text-muted uppercase">Rubriques</p>
                <ul className="flex flex-wrap gap-2 lg:flex-col lg:gap-1">
                  {groups.map((group) => {
                    const current = active === group.id
                    return (
                      <li key={group.id}>
                        <button
                          type="button"
                          onClick={() => goTo(group.id)}
                          aria-current={current ? 'true' : undefined}
                          className={cn(
                            'flex w-full items-center justify-between gap-4 rounded-md border px-4 py-2.5 text-left text-small transition-colors duration-300 lg:border-transparent',
                            current
                              ? 'border-blue-800 bg-blue-800 font-semibold text-white lg:bg-blue-100 lg:text-blue-800'
                              : 'border-line font-medium text-text hover:bg-surface hover:text-blue-800',
                          )}
                        >
                          <span className="flex items-center gap-3">
                            <span
                              aria-hidden="true"
                              className={cn(
                                'hidden h-4 w-0.5 rounded-full transition-colors lg:block',
                                current ? 'bg-orange-500' : 'bg-transparent',
                              )}
                            />
                            {group.label}
                          </span>
                          <span className={cn('tabular text-caption', current ? 'opacity-80' : 'text-subtle')}>{group.items.length}</span>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </nav>
              <HelpCard className="hidden lg:flex" />
            </div>
          </aside>

          <div className="flex flex-col gap-14 lg:col-span-8">
            <p role="status" className={cn('text-small text-muted', !searching && 'sr-only')}>
              {resultCount === 0
                ? 'Aucune question ne correspond à votre recherche.'
                : `${resultCount} question${resultCount > 1 ? 's' : ''} correspond${resultCount > 1 ? 'ent' : ''} à votre recherche.`}
            </p>

            {groups.map((group) => (
              <Reveal
                as="section"
                key={group.id}
                id={sectionId(group.id)}
                data-category={group.id}
                aria-labelledby={`${sectionId(group.id)}-titre`}
                className="flex scroll-mt-28 flex-col gap-5"
              >
                <h2 id={`${sectionId(group.id)}-titre`} className="font-display text-h3 font-bold text-blue-800">
                  {group.label}
                </h2>
                {/* La clé force la réinitialisation de l'accordéon quand la recherche change. */}
                <FaqAccordion key={query} items={group.items} />
              </Reveal>
            ))}

            {resultCount === 0 && (
              <div className="rounded-xl border border-dashed border-line-strong p-8 text-center">
                <p className="text-h4 font-semibold text-blue-800">Votre question n’est pas encore ici.</p>
                <p className="mt-2 text-small text-muted">Posez-la directement à l’équipe, par téléphone ou par e-mail.</p>
              </div>
            )}

            <HelpCard className="lg:hidden" />
          </div>
        </Container>
      </section>
    </>
  )
}

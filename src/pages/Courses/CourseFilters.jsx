import { ChevronDown, Search, X } from 'lucide-react'
import { controlClasses } from '@/components/ui/form/controlClasses'
import { cn } from '@/utils/cn'

function FilterChip({ active, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'h-10 rounded-md border px-4 text-small font-semibold whitespace-nowrap transition-colors',
        active
          ? 'border-blue-800 bg-blue-800 text-white'
          : 'border-line-strong bg-white text-text hover:border-blue-800 hover:text-blue-800',
      )}
    >
      {children}
    </button>
  )
}

/** Barre de filtres du catalogue : recherche, catégories (puces), modalité (liste). */
export function CourseFilters({ search, onSearchChange, category, onCategoryChange, mode, onModeChange, categories, modes }) {
  return (
    <div className="flex flex-col gap-5 rounded-xl border border-line bg-surface p-4 md:p-6">
      <div className="grid gap-4 md:grid-cols-[1fr_220px]">
        <div className="relative">
          <label htmlFor="course-search" className="sr-only">
            Rechercher une formation
          </label>
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input
            id="course-search"
            type="search"
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Rechercher : web, design, bureautique…"
            className={cn(controlClasses(false), 'h-12 pr-10 pl-10 md:h-11 [&::-webkit-search-cancel-button]:hidden')}
          />
          {search && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Effacer la recherche"
              className="absolute top-1/2 right-2 grid size-8 -translate-y-1/2 place-items-center rounded-md text-muted hover:bg-sunken hover:text-text"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="relative">
          <label htmlFor="course-mode" className="sr-only">
            Modalité
          </label>
          <select
            id="course-mode"
            value={mode}
            onChange={(event) => onModeChange(event.target.value)}
            className={cn(controlClasses(false), 'h-12 appearance-none pr-10 md:h-11')}
          >
            <option value="">Toutes les modalités</option>
            {modes.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
        </div>
      </div>

      <div
        role="group"
        aria-label="Filtrer par catégorie"
        className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0"
      >
        <FilterChip active={!category} onClick={() => onCategoryChange('')}>
          Toutes
        </FilterChip>
        {categories.map((item) => (
          <FilterChip key={item.id} active={category === item.id} onClick={() => onCategoryChange(item.id)}>
            {item.label}
          </FilterChip>
        ))}
      </div>
    </div>
  )
}

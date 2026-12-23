import { useState } from 'react'
import { cn } from '@/utils/cn'
import { Pagination } from './Pagination'

/**
 * Liste de données responsive : tableau dès 768 px, fiches empilées en dessous
 * (aucun défilement horizontal sur mobile).
 * columns : [{ key, header, render(row), className, hideOnMobile, mobileLabel }]
 * La première colonne sert de titre de fiche sur mobile.
 * `inset` : marges latérales alignées sur l'en-tête d'un Panel `flush` (lignes de survol bord à bord).
 * Au-delà de `pageSize` lignes, la liste est découpée en pages (`noun` : nom des lignes, au pluriel).
 */
export function DataList({
  columns,
  rows: allRows,
  rowKey = (row) => row.id,
  caption,
  empty,
  inset = false,
  pageSize = 25,
  noun = 'lignes',
  className,
}) {
  const [requestedPage, setPage] = useState(1)
  if (!allRows.length) return empty ?? null
  const [primary, ...rest] = columns
  const pageCount = Math.max(1, Math.ceil(allRows.length / pageSize))
  const page = Math.min(requestedPage, pageCount)
  const rows = pageCount > 1 ? allRows.slice((page - 1) * pageSize, page * pageSize) : allRows

  return (
    <div className={cn(inset && 'pt-5 md:pt-6', className)}>
      <table className="hidden w-full text-left text-small md:table">
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead>
          <tr className="border-b border-line">
            {columns.map((column) => (
              <th
                key={column.key}
                scope="col"
                className={cn(
                  'px-3 pb-3 text-caption font-semibold text-muted',
                  inset ? 'first:pl-5 last:pr-5 md:first:pl-6 md:last:pr-6' : 'first:pl-0 last:pr-0',
                  column.className,
                )}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={rowKey(row)} className="border-b border-line transition-colors last:border-b-0 hover:bg-surface/70">
              {columns.map((column, index) => {
                const Cell = index === 0 ? 'th' : 'td'
                return (
                  <Cell
                    key={column.key}
                    scope={index === 0 ? 'row' : undefined}
                    className={cn(
                      'px-3 py-3.5 align-middle font-normal',
                      inset ? 'first:pl-5 last:pr-5 md:first:pl-6 md:last:pr-6' : 'first:pl-0 last:pr-0',
                      column.className,
                    )}
                  >
                    {column.render(row)}
                  </Cell>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>

      <ul className={cn('flex flex-col divide-y divide-line md:hidden', inset && 'px-5 pb-5')}>
        {rows.map((row) => (
          <li key={rowKey(row)} className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0">
            <div>{primary.render(row)}</div>
            <dl className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-2 text-small">
              {rest
                .filter((column) => !column.hideOnMobile)
                .map((column) => (
                  <div key={column.key} className="contents">
                    <dt className="text-caption text-subtle">{column.mobileLabel ?? column.header}</dt>
                    <dd className="min-w-0 justify-self-start">{column.render(row)}</dd>
                  </div>
                ))}
            </dl>
          </li>
        ))}
      </ul>

      <Pagination
        page={page}
        pageCount={pageCount}
        count={allRows.length}
        pageSize={pageSize}
        noun={noun}
        onPage={setPage}
        className={cn('mt-2', inset && 'mx-5 mb-5 md:mx-6')}
      />
    </div>
  )
}

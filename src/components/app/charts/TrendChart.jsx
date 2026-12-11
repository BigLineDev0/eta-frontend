import { Table2, ChartLine } from 'lucide-react'
import { useId, useState } from 'react'
import { useWidth } from './useWidth'

const HEIGHT = 240
const MARGIN = { top: 16, right: 16, bottom: 30, left: 56 }
const LABEL_SPACE = 76

const niceMax = (value) => {
  if (value <= 0) return 1
  const power = 10 ** Math.floor(Math.log10(value))
  const step = [1, 2, 2.5, 5, 10].find((candidate) => candidate * power >= value / 4) * power
  return Math.ceil(value / step) * step
}

/**
 * Courbe d'évolution, forme « mise en avant » : une série principale en bleu (trait 2 px + voile 10 %),
 * une série de référence en gris pointillé. Une seule échelle, légende, réticule + infobulle, vue tableau.
 * series : [{ key, label, color, dashed, area }] ; points : [{ id, label, longLabel, values: { [key]: number } }]
 */
export function TrendChart({ series, points, formatValue, formatAxis = formatValue, caption }) {
  const [ref, width] = useWidth()
  const [active, setActive] = useState(null)
  const [asTable, setAsTable] = useState(false)
  const gradientId = useId()

  // Étiquettes directes en bout de courbe : place réservée à droite sur les écrans assez larges.
  const roomForLabels = width > 520
  const M = { ...MARGIN, right: roomForLabels ? LABEL_SPACE : MARGIN.right }
  const innerW = Math.max(width - M.left - M.right, 10)
  const innerH = HEIGHT - M.top - M.bottom
  const max = niceMax(Math.max(...points.flatMap((point) => series.map((item) => point.values[item.key]))))
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => ratio * max)
  const x = (index) => M.left + (points.length > 1 ? (index / (points.length - 1)) * innerW : innerW / 2)
  const y = (value) => M.top + innerH - (value / max) * innerH
  const path = (key) => points.map((point, index) => `${index ? 'L' : 'M'}${x(index)},${y(point.values[key])}`).join(' ')

  const pick = (event) => {
    const box = event.currentTarget.getBoundingClientRect()
    const ratio = (event.clientX - box.left - M.left) / innerW
    setActive(Math.min(points.length - 1, Math.max(0, Math.round(ratio * (points.length - 1)))))
  }
  const onKey = (event) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
    event.preventDefault()
    const last = points.length - 1
    setActive((current) => {
      if (event.key === 'Home') return 0
      if (event.key === 'End') return last
      const base = current ?? (event.key === 'ArrowLeft' ? last + 1 : -1)
      return Math.min(last, Math.max(0, base + (event.key === 'ArrowLeft' ? -1 : 1)))
    })
  }

  // Étiquettes de fin écartées verticalement si elles se touchent.
  const ends = series.map((item) => ({ ...item, y: y(points.at(-1).values[item.key]) })).sort((first, second) => first.y - second.y)
  if (ends.length === 2 && ends[1].y - ends[0].y < 16) {
    const middle = (ends[0].y + ends[1].y) / 2
    ends[0].y = middle - 8
    ends[1].y = middle + 8
  }
  const tooltipLeft = active === null ? 0 : Math.min(Math.max(x(active) - 90, 0), width - 180)

  return (
    <figure className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <ul className="flex flex-wrap gap-x-5 gap-y-2 text-small text-muted" aria-label="Légende">
          {series.map((item) => (
            <li key={item.key} className="flex items-center gap-2">
              <svg width="20" height="8" aria-hidden="true">
                <line x1="0" x2="20" y1="4" y2="4" stroke={item.color} strokeWidth="2" strokeDasharray={item.dashed ? '4 3' : undefined} />
              </svg>
              {item.label}
            </li>
          ))}
        </ul>
        <button
          type="button"
          onClick={() => setAsTable((value) => !value)}
          className="inline-flex items-center gap-1.5 rounded-sm text-small font-semibold text-blue-600 hover:text-blue-800"
          aria-pressed={asTable}
        >
          {asTable ? <ChartLine className="size-4" aria-hidden="true" /> : <Table2 className="size-4" aria-hidden="true" />}
          {asTable ? 'Voir le graphique' : 'Voir le tableau'}
        </button>
      </div>

      {asTable ? (
        <div className="overflow-x-auto">
          <table className="w-full text-small">
            <caption className="sr-only">{caption}</caption>
            <thead>
              <tr className="border-b border-line text-left text-caption text-muted">
                <th scope="col" className="py-2 pr-4 font-semibold">
                  Mois
                </th>
                {series.map((item) => (
                  <th key={item.key} scope="col" className="py-2 pr-4 text-right font-semibold">
                    {item.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {points.map((point) => (
                <tr key={point.id} className="border-b border-line last:border-0">
                  <th scope="row" className="py-2 pr-4 text-left font-semibold text-text">
                    {point.longLabel}
                  </th>
                  {series.map((item) => (
                    <td key={item.key} className="py-2 pr-4 text-right text-text tabular">
                      {formatValue(point.values[item.key])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div ref={ref} className="relative w-full min-w-0">
          <svg
            width={width}
            height={HEIGHT}
            role="img"
            aria-label={`${caption}. Utilisez les flèches gauche et droite pour parcourir les mois.`}
            tabIndex={0}
            onPointerMove={pick}
            onPointerLeave={() => setActive(null)}
            onKeyDown={onKey}
            onBlur={() => setActive(null)}
            className="block touch-pan-y rounded-sm"
          >
            <defs>
              <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0" stopColor={series.find((item) => item.area)?.color} stopOpacity="0.12" />
                <stop offset="1" stopColor={series.find((item) => item.area)?.color} stopOpacity="0.02" />
              </linearGradient>
            </defs>
            {ticks.map((tick) => (
              <g key={tick}>
                <line x1={M.left} x2={M.left + innerW} y1={y(tick)} y2={y(tick)} stroke="var(--color-line)" strokeWidth="1" />
                <text x={M.left - 10} y={y(tick)} dy="0.32em" textAnchor="end" className="fill-muted text-[11px] tabular">
                  {formatAxis(tick)}
                </text>
              </g>
            ))}
            {points.map((point, index) => (
              <text
                key={point.id}
                x={x(index)}
                y={HEIGHT - 8}
                textAnchor={index === 0 ? 'start' : index === points.length - 1 ? 'end' : 'middle'}
                className="fill-muted text-[11px]"
              >
                {point.label}
              </text>
            ))}
            {series
              .filter((item) => item.area)
              .map((item) => (
                <path
                  key={`area-${item.key}`}
                  d={`${path(item.key)} L${x(points.length - 1)},${y(0)} L${x(0)},${y(0)} Z`}
                  fill={`url(#${gradientId})`}
                />
              ))}
            {series.map((item) => (
              <path
                key={item.key}
                d={path(item.key)}
                fill="none"
                stroke={item.color}
                strokeWidth="2"
                strokeLinejoin="round"
                strokeLinecap="round"
                strokeDasharray={item.dashed ? '5 4' : undefined}
              />
            ))}
            {roomForLabels &&
              ends.map((item) => (
                <text
                  key={`label-${item.key}`}
                  x={M.left + innerW + 8}
                  y={item.y}
                  dy="0.32em"
                  className="fill-text text-[12px] font-semibold"
                >
                  {item.label}
                </text>
              ))}
            {active !== null && (
              <g>
                <line x1={x(active)} x2={x(active)} y1={M.top} y2={M.top + innerH} stroke="var(--color-line-strong)" strokeWidth="1" />
                {series.map((item) => (
                  <circle
                    key={item.key}
                    cx={x(active)}
                    cy={y(points[active].values[item.key])}
                    r="4.5"
                    fill={item.color}
                    stroke="#fff"
                    strokeWidth="2"
                  />
                ))}
              </g>
            )}
          </svg>
          {active !== null && (
            <div
              role="status"
              className="pointer-events-none absolute top-2 w-[180px] rounded-lg border border-line bg-white/95 p-3 text-caption shadow-[0_8px_24px_-12px_rgba(0,38,112,0.35)] backdrop-blur-sm"
              style={{ left: tooltipLeft }}
            >
              <p className="mb-1.5 font-semibold text-text">{points[active].longLabel}</p>
              <ul className="flex flex-col gap-1">
                {series.map((item) => (
                  <li key={item.key} className="flex items-center justify-between gap-3">
                    <span className="flex items-center gap-1.5 text-muted">
                      <span className="size-2 rounded-full" style={{ background: item.color }} aria-hidden="true" />
                      {item.label}
                    </span>
                    <span className="font-semibold text-text tabular">{formatValue(points[active].values[item.key])}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </figure>
  )
}

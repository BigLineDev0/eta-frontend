import { formatGrade, formatPercent } from '@/components/app/format'
import { Meter } from '@/components/app/Meter'
import { formatDateShort, formatMonth, formatMonthShort } from '@/demo/time'
import { formatFcfa } from '@/utils/format'
import { BarList } from './BarList'
import { TrendChart } from './TrendChart'

/*
 * Graphiques communs aux tableaux de bord. Toutes les valeurs viennent du serveur (aucun calcul
 * d'indicateur ici) ; une valeur non calculable s'affiche « — » ou « Aucun appel saisi », jamais 0.
 * Une seule teinte de marque (bleu 600) ; la référence est grise et pointillée.
 */

const formatAxis = (value) => (value >= 1000 ? `${Math.round(value / 1000)} k` : String(value))

/** Encaissé (bleu, voile) et attendu (gris pointillé) par mois. `monthly` : [{ key, date, collected, expected }]. */
export function CollectionsChart({ monthly, until }) {
  const points = monthly.map((month, index) => ({
    id: month.key,
    label: formatMonthShort(month.date),
    longLabel: `${formatMonth(month.date)}${until && index === monthly.length - 1 ? ` (au ${formatDateShort(until)})` : ''}`,
    values: { collected: month.collected, expected: month.expected },
  }))
  return (
    <TrendChart
      caption="Encaissements et montants attendus sur les six derniers mois"
      points={points}
      formatValue={formatFcfa}
      formatAxis={formatAxis}
      series={[
        { key: 'collected', label: 'Encaissé', color: 'var(--color-blue-600)', area: true },
        { key: 'expected', label: 'Attendu', color: 'var(--color-subtle)', dashed: true },
      ]}
    />
  )
}

/** Taux (0 → 1) par ligne avec jauge. `items` : [{ id, label, rate }] ; taux nul = « Aucun appel saisi ». */
export function RateList({ items, label, emptyRate = 'Aucun appel saisi' }) {
  return (
    <ul className="flex flex-col gap-5" aria-label={label}>
      {items.map((item) => (
        <li key={item.id} className="flex flex-col gap-2">
          <p className="flex items-baseline justify-between gap-3 text-small">
            <span className="min-w-0 truncate font-semibold text-text">{item.label}</span>
            <span className="shrink-0 font-semibold text-text tabular">
              {item.rate === null ? <span className="font-normal text-muted">{emptyRate}</span> : formatPercent(item.rate)}
            </span>
          </p>
          <Meter value={item.rate} label={`${label} · ${item.label}`} size="sm" />
        </li>
      ))}
    </ul>
  )
}

/** Répartition des présences saisies (présent, retard, justifiée, non justifiée), une seule teinte. */
export function AttendanceBreakdown({ counts }) {
  const total = counts.present + counts.late + counts.excused + counts.absent
  const share = (value) => (total ? formatPercent(value / total) : undefined)
  return (
    <BarList
      label="Répartition des présences"
      max={total || 1}
      items={[
        { id: 'present', label: 'Présent', value: counts.present, detail: share(counts.present) },
        { id: 'late', label: 'Retard', value: counts.late, detail: share(counts.late) },
        { id: 'excused', label: 'Absence justifiée', value: counts.excused, detail: share(counts.excused) },
        { id: 'absent', label: 'Absence non justifiée', value: counts.absent, detail: share(counts.absent) },
      ]}
    />
  )
}

/** Notes publiées dans l'ordre chronologique, sur 20 (au moins deux notes). `grades` : [{ id, title, date, grade }]. */
export function GradeTrend({ grades }) {
  const points = grades.map((item) => ({
    id: String(item.id),
    label: formatDateShort(item.date),
    longLabel: `${item.title} · ${formatDateShort(item.date)}`,
    values: { grade: item.grade },
  }))
  return (
    <TrendChart
      caption="Évolution de mes notes publiées, sur 20"
      rowHeader="Devoir"
      points={points}
      formatValue={(value) => formatGrade(value)}
      formatAxis={(value) => String(value)}
      series={[{ key: 'grade', label: 'Note', color: 'var(--color-blue-600)', area: true }]}
    />
  )
}

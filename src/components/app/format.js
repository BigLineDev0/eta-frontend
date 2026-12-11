/** Formats d'affichage des espaces : pourcentage arrondi, note sur 20 (virgule décimale). */
export const formatPercent = (value) => (value === null || value === undefined ? '—' : `${Math.round(value * 100)} %`)

export const formatGrade = (value) => {
  if (value === null || value === undefined) return '—'
  const rounded = Math.round(value * 10) / 10
  return `${String(rounded).replace('.', ',')}/20`
}

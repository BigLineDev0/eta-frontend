/**
 * Construit un lien mailto: avec objet et corps pré-remplis.
 * `lines` : paires [libellé, valeur] ; les valeurs vides sont ignorées,
 * un libellé vide insère la valeur seule (ex. le message).
 */
export function buildMailto({ to, subject, lines }) {
  const body = lines
    .filter(([, value]) => value)
    .map(([label, value]) => (label ? `${label} : ${value}` : `\n${value}`))
    .join('\n')
  return `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
}

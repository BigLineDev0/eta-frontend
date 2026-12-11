import { Eye } from 'lucide-react'

/** Bandeau « consultation seule » : rappelle que le rôle courant voit sans modifier (matrice des droits). */
export function ReadOnlyNote({ children = 'Consultation seule : les modifications relèvent du responsable concerné.' }) {
  return (
    <p className="flex items-center gap-3 rounded-lg border border-line bg-white px-4 py-3 text-small text-muted">
      <Eye className="size-4 shrink-0 text-blue-800" aria-hidden="true" />
      {children}
    </p>
  )
}

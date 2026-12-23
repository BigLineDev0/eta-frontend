import { UserPlus, X } from 'lucide-react'
import { useState } from 'react'
import { Dialog } from '@/components/app/Dialog'
import { Button } from '@/components/ui/Button'
import { CheckboxField, TextAreaField } from '@/components/ui/form/Inputs'
import { useAsync } from '@/hooks/useAsync'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useSubmit } from '@/hooks/useSubmit'
import { enrollStudents, listStudents } from '@/services/teamService'
import { ActionError, SearchBox } from './teamLive'

const SEATED = ['pending', 'confirmed', 'suspended', 'completed']

/**
 * Inscrire des apprenants déjà enregistrés sur une session (décision du 23/12/2026) : recherche, sélection
 * multiple, puis inscription confirmée de chacun (conditions figées, échéancier, e-mail de confirmation).
 * Tout ou rien : le serveur nomme l'apprenant qui bloque. Aucun paiement n'est demandé ici.
 */
export function EnrollStudentsDialog({ session, canOverride, onClose, onDone }) {
  const [search, setSearch] = useState('')
  const needle = useDebouncedValue(search.trim(), 300)
  const results = useAsync(() => listStudents({ search: needle }), `enroll:students:${needle}`)
  const [selected, setSelected] = useState([])
  const [force, setForce] = useState(false)
  const [reason, setReason] = useState('')
  const { saving, failure, run } = useSubmit()

  const free = session.capacity == null ? null : Math.max(0, session.capacity - session.enrolled)
  const over = free !== null && selected.length > free
  const isSelected = (student) => selected.some((item) => item.id === student.id)
  const toggle = (student) =>
    setSelected((current) => (isSelected(student) ? current.filter((item) => item.id !== student.id) : [...current, student]))
  const alreadyIn = (student) =>
    student.enrollments.some((enrollment) => enrollment.session.id === session.id && SEATED.includes(enrollment.status))

  const submit = (event) => {
    event.preventDefault()
    run(async () => {
      const created = await enrollStudents({
        session: session.id,
        students: selected.map((item) => item.id),
        forceCapacity: over && force,
        reason: over && force ? reason.trim() : '',
      })
      onDone(created.length)
    })
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title="Inscrire des apprenants"
      description={`${session.label}${session.courseTitle ? ` · ${session.courseTitle}` : ''}`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Annuler
          </Button>
          <Button
            type="submit"
            form="enroll-students-form"
            icon={UserPlus}
            iconPosition="left"
            loading={saving}
            disabled={saving || selected.length === 0 || (over && (!force || reason.trim().length < 3))}
          >
            {selected.length > 1 ? `Inscrire ${selected.length} apprenants` : 'Inscrire l’apprenant'}
          </Button>
        </>
      }
    >
      <form id="enroll-students-form" noValidate onSubmit={submit} className="flex flex-col gap-5">
        <p className="text-small text-muted">
          Chaque inscription est confirmée aussitôt : conditions de la session figées, échéancier créé, e-mail de confirmation envoyé.
          {free !== null && ` Places libres : ${free}.`}
        </p>
        <SearchBox
          id="enroll-students-search"
          label="Rechercher un apprenant"
          value={search}
          onChange={setSearch}
          placeholder="Nom, prénom ou référence"
        />
        <div className="max-h-72 overflow-y-auto rounded-lg border border-line" aria-busy={results.isLoading}>
          {results.isLoading ? (
            <p className="p-4 text-small text-muted">Recherche…</p>
          ) : results.isError ? (
            <p className="p-4 text-small text-danger">{results.error.message}</p>
          ) : results.data.items.length === 0 ? (
            <p className="p-4 text-small text-muted">Aucun apprenant ne correspond.</p>
          ) : (
            <ul className="divide-y divide-line">
              {results.data.items.map((student) => {
                const enrolled = alreadyIn(student)
                return (
                  <li key={student.id} className="px-4 py-2.5">
                    <CheckboxField
                      label={
                        <span className="flex flex-wrap items-baseline gap-x-2">
                          <span className="font-semibold text-text">{student.name}</span>
                          <span className="text-caption text-muted tabular">{student.reference}</span>
                          {enrolled && <span className="text-caption text-muted">déjà inscrit à cette session</span>}
                        </span>
                      }
                      checked={enrolled || isSelected(student)}
                      disabled={enrolled}
                      onChange={() => toggle(student)}
                    />
                  </li>
                )
              })}
            </ul>
          )}
        </div>
        {results.data?.hasMore && <p className="-mt-3 text-caption text-muted">Affinez la recherche pour voir d’autres apprenants.</p>}

        {selected.length > 0 && (
          <div className="flex flex-col gap-2">
            <p className="text-caption font-semibold text-muted">Sélection ({selected.length})</p>
            <ul className="flex flex-wrap gap-2">
              {selected.map((student) => (
                <li key={student.id}>
                  <button
                    type="button"
                    onClick={() => toggle(student)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1 text-small text-text hover:border-blue-600"
                    aria-label={`Retirer ${student.name} de la sélection`}
                  >
                    {student.name}
                    <X className="size-3.5" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {over && (
          <div className="flex flex-col gap-3 rounded-lg border border-warning-line bg-warning-bg p-4">
            <p className="text-small text-text">
              La sélection dépasse les places libres ({free}).{' '}
              {canOverride ? 'Vous pouvez dépasser la capacité, avec un motif.' : 'Seule l’administration peut dépasser la capacité.'}
            </p>
            {canOverride && (
              <>
                <CheckboxField
                  label="Dépasser la capacité de la session"
                  checked={force}
                  onChange={(event) => setForce(event.target.checked)}
                />
                {force && (
                  <TextAreaField
                    label="Motif du dépassement"
                    required
                    rows={2}
                    value={reason}
                    onChange={(event) => setReason(event.target.value)}
                  />
                )}
              </>
            )}
          </div>
        )}
        <ActionError error={failure} />
      </form>
    </Dialog>
  )
}

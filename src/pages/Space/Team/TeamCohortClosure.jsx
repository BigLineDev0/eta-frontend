import { Archive, CircleAlert, CircleCheck, Lock } from 'lucide-react'
import { useState } from 'react'
import { Dialog } from '@/components/app/Dialog'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { TextAreaField } from '@/components/ui/form/Inputs'
import { formatDateShort, formatTime } from '@/demo/time'
import { useAsync } from '@/hooks/useAsync'
import { archiveCohort, closeCohort, getCohortClosure } from '@/services/teamService'
import { cn } from '@/utils/cn'
import { ActionError, ListLoad } from './teamLive'

/** Nombre d'éléments listés par catégorie ; au-delà, « et N autres ». */
const SHOWN = 5

const plural = (count, singular, pluralForm = `${singular}s`) => `${count} ${count > 1 ? pluralForm : singular}`

/**
 * Clôture d'une session (parcours G, PIL-007). Le serveur liste ce qui reste à régler : appels non
 * saisis, séances encore prévues, inscriptions en attente (bloquants) et rendus sans note publiée
 * (dérogation motivée). Rien n'est clôturé tant que la pédagogie ne confirme pas.
 */
export function CloseCohortDialog({ cohort, onClose, onClosed }) {
  const query = useAsync(() => getCohortClosure(cohort.id), `closure:${cohort.id}`)
  const [waiver, setWaiver] = useState('')
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [failure, setFailure] = useState(null)
  const check = query.data

  const submit = async (event) => {
    event.preventDefault()
    if (!check?.canClose) return
    if (check.waiverRequired && waiver.trim().length < 10) {
      setErrors({ waiver: 'Motivez la dérogation en une ou deux phrases.' })
      return
    }
    setErrors({})
    setSaving(true)
    setFailure(null)
    try {
      await closeCohort(cohort.id, { waiverReason: waiver.trim() })
      onClosed()
    } catch (error) {
      setFailure(error)
      setSaving(false)
      query.retry()
    }
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title="Clôturer la session ?"
      description={cohort.label}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            {check && !check.canClose ? 'Fermer' : 'Annuler'}
          </Button>
          <Button
            type="submit"
            form="close-cohort-form"
            icon={Lock}
            iconPosition="left"
            loading={saving}
            disabled={!check?.canClose || saving}
          >
            {saving ? 'Clôture…' : 'Clôturer'}
          </Button>
        </>
      }
    >
      <ListLoad query={query} rows={4}>
        {(data) => (
          <form id="close-cohort-form" noValidate onSubmit={submit} className="flex flex-col gap-6">
            <section aria-labelledby="closure-checks" className="flex flex-col gap-3">
              <h3 id="closure-checks" className="text-small font-semibold text-text">
                Avant la clôture
              </h3>
              <ul className="flex flex-col gap-3">
                <Check
                  ok={data.pendingRollCalls.length === 0}
                  title={
                    data.pendingRollCalls.length
                      ? `${plural(data.pendingRollCalls.length, 'appel')} à saisir`
                      : 'Tous les appels sont saisis'
                  }
                  hint="Le formateur saisit l’appel des séances passées depuis son espace."
                  items={data.pendingRollCalls.map((seance) => ({ id: seance.id, text: seanceLabel(seance) }))}
                />
                <Check
                  ok={data.upcomingSeances.length === 0}
                  title={
                    data.upcomingSeances.length
                      ? `${plural(data.upcomingSeances.length, 'séance')} encore prévue${data.upcomingSeances.length > 1 ? 's' : ''}`
                      : 'Aucune séance à venir'
                  }
                  hint="Annulez ou reportez les séances qui n’auront pas lieu, ou attendez qu’elles soient tenues."
                  items={data.upcomingSeances.map((seance) => ({ id: seance.id, text: seanceLabel(seance) }))}
                />
                <Check
                  ok={data.pendingEnrollments.length === 0}
                  title={
                    data.pendingEnrollments.length
                      ? `${plural(data.pendingEnrollments.length, 'inscription')} en attente de confirmation`
                      : 'Aucune inscription en attente'
                  }
                  hint="Chaque inscription doit être confirmée ou annulée."
                  items={data.pendingEnrollments.map((item) => ({ id: item.id, text: item.studentName }))}
                />
                <Check
                  ok={!data.waiverRequired}
                  warning
                  title={
                    data.waiverRequired
                      ? `${plural(data.ungradedSubmissions.length, 'rendu')} sans note publiée`
                      : 'Tous les rendus sont notés'
                  }
                  hint="Faites-les corriger, ou clôturez par dérogation motivée."
                  items={data.ungradedSubmissions.map((item) => ({ id: item.id, text: `${item.studentName} · ${item.assignmentTitle}` }))}
                />
              </ul>
            </section>

            {data.canClose && data.waiverRequired && (
              <TextAreaField
                label="Motif de la dérogation"
                required
                rows={3}
                value={waiver}
                onChange={(event) => setWaiver(event.target.value)}
                error={errors.waiver}
                hint="Par exemple : décision du jury, rendus évalués hors plateforme. Le motif est journalisé."
              />
            )}

            {data.canClose ? (
              <Alert tone="info" title="Effets de la clôture">
                {[
                  data.toComplete > 0 &&
                    `${plural(data.toComplete, 'inscription confirmée', 'inscriptions confirmées')} ${data.toComplete > 1 ? 'passeront' : 'passera'} en « Parcours terminé ».`,
                  data.suspended > 0 &&
                    `${plural(data.suspended, 'inscription suspendue', 'inscriptions suspendues')} ${data.suspended > 1 ? 'resteront suspendues' : 'restera suspendue'}.`,
                  'Les données restent consultables ; la session pourra ensuite être archivée. La clôture est tracée à votre nom.',
                ]
                  .filter(Boolean)
                  .join(' ')}
              </Alert>
            ) : (
              <Alert tone="warning" title="Clôture impossible pour l’instant">
                Réglez les points signalés ci-dessus, puis revenez clôturer la session.
              </Alert>
            )}
            <ActionError error={failure} />
          </form>
        )}
      </ListLoad>
    </Dialog>
  )
}

function seanceLabel(seance) {
  const when = `${formatDateShort(seance.start)} à ${formatTime(seance.start)}`
  return seance.title ? `${when} · ${seance.title}` : when
}

/** Point de contrôle : réglé (vert), bloquant (rouge) ou levable par dérogation (`warning`, orange). */
function Check({ ok, warning = false, title, hint, items }) {
  const Icon = ok ? CircleCheck : CircleAlert
  return (
    <li className="flex gap-3">
      <Icon className={cn('mt-0.5 size-5 shrink-0', ok ? 'text-success' : warning ? 'text-warning' : 'text-danger')} aria-hidden="true" />
      <div className="flex min-w-0 flex-col gap-1">
        <p className="text-small font-semibold text-text">
          <span className="sr-only">{ok ? 'Réglé : ' : warning ? 'À arbitrer : ' : 'Bloquant : '}</span>
          {title}
        </p>
        {!ok && (
          <>
            <p className="text-caption text-muted">{hint}</p>
            <ul className="flex flex-col gap-0.5 text-caption text-text">
              {items.slice(0, SHOWN).map((item) => (
                <li key={item.id} className="tabular">
                  {item.text}
                </li>
              ))}
              {items.length > SHOWN && <li className="text-muted">et {plural(items.length - SHOWN, 'autre')}</li>}
            </ul>
          </>
        )}
      </div>
    </li>
  )
}

/** Archivage d'une session clôturée : rien n'est supprimé, ses données restent consultables. */
export function ArchiveCohortDialog({ cohort, onClose, onArchived }) {
  const [reason, setReason] = useState('')
  const [saving, setSaving] = useState(false)
  const [failure, setFailure] = useState(null)

  const submit = async (event) => {
    event.preventDefault()
    setSaving(true)
    setFailure(null)
    try {
      await archiveCohort(cohort.id, { reason: reason.trim() })
      onArchived()
    } catch (error) {
      setFailure(error)
      setSaving(false)
    }
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title="Archiver la session ?"
      description={cohort.label}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Annuler
          </Button>
          <Button type="submit" form="archive-cohort-form" icon={Archive} iconPosition="left" loading={saving} disabled={saving}>
            {saving ? 'Archivage…' : 'Archiver'}
          </Button>
        </>
      }
    >
      <form id="archive-cohort-form" noValidate onSubmit={submit} className="flex flex-col gap-5">
        <p className="text-small text-muted">
          Rien n’est supprimé : dossiers, présences, notes, paiements et attestations restent consultables. L’archivage est tracé à votre
          nom.
        </p>
        <TextAreaField label="Motif" rows={2} value={reason} onChange={(event) => setReason(event.target.value)} hint="Facultatif." />
        <ActionError error={failure} />
      </form>
    </Dialog>
  )
}

import { BellRing, Undo2 } from 'lucide-react'
import { useState } from 'react'
import { Dialog } from '@/components/app/Dialog'
import { Button } from '@/components/ui/Button'
import { SelectField, TextAreaField, TextField } from '@/components/ui/form/Inputs'
import { CONTACT_CHANNELS } from '@/config/statusLabels'
import { formatDateShort } from '@/demo/time'
import { useAsync } from '@/hooks/useAsync'
import { getPaymentMethods, recordReminder, requestRefund } from '@/services/teamService'
import { formatFcfa } from '@/utils/format'
import { ActionError } from './teamLive'

/**
 * Opérations financières sensibles (FIN-007, FIN-008) : toutes motivées et journalisées par le serveur,
 * qui vérifie aussi les droits (finances pour demander, administration pour approuver, double contrôle).
 */

function useSaving() {
  const [saving, setSaving] = useState(false)
  const [failure, setFailure] = useState(null)
  const run = async (task) => {
    setSaving(true)
    setFailure(null)
    try {
      await task()
    } catch (error) {
      setFailure(error)
    } finally {
      setSaving(false)
    }
  }
  return { saving, failure, run }
}

function Footer({ form, saving, label, icon, onClose, variant }) {
  return (
    <>
      <Button variant="ghost" onClick={onClose}>
        Annuler
      </Button>
      <Button type="submit" form={form} variant={variant} icon={icon} iconPosition="left" loading={saving} disabled={saving}>
        {label}
      </Button>
    </>
  )
}

/** Décision motivée : validation, annulation, approbation ou refus. Le motif est obligatoire. */
export function ReasonDialog({ title, description, intro, label = 'Motif', hint, confirmLabel, icon, onConfirm, onClose }) {
  const [reason, setReason] = useState('')
  const [error, setError] = useState(null)
  const { saving, failure, run } = useSaving()
  const submit = (event) => {
    event.preventDefault()
    if (reason.trim().length < 5) {
      setError('Indiquez le motif en quelques mots.')
      return
    }
    setError(null)
    run(() => onConfirm(reason.trim()))
  }
  return (
    <Dialog
      open
      onClose={onClose}
      title={title}
      description={description}
      footer={<Footer form="reason-form" saving={saving} label={confirmLabel} icon={icon} onClose={onClose} />}
    >
      <form id="reason-form" noValidate onSubmit={submit} className="flex flex-col gap-5">
        {intro && <p className="text-small text-muted">{intro}</p>}
        <TextAreaField
          label={label}
          required
          rows={3}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          error={error}
          hint={hint}
        />
        <ActionError error={failure} />
      </form>
    </Dialog>
  )
}

/** Demande de remboursement d'un paiement validé ; sans effet sur les soldes avant l'approbation. */
export function RefundDialog({ payment, onClose, onDone }) {
  const methods = useAsync(getPaymentMethods, 'finance:methods')
  const refunded = payment.refunds.filter((refund) => refund.status !== 'rejected').reduce((sum, refund) => sum + refund.amount, 0)
  const available = payment.amount - refunded
  const [values, setValues] = useState({ amount: String(available), method: '', reason: '', externalReference: '' })
  const [errors, setErrors] = useState({})
  const { saving, failure, run } = useSaving()
  const set = (name) => (event) => setValues((current) => ({ ...current, [name]: event.target.value }))
  const method = methods.data?.find((item) => item.code === values.method)

  const submit = (event) => {
    event.preventDefault()
    const next = {}
    const amount = Number(values.amount)
    if (!Number.isInteger(amount) || amount < 1 || amount > available) next.amount = `Entre 1 et ${formatFcfa(available)}.`
    if (!values.method) next.method = 'Choisissez le moyen de remboursement.'
    if (method?.requiresReference && !values.externalReference.trim()) next.externalReference = 'Référence exigée pour ce moyen.'
    if (values.reason.trim().length < 5) next.reason = 'Indiquez le motif en quelques mots.'
    setErrors(next)
    if (Object.keys(next).length) return
    run(async () =>
      onDone(
        await requestRefund({
          paymentId: payment.id,
          amount,
          method: values.method,
          reason: values.reason.trim(),
          externalReference: values.externalReference.trim(),
        }),
      ),
    )
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title="Demander un remboursement"
      description={`${payment.reference} · ${formatFcfa(payment.amount)} le ${formatDateShort(payment.paidOn)}`}
      footer={<Footer form="refund-form" saving={saving} label="Envoyer la demande" icon={Undo2} onClose={onClose} />}
    >
      <form id="refund-form" noValidate onSubmit={submit} className="flex flex-col gap-5">
        <p className="text-small text-muted">
          La demande est soumise à l’approbation de l’administration. Une fois approuvée, le montant est retiré des échéances réglées, en
          commençant par la dernière.
        </p>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <TextField
            label="Montant (FCFA)"
            type="number"
            min={1}
            max={available}
            step={1}
            required
            value={values.amount}
            onChange={set('amount')}
            error={errors.amount}
            hint={`Au plus ${formatFcfa(available)}.`}
          />
          <SelectField
            label="Moyen"
            required
            value={values.method}
            onChange={set('method')}
            error={errors.method}
            options={(methods.data ?? []).map((item) => ({ value: item.code, label: item.label }))}
          />
        </div>
        {method?.requiresReference && (
          <TextField
            label="Référence de l’opération"
            required
            maxLength={80}
            value={values.externalReference}
            onChange={set('externalReference')}
            error={errors.externalReference}
          />
        )}
        <TextAreaField label="Motif" required rows={3} value={values.reason} onChange={set('reason')} error={errors.reason} />
        <ActionError error={failure ?? methods.error} />
      </form>
    </Dialog>
  )
}

/** Relance d'un apprenant en retard de paiement (FIN-008) : canal, résultat, prochaine relance. */
export function ReminderDialog({ enrollmentId, installments, onClose, onDone }) {
  const [values, setValues] = useState({ channel: 'call', installmentId: '', outcome: '', note: '', next: '' })
  const [errors, setErrors] = useState({})
  const { saving, failure, run } = useSaving()
  const set = (name) => (event) => setValues((current) => ({ ...current, [name]: event.target.value }))
  const late = installments.filter((item) => item.remaining > 0 && ['overdue', 'due_soon'].includes(item.status))

  const submit = (event) => {
    event.preventDefault()
    const next = {}
    if (values.outcome.trim().length < 3) next.outcome = 'Résumez le résultat de la relance.'
    setErrors(next)
    if (Object.keys(next).length) return
    run(async () => {
      await recordReminder({
        enrollmentId,
        installmentId: values.installmentId,
        channel: values.channel,
        outcome: values.outcome.trim(),
        note: values.note.trim(),
        nextFollowUpAt: values.next ? new Date(`${values.next}T09:00`) : null,
      })
      onDone()
    })
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title="Enregistrer une relance"
      description="Contact pris avec l’apprenant au sujet de son échéancier."
      footer={<Footer form="reminder-form" saving={saving} label="Enregistrer" icon={BellRing} onClose={onClose} />}
    >
      <form id="reminder-form" noValidate onSubmit={submit} className="flex flex-col gap-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <SelectField label="Canal" required value={values.channel} onChange={set('channel')} options={CONTACT_CHANNELS} />
          <SelectField
            label="Échéance concernée"
            value={values.installmentId}
            onChange={set('installmentId')}
            placeholder="Échéancier en général"
            options={late.map((item) => ({ value: String(item.id), label: `${item.label} · ${formatFcfa(item.remaining)}` }))}
          />
        </div>
        <TextField
          label="Résultat"
          required
          maxLength={255}
          value={values.outcome}
          onChange={set('outcome')}
          error={errors.outcome}
          hint="Par exemple : promesse de règlement le 5, messagerie, numéro erroné."
        />
        <TextAreaField label="Note interne" rows={2} value={values.note} onChange={set('note')} />
        <TextField label="Prochaine relance" type="date" value={values.next} onChange={set('next')} hint="Facultatif." />
        <ActionError error={failure} />
      </form>
    </Dialog>
  )
}

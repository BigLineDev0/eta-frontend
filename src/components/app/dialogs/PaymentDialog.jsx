import { Wallet } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { SelectField, TextField } from '@/components/ui/form/Inputs'
import { PAYMENT_METHODS } from '@/demo/fixtures'
import { formatDateShort } from '@/demo/time'
import { formatFcfa } from '@/utils/format'
import { Dialog } from '../Dialog'

/**
 * Enregistrement d'un paiement (FIN-003) : montant, moyen, référence. Un reçu numéroté est généré.
 * Les moyens proposés sont des exemples à valider par l'académie.
 */
export function PaymentDialog({ item, onClose, onSave }) {
  const [method, setMethod] = useState('')
  const [reference, setReference] = useState('')
  const [errors, setErrors] = useState({})

  const submit = (event) => {
    event.preventDefault()
    const next = {}
    if (!method) next.method = 'Indiquez le moyen de paiement.'
    if (method && method !== 'Espèces' && reference.trim().length < 4) next.reference = 'Saisissez la référence de la transaction.'
    setErrors(next)
    if (Object.keys(next).length) return
    onSave({ method, reference: reference.trim() || 'Remise en main propre' })
  }

  return (
    <Dialog
      open={Boolean(item)}
      onClose={onClose}
      title="Enregistrer un paiement"
      description={item && `${item.learner.name} · ${item.label}`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Annuler
          </Button>
          <Button type="submit" form="payment-form" icon={Wallet} iconPosition="left">
            Enregistrer et émettre le reçu
          </Button>
        </>
      }
    >
      {item && (
        <form id="payment-form" noValidate onSubmit={submit} className="flex flex-col gap-5">
          <dl className="grid grid-cols-2 gap-4 rounded-lg bg-surface p-4 text-small">
            <div className="flex flex-col gap-0.5">
              <dt className="text-muted">Montant de l’échéance</dt>
              <dd className="text-h4 font-semibold text-blue-800 tabular">{formatFcfa(item.amount)}</dd>
            </div>
            <div className="flex flex-col gap-0.5">
              <dt className="text-muted">Date prévue</dt>
              <dd className="text-h4 font-semibold text-text tabular">{formatDateShort(item.due)}</dd>
            </div>
          </dl>
          <SelectField
            label="Moyen de paiement"
            required
            options={PAYMENT_METHODS.map((value) => ({ value, label: value }))}
            value={method}
            onChange={(event) => setMethod(event.target.value)}
            error={errors.method}
            hint="Liste d’exemple, à confirmer par l’académie."
          />
          <TextField
            label="Référence de la transaction"
            required={method !== 'Espèces'}
            value={reference}
            onChange={(event) => setReference(event.target.value)}
            error={errors.reference}
            hint={method === 'Espèces' ? 'Facultatif pour un paiement en espèces.' : 'Numéro figurant sur la confirmation reçue.'}
          />
          <p className="text-caption text-muted">
            Paiement intégral de l’échéance. Les paiements partiels dépendront de la politique de chaque offre (FIN-004).
          </p>
        </form>
      )}
    </Dialog>
  )
}

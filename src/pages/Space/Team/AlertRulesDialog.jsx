import { Save } from 'lucide-react'
import { useState } from 'react'
import { Dialog } from '@/components/app/Dialog'
import { useNotify } from '@/components/app/notifyContext'
import { StatusPill } from '@/components/app/StatusPill'
import { Button } from '@/components/ui/Button'
import { CheckboxField, SelectField, TextField } from '@/components/ui/form/Inputs'
import { useAsync } from '@/hooks/useAsync'
import { useSubmit } from '@/hooks/useSubmit'
import { getAlertRules, updateAlertRule } from '@/services/administrationService'
import { ActionError, ListLoad } from './teamLive'

const LEVELS = [
  { value: 'watch', label: 'À surveiller' },
  { value: 'alert', label: 'Alerte à traiter' },
]

/** Seuils de chaque règle. `percent` : le serveur attend une proportion entre 0 et 1. */
const PARAMS = {
  consecutive_absences: [{ name: 'count', label: 'Absences de suite' }],
  absence_rate: [
    { name: 'minRate', label: 'Part d’absences (%)', percent: true },
    { name: 'windowDays', label: 'Sur les derniers jours' },
  ],
  repeated_lateness: [
    { name: 'count', label: 'Nombre de retards' },
    { name: 'windowDays', label: 'Sur les derniers jours' },
  ],
  missing_submissions: [{ name: 'count', label: 'Devoirs non rendus' }],
  grade_drop: [{ name: 'drop', label: 'Baisse de la moyenne (points sur 20)', step: 0.5 }],
}

/** Règles de signal automatique (DEC-002) : inactives tant que l'académie n'a pas validé leurs seuils. */
export function AlertRulesDialog({ onClose }) {
  const query = useAsync(getAlertRules, 'alert-rules')
  return (
    <Dialog
      open
      side
      onClose={onClose}
      title="Règles d’alerte"
      description="Une règle active signale un apprenant à suivre. Elle ne décide jamais d’un abandon."
      footer={
        <Button variant="ghost" onClick={onClose}>
          Fermer
        </Button>
      }
    >
      <ListLoad query={query} rows={3}>
        {(rules) => (
          <ul className="flex flex-col divide-y divide-line">
            {rules.map((rule) => (
              <li key={rule.code} className="py-6 first:pt-0 last:pb-0">
                <RuleForm initial={rule} />
              </li>
            ))}
          </ul>
        )}
      </ListLoad>
    </Dialog>
  )
}

const toField = (param, value) => String(param.percent ? Math.round(value * 100) : value)
const fromField = (param, value) => (param.percent ? Number(value) / 100 : Number(value))

function RuleForm({ initial }) {
  const notify = useNotify()
  const fields = PARAMS[initial.code] ?? []
  const [saved, setSaved] = useState(initial)
  const [active, setActive] = useState(initial.isActive)
  const [level, setLevel] = useState(initial.level)
  const [params, setParams] = useState(() =>
    Object.fromEntries(fields.map((param) => [param.name, toField(param, initial.params[param.name])])),
  )
  const { saving, failure, run } = useSubmit()

  const submit = (event) => {
    event.preventDefault()
    run(async () => {
      setSaved(
        await updateAlertRule(initial.code, {
          isActive: active,
          level,
          params: Object.fromEntries(fields.map((param) => [param.name, fromField(param, params[param.name])])),
        }),
      )
      notify(`Règle enregistrée : ${initial.label.toLowerCase()}.`)
    })
  }

  return (
    <form noValidate onSubmit={submit} aria-label={initial.label} className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h3 className="text-body font-semibold text-text">{initial.label}</h3>
          <p className="text-small text-muted">{initial.description}</p>
        </div>
        <StatusPill tone={saved.isActive ? 'success' : 'neutral'}>{saved.isActive ? 'Active' : 'Inactive'}</StatusPill>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {fields.map((param) => (
          <TextField
            key={param.name}
            label={param.label}
            type="number"
            step={param.step ?? 1}
            value={params[param.name]}
            onChange={(event) => setParams((current) => ({ ...current, [param.name]: event.target.value }))}
          />
        ))}
        <SelectField label="Niveau" value={level} onChange={(event) => setLevel(event.target.value)} options={LEVELS} placeholder={null} />
      </div>
      <CheckboxField label="Activer cette règle" checked={active} onChange={(event) => setActive(event.target.checked)} />
      <ActionError error={failure} />
      <Button
        type="submit"
        size="sm"
        variant="secondary"
        icon={Save}
        iconPosition="left"
        loading={saving}
        disabled={saving}
        className="self-start"
      >
        Enregistrer la règle
      </Button>
    </form>
  )
}

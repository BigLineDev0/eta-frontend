import { BellRing, FileDown, FileSpreadsheet, Wallet } from 'lucide-react'
import { useState } from 'react'
import { DataList } from '@/components/app/DataList'
import { Dialog } from '@/components/app/Dialog'
import { DocumentShare } from '@/components/app/DocumentShare'
import { FilterTabs } from '@/components/app/FilterTabs'
import { formatPercent } from '@/components/app/format'
import { useNotify } from '@/components/app/notifyContext'
import { Panel } from '@/components/app/Panel'
import { ReadOnlyNote } from '@/components/app/ReadOnlyNote'
import { SpaceHeader } from '@/components/app/SpaceHeader'
import { StatTile } from '@/components/app/StatTile'
import { StatusPill } from '@/components/app/StatusPill'
import { Button } from '@/components/ui/Button'
import { SelectField, TextAreaField, TextField } from '@/components/ui/form/Inputs'
import { labelOf, PAYMENT_STATUSES } from '@/config/statusLabels'
import { formatDateShort } from '@/demo/time'
import { useAsync } from '@/hooks/useAsync'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useDownload } from '@/hooks/useDownload'
import { isoDay } from '@/services/spaceFormat'
import {
  downloadReceipt,
  emailReceipt,
  exportPayments,
  getCohorts,
  getEnrollmentBilling,
  getFinanceDetail,
  getFinanceSummary,
  getPaymentMethods,
  previewPayment,
  receiptFile,
  recordPayment,
  runPaymentReminders,
} from '@/services/teamService'
import { formatFcfa } from '@/utils/format'
import { receiptShareText } from '@/utils/share'
import { SpaceLoad } from '../SpaceLoad'
import { FinanceExportMenu } from './FinanceExportMenu'
import { FinanceApprovals } from './TeamFinanceApprovals'
import { useStaffAccess } from './teamHooks'
import { ActionError, ListLoad } from './teamLive'

export function FinanceHeader({ actions = null }) {
  return <SpaceHeader title="Paiements et échéanciers" actions={actions} />
}

export function LiveFinancePage() {
  const { can } = useStaffAccess()
  const notify = useNotify()
  const cohorts = useAsync(getCohorts, 'team:cohorts')
  const [cohort, setCohort] = useState('all')
  const [version, setVersion] = useState(0)
  const [paying, setPaying] = useState(null)
  const scope = cohort === 'all' ? undefined : cohort
  const detailed = can('finance.view')
  const canRecord = can('payment.record')
  const summary = useAsync(() => getFinanceSummary({ cohort: scope }), `finance:summary:${cohort}:${version}`)
  const detail = useAsync(
    () => (detailed ? getFinanceDetail({ cohort: scope }) : Promise.resolve(null)),
    `finance:detail:${cohort}:${version}`,
  )

  const recorded = (payment) => {
    setPaying(null)
    setVersion((value) => value + 1)
    notify(
      payment.status === 'pending_verification'
        ? `Paiement de ${formatFcfa(payment.amount)} enregistré : à vérifier avant l’émission du reçu.`
        : `Paiement de ${formatFcfa(payment.amount)} enregistré : reçu ${payment.receipt} émis.`,
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <FinanceHeader
        actions={
          (detailed || can('payment.remind')) && (
            <span className="flex flex-wrap gap-2">
              {can('payment.remind') && <RunRemindersButton onDone={() => setVersion((value) => value + 1)} />}
              {detailed && <FinanceExportMenu cohort={scope} />}
            </span>
          )
        }
      />
      {!detailed && <ReadOnlyNote>Synthèse : le détail nominatif des paiements relève de la gestion financière.</ReadOnlyNote>}
      {detailed && !canRecord && (
        <ReadOnlyNote>Consultation seule : l’enregistrement des paiements relève de la gestion financière.</ReadOnlyNote>
      )}

      <FilterTabs
        label="Filtrer par session"
        value={cohort}
        onChange={setCohort}
        options={[
          { id: 'all', label: 'Toutes les sessions' },
          ...(cohorts.data ?? []).map((item) => ({ id: String(item.id), label: item.label })),
        ]}
      />

      <SpaceLoad query={summary}>{(data) => <SummaryTiles summary={data} />}</SpaceLoad>

      {(can('payment.cancel_approve') || can('payment.validate')) && (
        <FinanceApprovals
          canApprove={can('payment.cancel_approve')}
          canVerify={can('payment.validate')}
          version={version}
          onDecided={() => setVersion((value) => value + 1)}
        />
      )}

      {detailed && (
        <ListLoad query={detail}>{(data) => <FinanceDetail data={data} canRecord={canRecord} onPay={setPaying} cohort={scope} />}</ListLoad>
      )}

      {paying && <LivePaymentDialog key={paying.id} item={paying} onClose={() => setPaying(null)} onRecorded={recorded} />}
    </div>
  )
}

/**
 * Lance tout de suite les rappels automatiques du jour : même traitement que la tâche quotidienne du
 * serveur, sans doublon (un rappel déjà envoyé ne repart pas). Utile si la tâche planifiée n'a pas tourné.
 */
function RunRemindersButton({ onDone }) {
  const notify = useNotify()
  const [running, setRunning] = useState(false)
  const run = async () => {
    setRunning(true)
    try {
      const result = await runPaymentReminders()
      const total = result.beforeDue + result.overdue
      notify(
        !result.enabled
          ? 'Rappels automatiques désactivés dans les paramètres.'
          : total === 0
            ? 'Aucun rappel à envoyer aujourd’hui : tous ceux du jour sont déjà partis.'
            : `Rappels envoyés : ${result.beforeDue} avant échéance, ${result.overdue} de retard.`,
      )
      onDone()
    } catch (error) {
      notify(error.message)
    } finally {
      setRunning(false)
    }
  }
  return (
    <Button variant="secondary" icon={BellRing} iconPosition="left" onClick={run} disabled={running}>
      {running ? 'Envoi des rappels…' : 'Envoyer les rappels du jour'}
    </Button>
  )
}

function SummaryTiles({ summary }) {
  const late = summary.overdue.installments
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatTile
        label="Encaissé"
        value={formatFcfa(summary.collected)}
        hint={summary.pendingVerification ? `dont ${formatFcfa(summary.pendingVerification)} à vérifier` : 'Paiements enregistrés'}
      />
      <StatTile label="Attendu à date" value={formatFcfa(summary.expected)} hint="Échéances passées ou du jour" />
      <StatTile
        label="En retard"
        value={formatFcfa(summary.overdue.amount)}
        hint={`${late} échéance${late > 1 ? 's' : ''} à relancer`}
        emphasis={late > 0}
      />
      <StatTile label="Taux de recouvrement" value={formatPercent(summary.recoveryRate)} hint="Part de l’attendu à date réglée" />
    </div>
  )
}

function FinanceDetail({ data, canRecord, onPay, cohort }) {
  return (
    <>
      <Panel title="Échéances en retard" description="Hors interruptions confirmées" flush id="late">
        <DataList
          caption="Échéances en retard"
          inset
          rows={data.overdue}
          empty={<p className="p-6 text-small text-muted">Aucune échéance en retard.</p>}
          columns={[
            {
              key: 'learner',
              header: 'Apprenant',
              render: (row) => <span className="font-semibold text-text">{row.student.fullName}</span>,
            },
            {
              key: 'promotion',
              header: 'Session',
              render: (row) => <span className="text-muted">{row.cohortLabel ?? '—'}</span>,
              hideOnMobile: true,
            },
            { key: 'label', header: 'Échéance', render: (row) => row.label },
            {
              key: 'amount',
              header: 'Reste dû',
              render: (row) => <span className="font-semibold tabular">{formatFcfa(row.remaining)}</span>,
            },
            {
              key: 'delay',
              header: 'Retard',
              render: (row) => <StatusPill tone={row.daysLate > 30 ? 'danger' : 'warning'}>{row.daysLate} jours</StatusPill>,
            },
            ...(canRecord
              ? [
                  {
                    key: 'action',
                    header: <span className="sr-only">Action</span>,
                    mobileLabel: '',
                    render: (row) => (
                      <Button size="sm" variant="secondary" icon={Wallet} iconPosition="left" onClick={() => onPay(row)}>
                        Encaisser
                      </Button>
                    ),
                  },
                ]
              : []),
          ]}
        />
      </Panel>

      <PaymentsJournal payments={data.payments} total={data.paymentsCount} cohort={cohort} />
    </>
  )
}

/** Journal des paiements ; chaque numéro de reçu ouvre le reçu en PDF. */
export function PaymentsJournal({ payments, total, title = 'Journal des paiements', id = 'journal', cohort = undefined }) {
  const { download, pending } = useDownload()
  return (
    <Panel
      title={title}
      description={`${total} paiement${total > 1 ? 's' : ''} enregistré${total > 1 ? 's' : ''}`}
      flush
      id={id}
      headerExtra={
        total > 0 && (
          <Button
            size="sm"
            variant="secondary"
            icon={FileSpreadsheet}
            iconPosition="left"
            loading={pending === 'export'}
            disabled={pending === 'export'}
            onClick={() => download('export', () => exportPayments({ cohort }))}
          >
            Exporter (CSV)
          </Button>
        )
      }
    >
      <DataList
        caption={title}
        inset
        rows={payments}
        empty={<p className="p-6 text-small text-muted">Aucun paiement enregistré.</p>}
        columns={[
          { key: 'date', header: 'Date', render: (row) => <span className="text-muted tabular">{formatDateShort(row.paidOn)}</span> },
          { key: 'learner', header: 'Apprenant', render: (row) => <span className="font-semibold text-text">{row.student}</span> },
          { key: 'amount', header: 'Montant', render: (row) => <span className="tabular">{formatFcfa(row.amount)}</span> },
          { key: 'method', header: 'Moyen', render: (row) => row.method },
          {
            key: 'status',
            header: 'Statut',
            render: (row) => {
              const item = labelOf(PAYMENT_STATUSES, row.status)
              return <StatusPill tone={item.tone}>{item.label}</StatusPill>
            },
          },
          {
            key: 'receipt',
            header: 'Reçu',
            render: (row) =>
              row.receipt ? (
                <button
                  type="button"
                  onClick={() => download(row.receipt, () => downloadReceipt(row.receipt))}
                  disabled={pending === row.receipt}
                  aria-busy={pending === row.receipt}
                  aria-label={`Télécharger le reçu ${row.receipt} (PDF)`}
                  className="inline-flex items-center gap-1.5 rounded-sm text-small font-semibold text-blue-600 tabular hover:text-blue-800 disabled:cursor-wait disabled:opacity-60"
                >
                  <FileDown className="size-4" aria-hidden="true" />
                  {row.receipt}
                </button>
              ) : (
                <span className="text-muted">—</span>
              ),
            hideOnMobile: true,
          },
          {
            key: 'by',
            header: 'Saisi par',
            render: (row) => <span className="text-muted">{row.recordedBy ?? '—'}</span>,
            hideOnMobile: true,
          },
        ]}
      />
      {total > payments.length && (
        <p className="border-t border-line px-5 py-3 text-caption text-muted md:px-6">
          {payments.length} paiements les plus récents affichés.
        </p>
      )}
    </Panel>
  )
}

/* ---------- Enregistrement d'un paiement ---------- */

const AMOUNT_PATTERN = /^\d+$/

/**
 * Paiement sur une inscription (FIN-003) : le serveur répartit le montant sur les échéances, décide
 * s'il est validé tout de suite ou « à vérifier », et émet le reçu. Le formulaire montre la
 * répartition calculée par le serveur avant l'enregistrement.
 */
/**
 * Montants rapides : l'échéance choisie, puis cumulée avec les suivantes non soldées (par exemple frais
 * d'inscription + première mensualité). Le serveur impute de la plus ancienne à la plus récente.
 */
function quickAmounts(installments, item) {
  const open = installments.filter((entry) => entry.remaining - entry.pending > 0)
  const start = Math.max(
    0,
    open.findIndex((entry) => entry.id === item.id),
  )
  const choices = []
  let total = 0
  for (const entry of open.slice(start, start + 3)) {
    total += entry.remaining - entry.pending
    choices.push({ amount: total, label: choices.length === 0 ? entry.label : `+ ${entry.label}` })
  }
  return choices.length > 1 ? choices : []
}

export function LivePaymentDialog({ item, onClose, onRecorded }) {
  const methods = useAsync(getPaymentMethods, 'finance:methods')
  const billing = useAsync(() => getEnrollmentBilling(item.enrollmentId), `finance:billing:${item.enrollmentId}`)
  const [result, setResult] = useState(null)
  const [today] = useState(() => new Date())
  const [amount, setAmount] = useState(String(item.remaining ?? ''))
  const [paidOn, setPaidOn] = useState(() => isoDay(new Date()))
  const [method, setMethod] = useState('')
  const [reference, setReference] = useState('')
  const [note, setNote] = useState('')
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [failure, setFailure] = useState(null)
  const typed = useDebouncedValue(amount.trim(), 400)
  const validAmount = AMOUNT_PATTERN.test(typed) && Number(typed) > 0
  const preview = useAsync(
    () => (validAmount ? previewPayment({ enrollment: item.enrollmentId, amount: Number(typed) }) : Promise.resolve(null)),
    `preview:${item.enrollmentId}:${validAmount ? typed : ''}`,
  )
  const selected = methods.data?.find((entry) => entry.code === method)

  const submit = async (event) => {
    event.preventDefault()
    const next = {}
    if (!AMOUNT_PATTERN.test(amount.trim()) || Number(amount) <= 0) next.amount = 'Saisissez un montant en FCFA, sans espace ni décimale.'
    if (!paidOn) next.paidOn = 'Indiquez la date de réception.'
    else if (paidOn > isoDay(today)) next.paidOn = 'Un paiement ne peut pas être daté dans le futur.'
    if (!method) next.method = 'Indiquez le moyen de paiement.'
    if (selected?.requiresReference && reference.trim().length < 4) next.reference = 'Saisissez la référence de la transaction.'
    setErrors(next)
    if (Object.keys(next).length) return
    setSaving(true)
    setFailure(null)
    try {
      const payment = await recordPayment({
        enrollment: item.enrollmentId,
        amount: Number(amount),
        paidOn: new Date(`${paidOn}T12:00:00`),
        method,
        externalReference: reference.trim(),
        note: note.trim(),
      })
      setResult(payment)
    } catch (error) {
      setFailure(error)
      setSaving(false)
    }
  }

  if (result) return <PaymentRecorded payment={result} item={item} onClose={() => onRecorded(result)} />
  const choices = quickAmounts(billing.data?.installments ?? [], item)

  return (
    <Dialog
      open
      onClose={onClose}
      title="Enregistrer un paiement"
      description={`${item.student.fullName} · ${item.label}`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Annuler
          </Button>
          <Button type="submit" form="payment-form" icon={Wallet} iconPosition="left" disabled={saving || methods.isLoading}>
            {saving ? 'Enregistrement…' : 'Enregistrer le paiement'}
          </Button>
        </>
      }
    >
      <form id="payment-form" noValidate onSubmit={submit} className="flex flex-col gap-5">
        <dl className="grid grid-cols-2 gap-4 rounded-lg bg-surface p-4 text-small">
          <div className="flex flex-col gap-0.5">
            <dt className="text-muted">Reste dû sur l’échéance</dt>
            <dd className="text-h4 font-semibold text-blue-800 tabular">{formatFcfa(item.remaining)}</dd>
          </div>
          <div className="flex flex-col gap-0.5">
            <dt className="text-muted">Date prévue</dt>
            <dd className="text-h4 font-semibold text-text tabular">{formatDateShort(item.due)}</dd>
          </div>
        </dl>
        {choices.length > 0 && (
          <fieldset className="flex flex-col gap-2">
            <legend className="text-caption font-semibold text-muted">
              Montant rapide : l’apprenant peut régler plusieurs échéances d’un coup
            </legend>
            <div className="flex flex-wrap gap-2">
              {choices.map((choice) => (
                <button
                  key={choice.amount}
                  type="button"
                  onClick={() => setAmount(String(choice.amount))}
                  aria-pressed={amount === String(choice.amount)}
                  className="rounded-md border border-line px-3 py-1.5 text-small text-text transition-colors hover:border-blue-600 aria-pressed:border-blue-600 aria-pressed:bg-blue-100 aria-pressed:text-blue-900"
                >
                  {choice.label} · <span className="font-semibold tabular">{formatFcfa(choice.amount)}</span>
                </button>
              ))}
            </div>
          </fieldset>
        )}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <TextField
            label="Montant reçu (FCFA)"
            required
            inputMode="numeric"
            value={amount}
            onChange={(event) => setAmount(event.target.value.replace(/\s/g, ''))}
            error={errors.amount}
          />
          <TextField
            label="Date de réception"
            required
            type="date"
            max={isoDay(today)}
            value={paidOn}
            onChange={(event) => setPaidOn(event.target.value)}
            error={errors.paidOn}
          />
        </div>
        <SelectField
          label="Moyen de paiement"
          required
          options={(methods.data ?? []).map((entry) => ({ value: entry.code, label: entry.label }))}
          value={method}
          onChange={(event) => setMethod(event.target.value)}
          error={errors.method ?? (methods.isError ? methods.error.message : undefined)}
        />
        <TextField
          label="Référence de la transaction"
          required={Boolean(selected?.requiresReference)}
          value={reference}
          onChange={(event) => setReference(event.target.value)}
          error={errors.reference}
          hint={
            selected && !selected.requiresReference ? 'Facultatif pour ce moyen de paiement.' : 'Numéro figurant sur la confirmation reçue.'
          }
        />
        <TextAreaField label="Note interne" rows={2} value={note} onChange={(event) => setNote(event.target.value)} />

        <div className="flex flex-col gap-2 rounded-lg border border-line p-4">
          <p className="text-caption font-semibold text-muted">Répartition sur l’échéancier (de la plus ancienne à la plus récente)</p>
          {!validAmount ? (
            <p className="text-small text-muted">Saisissez un montant pour voir sa répartition.</p>
          ) : preview.isLoading ? (
            <p className="text-small text-muted">Calcul en cours…</p>
          ) : preview.isError ? (
            <p className="text-small text-danger">{preview.error.message}</p>
          ) : (
            <ul className="flex flex-col gap-1.5">
              {preview.data.map((line) => (
                <li key={line.installment} className="flex items-center justify-between gap-3 text-small">
                  <span className="text-text">{line.label}</span>
                  <span className="text-muted tabular">
                    {formatFcfa(line.amount)} · reste {formatFcfa(line.remainingAfter)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <ActionError error={failure} />
      </form>
    </Dialog>
  )
}

/** Étape suivant la saisie : reçu émis (ou à vérifier), envoi automatique et partage. */
function PaymentRecorded({ payment, item, onClose }) {
  const pending = payment.status === 'pending_verification'
  const { download, pending: downloading } = useDownload()
  return (
    <Dialog
      open
      onClose={onClose}
      title="Paiement enregistré"
      description={`${item.student.fullName} · ${formatFcfa(payment.amount)}`}
      footer={<Button onClick={onClose}>Terminer</Button>}
    >
      <div className="flex flex-col gap-4">
        <ul className="flex flex-col gap-1.5 rounded-lg bg-surface p-4 text-small">
          {payment.allocations.map((label) => (
            <li key={label} className="text-text">
              Réglé : {label}
            </li>
          ))}
        </ul>
        {pending ? (
          <ReadOnlyNote>
            Paiement à vérifier : le reçu sera émis, et envoyé si l’envoi automatique est activé, après sa validation.
          </ReadOnlyNote>
        ) : (
          <>
            <p className="text-body text-text">
              Reçu <span className="font-semibold">{payment.receipt}</span> émis.{' '}
              {payment.receiptEmailed
                ? `Il part automatiquement par e-mail à ${payment.contact?.email}.`
                : 'Il n’est pas envoyé automatiquement : envoyez-le ou partagez-le ci-dessous.'}
            </p>
            <span className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="secondary"
                icon={FileDown}
                iconPosition="left"
                disabled={downloading !== null}
                onClick={() => download('receipt', () => downloadReceipt(payment.receipt))}
              >
                Télécharger
              </Button>
              <DocumentShare
                label={`Reçu ${payment.receipt}`}
                loadFile={() => receiptFile(payment.receipt)}
                sendEmail={() => emailReceipt(payment.receipt)}
                canEmail={Boolean(payment.contact?.email)}
                phone={payment.contact?.phone}
                shareText={receiptShareText({
                  studentName: item.student.fullName,
                  number: payment.receipt,
                  amount: payment.amount,
                  paidOn: payment.paidOn,
                })}
              />
            </span>
          </>
        )}
      </div>
    </Dialog>
  )
}

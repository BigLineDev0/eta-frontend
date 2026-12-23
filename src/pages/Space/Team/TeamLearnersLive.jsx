import { ArrowLeft, BellRing, CircleCheckBig, FileDown, KeyRound, Mail, MapPin, Phone, Wallet } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Avatar } from '@/components/app/Avatar'
import { DataList } from '@/components/app/DataList'
import { DocumentShare } from '@/components/app/DocumentShare'
import { FilterTabs } from '@/components/app/FilterTabs'
import { formatGrade, formatPercent } from '@/components/app/format'
import { Meter } from '@/components/app/Meter'
import { useNotify } from '@/components/app/notifyContext'
import { Panel, PanelEmpty } from '@/components/app/Panel'
import { SpaceHeader } from '@/components/app/SpaceHeader'
import { StatTile } from '@/components/app/StatTile'
import { StatusPill } from '@/components/app/StatusPill'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { SPACE_ROUTES } from '@/config/routes'
import {
  ALERT_STATES,
  ATTENDANCE_STATUSES,
  CONTACT_CHANNELS,
  ENROLLMENT_STATUSES,
  INSTALLMENT_STATUSES,
  labelOf,
  LEARNER_SITUATIONS,
  PARTICIPATION_STATUSES,
  PAYMENT_STATUSES,
} from '@/config/statusLabels'
import { formatDateShort, formatDayShort, formatRelativeDay, formatTime } from '@/demo/time'
import { useAsync } from '@/hooks/useAsync'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { useDownload } from '@/hooks/useDownload'
import {
  cancelPayment,
  confirmEnrollment,
  downloadReceipt,
  emailReceipt,
  getCohorts,
  getReminders,
  getStudentFile,
  listStudents,
  receiptFile,
} from '@/services/teamService'
import { formatFcfa } from '@/utils/format'
import { receiptShareText } from '@/utils/share'
import { SpaceLoad } from '../SpaceLoad'
import { usePagedItems, useStaffAccess } from './teamHooks'
import { Documents } from './DocumentsPanel'
import { LivePaymentDialog } from './TeamFinanceLive'
import { ReasonDialog, RefundDialog, ReminderDialog } from './TeamPaymentActions'
import { ActionError, ListLoad, ListPager, SearchBox } from './teamLive'
import { ActivationLinkDialog } from './ActivationLinkDialog'

export function LearnersHeader() {
  return <SpaceHeader title="Dossiers apprenants" />
}

/* ---------- Liste ---------- */

export function LiveLearnersPage() {
  const { can } = useStaffAccess()
  const cohorts = useAsync(getCohorts, 'team:cohorts')
  const [cohort, setCohort] = useState('all')
  const [search, setSearch] = useState('')
  const needle = useDebouncedValue(search.trim(), 300)
  const withFinance = can('finance.view')
  const cohortFilter = cohort === 'all' ? undefined : cohort
  const key = `students:${cohort}:${needle}`
  const list = useAsync(() => listStudents({ search: needle, cohort: cohortFilter, withFinance }), key)

  return (
    <div className="flex flex-col gap-6">
      <LearnersHeader />
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <FilterTabs
          label="Filtrer par session"
          value={cohort}
          onChange={setCohort}
          className="lg:max-w-[70%]"
          options={[
            { id: 'all', label: 'Toutes' },
            ...(cohorts.data ?? []).map((item) => ({ id: String(item.id), label: item.label, count: item.studentsCount })),
          ]}
        />
        <SearchBox
          id="learner-search"
          label="Rechercher un apprenant"
          value={search}
          onChange={setSearch}
          placeholder="Nom, e-mail, référence"
          className="lg:w-64"
        />
      </div>
      <ListLoad query={list}>
        {(first) => (
          <LearnerRows
            key={key}
            first={first}
            withFinance={withFinance}
            filtered={Boolean(needle || cohortFilter)}
            fetchPage={(pageNumber) => listStudents({ search: needle, cohort: cohortFilter, withFinance, pageNumber })}
          />
        )}
      </ListLoad>
    </div>
  )
}

function LearnerRows({ first, fetchPage, withFinance, filtered }) {
  const list = usePagedItems(first, fetchPage)
  const columns = [
    {
      key: 'name',
      header: 'Apprenant',
      render: (row) => (
        <Link to={SPACE_ROUTES.team.learner(row.id)} className="group flex items-center gap-3 rounded-sm">
          <Avatar name={row.name} size="sm" />
          <span className="flex flex-col">
            <span className="font-semibold text-blue-800 group-hover:text-blue-600">{row.name}</span>
            <span className="text-caption text-muted">{row.main?.cohortLabel ?? row.main?.course.title ?? row.reference}</span>
          </span>
        </Link>
      ),
    },
    {
      key: 'status',
      header: 'Inscription',
      render: (row) => {
        if (!row.main) return <span className="text-subtle">—</span>
        const item = labelOf(ENROLLMENT_STATUSES, row.main.status)
        return <StatusPill tone={item.tone}>{item.label}</StatusPill>
      },
    },
    {
      key: 'participation',
      header: 'Suivi',
      render: (row) => {
        if (!row.main || !['confirmed', 'suspended'].includes(row.main.status)) return <span className="text-subtle">—</span>
        const item = labelOf(PARTICIPATION_STATUSES, row.main.participation)
        return <StatusPill tone={item.tone}>{item.label}</StatusPill>
      },
    },
    ...(withFinance
      ? [
          {
            key: 'finance',
            header: 'Paiements',
            render: (row) => {
              if (!row.main || !['confirmed', 'suspended', 'completed'].includes(row.main.status))
                return <span className="text-subtle">—</span>
              return row.overdueCount ? (
                <StatusPill tone="danger">
                  {row.overdueCount} échéance{row.overdueCount > 1 ? 's' : ''} en retard
                </StatusPill>
              ) : (
                <StatusPill tone="success">Aucun retard</StatusPill>
              )
            },
          },
        ]
      : []),
  ]

  return (
    <Panel>
      <DataList
        caption="Apprenants"
        rows={list.items}
        columns={columns}
        empty={
          <p className="py-6 text-center text-small text-muted">
            {filtered ? 'Aucun apprenant ne correspond.' : 'Aucun apprenant enregistré pour l’instant.'}
          </p>
        }
      />
      <ListPager list={list} noun="apprenants" />
    </Panel>
  )
}

/* ---------- Dossier ---------- */

export function LiveLearnerPage() {
  const { id } = useParams()
  const { can } = useStaffAccess()
  const [version, setVersion] = useState(0)
  // Rubrique ouverte, conservée quand le dossier est rechargé après une opération.
  const [tab, setTab] = useState('pedagogy')
  const query = useAsync(() => getStudentFile(id, can), `student:${id}:${version}`)
  useDocumentMeta({ title: `${query.data?.student.name ?? 'Dossier'} · Espace équipe` })
  return (
    <div className="flex flex-col gap-6">
      <Link
        to={SPACE_ROUTES.team.learners}
        className="inline-flex items-center gap-1.5 self-start rounded-sm text-small font-semibold text-blue-600 hover:text-blue-800"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Apprenants
      </Link>
      <SpaceLoad query={query}>
        {(file) =>
          file ? (
            <LearnerFile file={file} can={can} tab={tab} onTab={setTab} onChanged={() => setVersion((value) => value + 1)} />
          ) : (
            <SpaceHeader title="Dossier introuvable" meta="Cet apprenant n’existe pas ou son dossier ne vous est pas accessible." />
          )
        }
      </SpaceLoad>
    </div>
  )
}

function LearnerFile({ file, can, tab, onTab: setTab, onChanged }) {
  const [activating, setActivating] = useState(false)
  const { student, attendance, results, billing, alerts } = file
  const main = student.main
  const tabs = [
    { id: 'pedagogy', label: 'Pédagogie' },
    ...(billing ? [{ id: 'finance', label: 'Finances' }] : []),
    { id: 'documents', label: 'Documents' },
    ...(alerts ? [{ id: 'followup', label: 'Suivi', count: alerts.filter((alert) => alert.isOpen).length }] : []),
  ]
  const enrollment = main && labelOf(ENROLLMENT_STATUSES, main.status)

  return (
    <>
      <section className="grid grid-cols-1 gap-6 rounded-xl border border-line bg-white p-5 md:p-7 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <div className="flex items-start gap-4">
          <Avatar name={student.name} size="lg" />
          <div className="flex min-w-0 flex-col gap-2">
            <h1 className="font-display text-h2 font-extrabold text-blue-800">{student.name}</h1>
            <div className="flex flex-wrap gap-2">
              {enrollment && <StatusPill tone={enrollment.tone}>{enrollment.label}</StatusPill>}
              {student.account?.invitationPending && <StatusPill tone="warning">Compte à activer</StatusPill>}
            </div>
            {student.account?.invitationPending && student.account.isActive && (can('user.manage') || can('user.invite')) && (
              <Button
                size="sm"
                variant="secondary"
                icon={KeyRound}
                iconPosition="left"
                className="self-start"
                onClick={() => setActivating(true)}
              >
                Lien d’activation
              </Button>
            )}
            <ul className="mt-2 flex flex-col gap-1.5 text-small text-muted">
              <li className="text-caption tabular">{student.reference}</li>
              {student.phone && (
                <li className="flex items-center gap-2">
                  <Phone className="size-4 shrink-0" aria-hidden="true" />
                  <a href={`tel:${student.phone.replace(/\s/g, '')}`} className="hover:text-blue-800">
                    {student.phone}
                  </a>
                </li>
              )}
              <li className="flex min-w-0 items-center gap-2">
                <Mail className="size-4 shrink-0" aria-hidden="true" />
                <a href={`mailto:${student.email}`} className="truncate hover:text-blue-800">
                  {student.email}
                </a>
              </li>
              {(student.city || student.situation) && (
                <li className="flex items-center gap-2">
                  <MapPin className="size-4 shrink-0" aria-hidden="true" />
                  {[student.city, LEARNER_SITUATIONS[student.situation]].filter(Boolean).join(' · ')}
                </li>
              )}
            </ul>
          </div>
        </div>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-4 border-t border-line pt-5 text-small lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
          {[
            ['Formation', main?.course.title],
            ['Session', main?.session.label],
            ['Dates', main && `${formatDateShort(main.session.start)} → ${formatDateShort(main.session.end)}`],
            ['Inscriptions', `${student.enrollments.length}`],
          ].map(([label, value]) => (
            <div key={label} className="flex flex-col gap-0.5">
              <dt className="text-caption text-muted">{label}</dt>
              <dd className="font-semibold text-text">{value ?? '—'}</dd>
            </div>
          ))}
        </dl>
      </section>

      {activating && (
        <ActivationLinkDialog
          account={{ id: student.account.id, fullName: student.name, phone: student.phone }}
          intro="L’apprenant n’a pas encore choisi son mot de passe."
          onClose={() => setActivating(false)}
        />
      )}

      {main?.status === 'pending' && <PendingEnrollment enrollment={main} can={can} onChanged={onChanged} />}

      {main && tabs.length > 1 && <FilterTabs label="Rubrique du dossier" value={tab} onChange={setTab} options={tabs} />}

      {!main && (
        <Panel>
          <p className="text-small text-muted">Aucune inscription enregistrée pour cet apprenant.</p>
        </Panel>
      )}

      {main && tab === 'pedagogy' && <PedagogyTab main={main} attendance={attendance} results={results} />}
      {tab === 'finance' && billing && (
        <FinanceTab billing={billing} enrollmentId={main.id} student={student} can={can} onChanged={onChanged} />
      )}
      {(tab === 'documents' || !main) && (
        <Panel title="Documents" id="documents">
          <Documents owner={{ student: student.id }} canEdit={can('student.edit_admin')} shareable />
        </Panel>
      )}
      {tab === 'followup' && alerts && <FollowUpTab alerts={alerts} />}
    </>
  )
}

/** Inscription créée depuis une demande : la confirmation est une décision explicite, jamais un paiement. */
function PendingEnrollment({ enrollment, can, onChanged }) {
  const notify = useNotify()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const confirm = async () => {
    setSaving(true)
    setError(null)
    try {
      await confirmEnrollment(enrollment.id)
      notify('Inscription confirmée : l’échéancier est généré.')
      onChanged()
    } catch (failure) {
      setError(failure)
      setSaving(false)
    }
  }
  return (
    <Panel title="Inscription à confirmer" id="pending-enrollment">
      <div className="flex flex-col gap-4">
        <p className="text-small text-muted">
          {enrollment.session.label}. La confirmation fige les conditions de la session et génère l’échéancier ; un paiement ne confirme
          jamais une inscription à lui seul.
        </p>
        <ActionError error={error} />
        {can('enrollment.confirm') ? (
          <Button className="self-start" onClick={confirm} disabled={saving} icon={CircleCheckBig} iconPosition="left">
            {saving ? 'Confirmation…' : 'Confirmer l’inscription'}
          </Button>
        ) : (
          <p className="text-small text-muted">La confirmation relève de l’équipe finances ou de l’administration.</p>
        )}
      </div>
    </Panel>
  )
}

function PedagogyTab({ main, attendance, results }) {
  if (!main.cohortId) {
    return (
      <Panel>
        <p className="text-small text-muted">
          L’apprenant n’est pas encore affecté à une session : assiduité et résultats apparaîtront ensuite.
        </p>
      </Panel>
    )
  }
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <Panel title="Assiduité" id="attendance">
        {attendance ? (
          <>
            <p className="text-[2.25rem] leading-none font-semibold text-blue-800">{formatPercent(attendance.rate)}</p>
            <Meter value={attendance.rate} label="Assiduité" className="mt-4" />
            <dl className="mt-5 grid grid-cols-2 gap-3 text-small">
              {Object.entries(ATTENDANCE_STATUSES).map(([code, item]) => (
                <div key={code} className="flex flex-col">
                  <dt className="text-caption text-muted">{item.label}</dt>
                  <dd className="font-semibold text-text tabular">{attendance.counts[code] ?? 0}</dd>
                </div>
              ))}
            </dl>
          </>
        ) : (
          <p className="text-small text-muted">Non disponible pour votre profil.</p>
        )}
      </Panel>
      <Panel title="Résultats" className="lg:col-span-2" id="results">
        {results ? (
          <div className="flex flex-col gap-5">
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
              <StatTile label="Moyenne" value={formatGrade(results.average)} emphasis />
              <StatTile label="Travaux corrigés" value={results.gradedCount} />
              <StatTile label="Rendus en retard" value={results.lateCount} />
              <StatTile label="Non rendus" value={results.missingCount} />
            </div>
            {results.mandatoryMissing.length > 0 && (
              <Alert tone="warning" title="Devoirs obligatoires non rendus">
                {results.mandatoryMissing.map((item) => item.title).join(', ')}
              </Alert>
            )}
          </div>
        ) : (
          <p className="text-small text-muted">Aucun résultat disponible.</p>
        )}
      </Panel>
      {attendance && (
        <Panel title="Dernières séances" className="lg:col-span-3" id="records">
          <DataList
            caption="Présences récentes"
            rows={attendance.records}
            empty={<p className="text-small text-muted">Aucune présence saisie.</p>}
            columns={[
              { key: 'title', header: 'Séance', render: (row) => <span className="font-semibold text-text">{row.title}</span> },
              {
                key: 'date',
                header: 'Date',
                render: (row) => (
                  <span className="text-muted tabular">
                    {formatDayShort(row.start)}, {formatTime(row.start)}
                  </span>
                ),
              },
              {
                key: 'status',
                header: 'Présence',
                render: (row) => {
                  const item = labelOf(ATTENDANCE_STATUSES, row.status)
                  return <StatusPill tone={item.tone}>{item.label}</StatusPill>
                },
              },
              { key: 'comment', header: 'Commentaire', render: (row) => <span className="text-muted">{row.comment || '—'}</span> },
            ]}
          />
        </Panel>
      )}
    </div>
  )
}

/**
 * Finances d'une inscription : soldes, échéancier, paiements (reçu PDF, annulation, remboursement) et
 * relances. Chaque opération est motivée ; le serveur applique le double contrôle et journalise.
 */
function FinanceTab({ billing, enrollmentId, student, can, onChanged }) {
  const { balances } = billing
  // Encaissement depuis la fiche : utile avant toute échéance (inscription + première mensualité d'un coup).
  const nextOpen = billing.installments.find((entry) => entry.remaining - entry.pending > 0)
  const canRecord = can('payment.record') && Boolean(nextOpen)
  const notify = useNotify()
  const { download, pending } = useDownload()
  const [dialog, setDialog] = useState(null)
  const [remindersVersion, setRemindersVersion] = useState(0)
  const canRemind = can('payment.remind')
  const canCancel = can('payment.cancel_request')
  const close = () => setDialog(null)
  const done = (message) => {
    setDialog(null)
    notify(message)
    onChanged()
  }

  const paymentAction = (row) => {
    if (!canCancel || row.status === 'cancelled') return null
    if (row.cancelRequest) return <span className="text-caption text-warning">Annulation demandée</span>
    return (
      <span className="flex flex-wrap gap-x-3 gap-y-1">
        <button type="button" className={LINK} onClick={() => setDialog({ kind: 'cancel', payment: row })}>
          Annuler
        </button>
        {row.status === 'validated' && (
          <button type="button" className={LINK} onClick={() => setDialog({ kind: 'refund', payment: row })}>
            Rembourser
          </button>
        )}
      </span>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatTile label="Réglé" value={formatFcfa(balances.collected)} emphasis />
        <StatTile label="Attendu à date" value={formatFcfa(balances.expectedToDate)} />
        <StatTile label="En retard" value={formatFcfa(balances.overdueAmount)} hint={`${balances.overdueCount} échéance(s)`} />
        <StatTile label="Reste à régler" value={formatFcfa(balances.remaining)} hint={`sur ${formatFcfa(balances.totalPlanned)}`} />
      </div>
      <Panel
        title="Échéancier"
        id="billing"
        headerExtra={
          canRecord && (
            <Button size="sm" icon={Wallet} iconPosition="left" onClick={() => setDialog({ kind: 'pay' })}>
              Encaisser un paiement
            </Button>
          )
        }
      >
        <DataList
          caption="Échéancier"
          rows={billing.installments}
          empty={<p className="text-small text-muted">Aucune échéance.</p>}
          columns={[
            { key: 'label', header: 'Échéance', render: (row) => <span className="font-semibold text-text">{row.label}</span> },
            { key: 'due', header: 'Date prévue', render: (row) => <span className="text-muted tabular">{formatDateShort(row.due)}</span> },
            { key: 'amount', header: 'Montant', render: (row) => <span className="tabular">{formatFcfa(row.amount)}</span> },
            { key: 'remaining', header: 'Reste', render: (row) => <span className="tabular">{formatFcfa(row.remaining)}</span> },
            {
              key: 'status',
              header: 'Statut',
              render: (row) => {
                const item = labelOf(INSTALLMENT_STATUSES, row.status)
                return <StatusPill tone={item.tone}>{item.label}</StatusPill>
              },
            },
          ]}
        />
      </Panel>
      <Panel title="Paiements" id="payments">
        <DataList
          caption="Paiements"
          rows={billing.payments}
          empty={<p className="text-small text-muted">Aucun paiement enregistré.</p>}
          columns={[
            { key: 'date', header: 'Date', render: (row) => <span className="text-muted tabular">{formatDateShort(row.paidOn)}</span> },
            { key: 'amount', header: 'Montant', render: (row) => <span className="font-semibold tabular">{formatFcfa(row.amount)}</span> },
            { key: 'method', header: 'Moyen', render: (row) => <span className="text-muted">{row.method}</span> },
            {
              key: 'receipt',
              header: 'Reçu',
              render: (row) =>
                row.receipt ? (
                  <span className="flex flex-col items-start gap-1.5">
                    <button
                      type="button"
                      onClick={() => download(row.receipt, () => downloadReceipt(row.receipt))}
                      disabled={pending === row.receipt}
                      aria-label={`Télécharger le reçu ${row.receipt} (PDF)`}
                      className={`${LINK} inline-flex items-center gap-1.5 tabular disabled:cursor-wait disabled:opacity-60`}
                    >
                      <FileDown className="size-4" aria-hidden="true" />
                      {row.receipt}
                    </button>
                    {row.status !== 'cancelled' && (
                      <DocumentShare
                        compact
                        label={`Reçu ${row.receipt}`}
                        loadFile={() => receiptFile(row.receipt)}
                        sendEmail={() => emailReceipt(row.receipt)}
                        canEmail={can('payment.record') && Boolean(student.email)}
                        phone={student.phone}
                        shareText={receiptShareText({
                          studentName: student.name,
                          number: row.receipt,
                          amount: row.amount,
                          paidOn: row.paidOn,
                        })}
                      />
                    )}
                  </span>
                ) : (
                  <span className="text-muted">—</span>
                ),
            },
            {
              key: 'status',
              header: 'Statut',
              render: (row) => {
                const item = labelOf(PAYMENT_STATUSES, row.status)
                const refunds = row.refunds.filter((refund) => refund.status !== 'rejected')
                return (
                  <span className="flex flex-col items-start gap-1">
                    <StatusPill tone={item.tone}>{item.label}</StatusPill>
                    {refunds.map((refund) => (
                      <span key={refund.id} className="text-caption text-muted">
                        Remboursement {refund.status === 'requested' ? 'demandé' : 'approuvé'} : {formatFcfa(refund.amount)}
                      </span>
                    ))}
                  </span>
                )
              },
            },
            ...(canCancel
              ? [{ key: 'action', header: <span className="sr-only">Action</span>, mobileLabel: '', render: paymentAction }]
              : []),
          ]}
        />
      </Panel>
      {canRemind && <RemindersPanel enrollmentId={enrollmentId} version={remindersVersion} onAdd={() => setDialog({ kind: 'reminder' })} />}

      {dialog?.kind === 'cancel' && (
        <ReasonDialog
          title="Annuler le paiement ?"
          description={`${dialog.payment.reference} · ${formatFcfa(dialog.payment.amount)} le ${formatDateShort(dialog.payment.paidOn)}`}
          intro="Le jour de la saisie, l’annulation est immédiate. Ensuite, elle est soumise à l’approbation de l’administration. Le reçu reste consultable avec la mention « Annulé »."
          confirmLabel="Annuler le paiement"
          onClose={close}
          onConfirm={async (reason) => {
            const { requested } = await cancelPayment(dialog.payment.id, reason)
            done(requested ? 'Demande d’annulation envoyée à l’administration.' : 'Paiement annulé : le reçu porte la mention « Annulé ».')
          }}
        />
      )}
      {dialog?.kind === 'pay' && (
        <LivePaymentDialog
          item={{ ...nextOpen, enrollmentId, student: { fullName: student.name } }}
          onClose={close}
          onRecorded={() => {
            setDialog(null)
            onChanged()
          }}
        />
      )}
      {dialog?.kind === 'refund' && (
        <RefundDialog
          payment={dialog.payment}
          onClose={close}
          onDone={() => done('Demande de remboursement envoyée à l’administration.')}
        />
      )}
      {dialog?.kind === 'reminder' && (
        <ReminderDialog
          enrollmentId={enrollmentId}
          installments={billing.installments}
          onClose={close}
          onDone={() => {
            setDialog(null)
            setRemindersVersion((value) => value + 1)
            notify('Relance enregistrée.')
          }}
        />
      )}
    </div>
  )
}

const LINK = 'rounded-sm text-small font-semibold text-blue-600 hover:text-blue-800'

/** Relances de paiement de l'inscription, les plus récentes d'abord. */
function RemindersPanel({ enrollmentId, version, onAdd }) {
  const query = useAsync(() => getReminders(enrollmentId), `reminders:${enrollmentId}:${version}`)
  return (
    <Panel
      title="Relances"
      id="reminders"
      headerExtra={
        <Button size="sm" variant="secondary" icon={BellRing} iconPosition="left" onClick={onAdd}>
          Enregistrer une relance
        </Button>
      }
    >
      <ListLoad query={query} rows={2}>
        {(items) =>
          items.length === 0 ? (
            <p className="text-small text-muted">Aucune relance enregistrée.</p>
          ) : (
            <ul className="flex flex-col divide-y divide-line">
              {items.map((item) => (
                <li key={item.id} className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0">
                  <p className="text-small font-semibold text-text">{item.outcome}</p>
                  <p className="text-caption text-muted">
                    {[
                      formatDateShort(item.occurredAt),
                      CHANNEL_LABELS[item.channel] ?? item.channel,
                      item.author ?? (item.kind !== 'manual' ? 'Envoi automatique' : null),
                      item.nextFollowUpAt && `prochaine relance le ${formatDateShort(item.nextFollowUpAt)}`,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                  {item.note && <p className="text-caption text-text">{item.note}</p>}
                </li>
              ))}
            </ul>
          )
        }
      </ListLoad>
    </Panel>
  )
}

const CHANNEL_LABELS = Object.fromEntries(CONTACT_CHANNELS.map((item) => [item.value, item.label]))

function FollowUpTab({ alerts }) {
  if (!alerts.length) {
    return (
      <Panel>
        <PanelEmpty icon={CircleCheckBig}>Aucune alerte de suivi pour cet apprenant.</PanelEmpty>
      </Panel>
    )
  }
  return (
    <Panel title="Alertes de suivi" action={{ label: 'Ouvrir le suivi', to: SPACE_ROUTES.team.followUp }} id="alerts">
      <ul className="flex flex-col divide-y divide-line">
        {alerts.map((alert) => {
          const state = labelOf(ALERT_STATES, alert.state)
          const signals = [...new Set(alert.facts.flatMap((fact) => (fact.signals.length ? fact.signals : [fact.label])))]
          return (
            <li key={alert.id} className="flex flex-col gap-2 py-4 first:pt-0 last:pb-0">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <StatusPill tone={state.tone}>{state.label}</StatusPill>
                <span className="text-caption text-muted">
                  {[
                    alert.cohortLabel,
                    `ouverte ${formatRelativeDay(alert.openedAt).toLowerCase()}`,
                    alert.owner && `suivie par ${alert.owner}`,
                    alert.closedAt && `clôturée le ${formatDateShort(alert.closedAt)}`,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              </div>
              <p className="text-small text-text">{signals.join(' · ')}</p>
            </li>
          )
        })}
      </ul>
    </Panel>
  )
}

import { BadgeCheck, Check, FileDown, Minus } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { DataList } from '@/components/app/DataList'
import { DocumentShare } from '@/components/app/DocumentShare'
import { Dialog } from '@/components/app/Dialog'
import { FilterTabs } from '@/components/app/FilterTabs'
import { useNotify } from '@/components/app/notifyContext'
import { Panel } from '@/components/app/Panel'
import { ReadOnlyNote } from '@/components/app/ReadOnlyNote'
import { SpaceHeader } from '@/components/app/SpaceHeader'
import { StatusPill } from '@/components/app/StatusPill'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { TextAreaField, TextField } from '@/components/ui/form/Inputs'
import { ROUTES } from '@/config/routes'
import { ELIGIBILITY_STATES, labelOf } from '@/config/statusLabels'
import { formatDateShort } from '@/demo/time'
import { useAsync } from '@/hooks/useAsync'
import { useDownload } from '@/hooks/useDownload'
import {
  CERTIFICATE_KINDS,
  certificateFile,
  downloadCertificate,
  emailCertificate,
  getCohorts,
  getEligibility,
  issueCertificate,
} from '@/services/teamService'
import { formatFcfa } from '@/utils/format'
import { certificateShareText } from '@/utils/share'
import { cn } from '@/utils/cn'
import { SpaceLoad } from '../SpaceLoad'
import { useStaffAccess } from './teamHooks'
import { ActionError, ListLoad } from './teamLive'

export function CertificatesHeader() {
  return <SpaceHeader title="Fin de parcours et attestations" />
}

export function Criterion({ ok, children }) {
  const Icon = ok ? Check : Minus
  return (
    <span className="inline-flex items-start gap-1.5">
      <Icon className={ok ? 'mt-0.5 size-4 shrink-0 text-success' : 'mt-0.5 size-4 shrink-0 text-subtle'} aria-hidden="true" />
      <span className={ok ? 'text-text' : 'text-muted'}>{children}</span>
      <span className="sr-only">{ok ? '(critère rempli)' : '(critère non rempli)'}</span>
    </span>
  )
}

export function LiveCertificatesPage() {
  const { can } = useStaffAccess()
  const cohorts = useAsync(getCohorts, 'team:cohorts')
  return (
    <div className="flex flex-col gap-6">
      <CertificatesHeader />
      {!can('certificate.validate') && (
        <ReadOnlyNote>Consultation seule : la validation des attestations relève du responsable pédagogique.</ReadOnlyNote>
      )}
      <SpaceLoad query={cohorts}>
        {(list) =>
          list.length === 0 ? (
            <Panel>
              <p className="text-small text-muted">Aucune session enregistrée pour l’instant.</p>
            </Panel>
          ) : (
            <CohortEligibility cohorts={list} canValidate={can('certificate.validate')} canDownload={can('certificate.download')} />
          )
        }
      </SpaceLoad>
      <p className="text-small text-muted">
        Les critères sont ceux de la formation, vérifiés par la plateforme à chaque consultation. Les références délivrées se contrôlent sur
        la page{' '}
        <Link to={ROUTES.certificateVerification} className="font-semibold text-blue-600 underline-offset-2 hover:underline">
          Vérifier une attestation
        </Link>
        .
      </p>
    </div>
  )
}

function CohortEligibility({ cohorts, canValidate, canDownload }) {
  const notify = useNotify()
  const { download, pending } = useDownload()
  const [cohortId, setCohortId] = useState(String(cohorts[0].id))
  const [version, setVersion] = useState(0)
  const [issuing, setIssuing] = useState(null)
  const cohort = cohorts.find((item) => String(item.id) === cohortId)
  const query = useAsync(() => getEligibility(cohortId), `eligibility:${cohortId}:${version}`)

  return (
    <>
      {cohorts.length > 1 && (
        <FilterTabs
          label="Session"
          value={cohortId}
          onChange={setCohortId}
          options={cohorts.map((item) => ({ id: String(item.id), label: item.label }))}
        />
      )}
      <ListLoad query={query}>
        {(data) => {
          const toValidate = data.rows.filter((row) => row.state === 'eligible').length
          return (
            <Panel
              title={`${data.course.title} · ${cohort.label}`}
              description={`${data.documentLabel} · ${toValidate} à valider`}
              flush
              id="certificates"
            >
              <DataList
                caption="Éligibilité aux attestations"
                inset
                rows={data.rows}
                rowKey={(row) => row.enrollmentId}
                empty={<p className="p-6 text-small text-muted">Aucun apprenant concerné dans cette session.</p>}
                columns={[
                  {
                    key: 'learner',
                    header: 'Apprenant',
                    render: (row) => <span className="font-semibold text-text">{row.student.fullName}</span>,
                  },
                  {
                    key: 'criteria',
                    header: 'Critères',
                    render: (row) => (
                      <ul className="flex flex-col gap-1 text-small">
                        {row.criteria.map((criterion) => (
                          <li key={criterion.code}>
                            <Criterion ok={criterion.met}>{criterion.detail || criterion.label}</Criterion>
                          </li>
                        ))}
                        {row.paymentSettled !== null && (
                          <li>
                            <Criterion ok={row.paymentSettled}>
                              {row.paymentSettled
                                ? 'Frais de formation soldés'
                                : row.paymentRemaining !== null
                                  ? `Frais non soldés : reste ${formatFcfa(row.paymentRemaining)} (sans dérogation possible)`
                                  : 'Frais de formation non soldés (sans dérogation possible)'}
                            </Criterion>
                          </li>
                        )}
                      </ul>
                    ),
                  },
                  {
                    key: 'status',
                    header: 'Attestation',
                    render: (row) => {
                      const state = labelOf(ELIGIBILITY_STATES, row.state)
                      return (
                        <span className="flex flex-col gap-0.5">
                          <StatusPill tone={state.tone} className="self-start">
                            {state.label}
                          </StatusPill>
                          {row.certificate && (
                            <span className="text-caption text-muted tabular">
                              {row.certificate.number} · {formatDateShort(row.certificate.issuedAt)}
                            </span>
                          )}
                          {row.certificate && canDownload && (
                            <button
                              type="button"
                              onClick={() => download(row.certificate.number, () => downloadCertificate(row.certificate))}
                              disabled={pending === row.certificate.number}
                              aria-busy={pending === row.certificate.number}
                              className="inline-flex items-center gap-1.5 self-start rounded-sm text-small font-semibold text-blue-600 hover:text-blue-800 disabled:cursor-wait disabled:opacity-60"
                            >
                              <FileDown className="size-4" aria-hidden="true" />
                              Télécharger le PDF
                            </button>
                          )}
                          {row.certificate && canDownload && row.certificate.status === 'issued' && (
                            <DocumentShare
                              compact
                              label={`Attestation ${row.certificate.number}`}
                              loadFile={() => certificateFile(row.certificate)}
                              sendEmail={() => emailCertificate(row.certificate.id)}
                              shareText={certificateShareText({
                                holderName: row.student.fullName,
                                label: row.certificate.documentLabel || data.documentLabel,
                                number: row.certificate.number,
                              })}
                            />
                          )}
                        </span>
                      )
                    },
                  },
                  ...(canValidate
                    ? [
                        {
                          key: 'action',
                          header: <span className="sr-only">Action</span>,
                          mobileLabel: '',
                          render: (row) =>
                            row.canIssue && !row.certificate ? (
                              <Button
                                size="sm"
                                variant={row.allMet || row.participationMet ? 'primary' : 'secondary'}
                                icon={BadgeCheck}
                                iconPosition="left"
                                onClick={() => setIssuing(row)}
                              >
                                {row.allMet || row.participationMet ? 'Délivrer' : 'Délivrer par dérogation'}
                              </Button>
                            ) : null,
                        },
                      ]
                    : []),
                ]}
              />
            </Panel>
          )
        }}
      </ListLoad>

      {issuing && (
        <IssueDialog
          key={issuing.enrollmentId}
          row={issuing}
          cohortLabel={cohort.label}
          onClose={() => setIssuing(null)}
          onIssued={(certificate) => {
            setIssuing(null)
            setVersion((value) => value + 1)
            notify(
              `Attestation ${certificate.number} délivrée à ${issuing.student.fullName}. Elle part par e-mail si l’envoi automatique est activé (Paramètres).`,
            )
          }}
        />
      )}
    </>
  )
}

/** Critères de l'attestation de participation : affichage seulement, le serveur applique la règle. */
const PARTICIPATION_CODES = ['attendance', 'program']

/**
 * Délivrance : décision explicite et tracée. Le responsable choisit le modèle (réussite ou
 * participation) ; un critère non rempli de ce modèle exige un motif de dérogation.
 */
function IssueDialog({ row, cohortLabel, onClose, onIssued }) {
  const [kind, setKind] = useState(row.allMet || !row.participationMet ? 'achievement' : 'participation')
  const [waiver, setWaiver] = useState('')
  const [mention, setMention] = useState('')
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [failure, setFailure] = useState(null)
  const participation = kind === 'participation'
  const criteria = participation ? row.criteria.filter((item) => PARTICIPATION_CODES.includes(item.code)) : row.criteria
  const unmet = criteria.filter((criterion) => !criterion.met)
  const waiverRequired = participation ? !row.participationMet : !row.allMet

  const submit = async (event) => {
    event.preventDefault()
    if (waiverRequired && waiver.trim().length < 10) {
      setErrors({ waiver: 'Motivez la dérogation en une ou deux phrases.' })
      return
    }
    setErrors({})
    setSaving(true)
    setFailure(null)
    try {
      onIssued(await issueCertificate({ enrollment: row.enrollmentId, kind, waiverReason: waiver.trim(), mention: mention.trim() }))
    } catch (error) {
      setFailure(error)
      setSaving(false)
    }
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title="Délivrer l’attestation ?"
      description={`${row.student.fullName} · ${cohortLabel}`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Annuler
          </Button>
          <Button type="submit" form="issue-form" icon={BadgeCheck} iconPosition="left" disabled={saving}>
            {saving ? 'Délivrance…' : 'Délivrer'}
          </Button>
        </>
      }
    >
      <form id="issue-form" noValidate onSubmit={submit} className="flex flex-col gap-5">
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-small font-semibold text-ink">Modèle</legend>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {CERTIFICATE_KINDS.map((item) => {
              const met = item.value === 'participation' ? row.participationMet : row.allMet
              return (
                <label
                  key={item.value}
                  className={cn(
                    'flex cursor-pointer flex-col gap-1 rounded-lg border p-3 transition-colors',
                    kind === item.value ? 'border-blue-600 bg-blue-100' : 'border-line hover:border-blue-200',
                  )}
                >
                  <span className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="certificate-kind"
                      value={item.value}
                      checked={kind === item.value}
                      onChange={() => setKind(item.value)}
                      className="size-4 accent-blue-800"
                    />
                    <span className="text-small font-semibold text-ink">{item.label}</span>
                  </span>
                  <span className="pl-6 text-caption text-muted">{item.hint}</span>
                  <span className={cn('pl-6 text-caption font-semibold', met ? 'text-success' : 'text-warning')}>
                    {met ? 'Critères remplis' : 'Critères non remplis'}
                  </span>
                </label>
              )
            })}
          </div>
        </fieldset>
        {waiverRequired && (
          <>
            <Alert tone="warning" title="Critères non remplis">
              {unmet.map((criterion) => criterion.detail || criterion.label).join(' ')}
            </Alert>
            <TextAreaField
              label="Motif de la dérogation"
              required
              rows={3}
              value={waiver}
              onChange={(event) => setWaiver(event.target.value)}
              error={errors.waiver}
            />
          </>
        )}
        {!participation && (
          <TextField
            label="Mention"
            value={mention}
            onChange={(event) => setMention(event.target.value)}
            maxLength={120}
            hint="Facultatif : résultat ou mention, si la formation en prévoit."
          />
        )}
        <p className="text-caption text-muted">L’apprenant retrouve son attestation dans son espace. Décision tracée à votre nom.</p>
        <ActionError error={failure} />
      </form>
    </Dialog>
  )
}

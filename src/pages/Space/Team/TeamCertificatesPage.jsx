import { BadgeCheck, Check, Minus } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { DataList } from '@/components/app/DataList'
import { Dialog } from '@/components/app/Dialog'
import { formatPercent } from '@/components/app/format'
import { Panel } from '@/components/app/Panel'
import { ReadOnlyNote } from '@/components/app/ReadOnlyNote'
import { StatusPill } from '@/components/app/StatusPill'
import { Button } from '@/components/ui/Button'
import { env } from '@/config/env'
import { ROUTES } from '@/config/routes'
import { courseOf, learnerById, promotionById, sessionOf } from '@/demo/selectors'
import { formatDateShort } from '@/demo/time'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { CertificatesHeader, LiveCertificatesPage } from './TeamCertificatesLive'
import { useTeamSpace } from './useTeamSpace'

/** Seuil d'assiduité retenu pour l'exemple : à fixer par l'académie. */
const ATTENDANCE_THRESHOLD = 0.8

const CERTIFICATE_STATES = {
  delivree: { label: 'Délivrée', tone: 'success' },
  eligible: { label: 'À valider', tone: 'accent' },
  incomplet: { label: 'Évaluation manquante', tone: 'warning' },
  interrompu: { label: 'Parcours interrompu', tone: 'neutral' },
}

function Criterion({ ok, children }) {
  const Icon = ok ? Check : Minus
  return (
    <span className="inline-flex items-center gap-1.5 tabular">
      <Icon className={ok ? 'size-4 text-success' : 'size-4 text-subtle'} aria-hidden="true" />
      <span className={ok ? 'text-text' : 'text-muted'}>{children}</span>
      <span className="sr-only">{ok ? '(critère rempli)' : '(critère non rempli)'}</span>
    </span>
  )
}

export default function TeamCertificatesPage() {
  useDocumentMeta({ title: 'Attestations · Espace équipe' })
  return env.liveSpaces ? <LiveCertificatesPage /> : <DemoCertificatesPage />
}

/** Prototype : critères et attestations de démonstration (seuil d'exemple). */
function DemoCertificatesPage() {
  const { state, dispatch, notify, member, can } = useTeamSpace()
  const [confirming, setConfirming] = useState(null)
  const canValidate = can('certificate.validate')
  const promotion = promotionById('dw-a')
  const session = sessionOf(promotion)
  const toValidate = state.certificates.filter((item) => item.status === 'eligible').length

  const validate = () => {
    dispatch({ type: 'certificate/validate', learnerId: confirming.learnerId, by: member.id })
    notify(`Attestation délivrée à ${learnerById(confirming.learnerId).name}.`)
    setConfirming(null)
  }

  return (
    <div className="flex flex-col gap-6">
      <CertificatesHeader />
      {!canValidate && <ReadOnlyNote>Consultation seule : la validation des attestations relève du responsable pédagogique.</ReadOnlyNote>}

      <Panel
        title={`${courseOf(promotion).title} · ${promotion.short}`}
        description={`Session clôturée le ${formatDateShort(session.end)} · ${toValidate} attestation${toValidate > 1 ? 's' : ''} à valider`}
        flush
        id="certificates"
      >
        <DataList
          caption="Éligibilité aux attestations"
          inset
          rows={state.certificates}
          rowKey={(row) => row.learnerId}
          columns={[
            {
              key: 'learner',
              header: 'Apprenant',
              render: (row) => <span className="font-semibold text-text">{learnerById(row.learnerId).name}</span>,
            },
            {
              key: 'attendance',
              header: 'Assiduité',
              render: (row) => <Criterion ok={row.attendanceRate >= ATTENDANCE_THRESHOLD}>{formatPercent(row.attendanceRate)}</Criterion>,
            },
            {
              key: 'evaluations',
              header: 'Évaluations',
              render: (row) => (
                <Criterion ok={row.evaluationsDone === row.evaluationsTotal}>
                  {row.evaluationsDone}/{row.evaluationsTotal}
                </Criterion>
              ),
            },
            {
              key: 'program',
              header: 'Programme',
              render: (row) => <Criterion ok={row.programDone}>{row.programDone ? 'Suivi' : 'Interrompu'}</Criterion>,
            },
            {
              key: 'status',
              header: 'Attestation',
              render: (row) =>
                row.status === 'delivree' ? (
                  <span className="flex flex-col gap-0.5">
                    <StatusPill tone="success" className="self-start">
                      Délivrée
                    </StatusPill>
                    <span className="text-caption text-muted tabular">{row.reference}</span>
                  </span>
                ) : (
                  <StatusPill tone={CERTIFICATE_STATES[row.status].tone}>{CERTIFICATE_STATES[row.status].label}</StatusPill>
                ),
            },
            ...(canValidate
              ? [
                  {
                    key: 'action',
                    header: <span className="sr-only">Action</span>,
                    mobileLabel: '',
                    render: (row) =>
                      row.status === 'eligible' ? (
                        <Button size="sm" icon={BadgeCheck} iconPosition="left" onClick={() => setConfirming(row)}>
                          Valider
                        </Button>
                      ) : null,
                  },
                ]
              : []),
          ]}
        />
      </Panel>

      <p className="text-small text-muted">
        Critères affichés à titre d’exemple : assiduité d’au moins {formatPercent(ATTENDANCE_THRESHOLD)}, toutes les évaluations rendues,
        programme suivi jusqu’au bout. Les références délivrées pourront être contrôlées sur la page{' '}
        <Link to={ROUTES.certificateVerification} className="font-semibold text-blue-600 underline-offset-2 hover:underline">
          Vérifier une attestation
        </Link>{' '}
        une fois le service en ligne.
      </p>

      <Dialog
        open={Boolean(confirming)}
        onClose={() => setConfirming(null)}
        title="Délivrer l’attestation ?"
        description={confirming && `${learnerById(confirming.learnerId).name} · ${promotion.short}`}
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirming(null)}>
              Annuler
            </Button>
            <Button icon={BadgeCheck} iconPosition="left" onClick={validate}>
              Délivrer
            </Button>
          </>
        }
      >
        <p className="text-small text-muted">
          Une référence unique sera attribuée et l’apprenant pourra télécharger son attestation depuis son espace. Cette validation est
          tracée à votre nom.
        </p>
      </Dialog>
    </div>
  )
}

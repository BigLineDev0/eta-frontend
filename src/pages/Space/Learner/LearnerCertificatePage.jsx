import { Award, BadgeCheck, CircleCheck, CircleDashed, CircleSlash, Download, Hourglass, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { formatPercent } from '@/components/app/format'
import { Meter } from '@/components/app/Meter'
import { Panel, PanelEmpty } from '@/components/app/Panel'
import { SpaceHeader } from '@/components/app/SpaceHeader'
import { Button } from '@/components/ui/Button'
import { env } from '@/config/env'
import { ROUTES } from '@/config/routes'
import { assignmentsOf, attendanceRate, programProgress, submissionStatus } from '@/demo/selectors'
import { formatDate } from '@/demo/time'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { useDownload } from '@/hooks/useDownload'
import { formatFcfa } from '@/utils/format'
import { downloadMyCertificate, getMyCertificate } from '@/services/learnerService'
import { cn } from '@/utils/cn'
import { LearnerLoad } from './LearnerLoad'
import { useLearnerQuery } from './useLearnerQuery'
import { useLearnerSpace } from './useLearnerSpace'

/** Seuil d'assiduité affiché à titre d'exemple : les conditions réelles sont définies par formation (ATT-001). */
const EXAMPLE_ATTENDANCE_THRESHOLD = 0.8

export default function LearnerCertificatePage() {
  useDocumentMeta({ title: 'Attestation · Espace apprenant' })
  return env.liveSpaces ? <LiveCertificate /> : <DemoCertificate />
}

/** Prototype : conditions d'exemple calculées sur les données fictives. */
function DemoCertificate() {
  const { state, learner, promotion, session, course } = useLearnerSpace()
  const rate = attendanceRate(state, learner.id)
  const assignments = assignmentsOf(state, promotion.id)
  const done = assignments.filter((assignment) => ['rendu', 'corrige'].includes(submissionStatus(assignment, learner.id).status)).length
  const progress = programProgress(promotion)

  return (
    <CertificateView
      hero={{
        icon: Hourglass,
        title: 'Formation en cours',
        text: `Votre dossier sera examiné à la clôture de la session, prévue le ${formatDate(session.end)}. Vous retrouverez ici votre attestation et son code de vérification.`,
      }}
      courseTitle={course.title}
      conditions={[
        {
          label: 'Présence régulière aux séances',
          detail: `${formatPercent(rate)} d’assiduité (seuil d’exemple : ${formatPercent(EXAMPLE_ATTENDANCE_THRESHOLD)})`,
          ratio: rate,
          met: rate >= EXAMPLE_ATTENDANCE_THRESHOLD,
        },
        {
          label: 'Évaluations réalisées',
          detail: `${done} sur ${assignments.length} à ce jour`,
          ratio: done / assignments.length,
          met: done === assignments.length,
        },
        {
          label: 'Programme suivi jusqu’à son terme',
          detail: `${progress.done} modules sur ${progress.total}`,
          ratio: progress.ratio,
          met: progress.done === progress.total,
        },
      ]}
      validation={{ done: false, text: 'À la clôture de la session.' }}
    />
  )
}

/** Message principal selon l'état calculé par le serveur. */
function heroOf(state, enrollment, certificate) {
  const end = enrollment.session.end
  switch (state) {
    case 'issued':
      return {
        icon: BadgeCheck,
        title: 'Attestation délivrée',
        text: `Délivrée le ${formatDate(certificate.issuedOn)}. Communiquez son numéro et son code à qui veut en vérifier l’authenticité.`,
        certificate,
      }
    case 'revoked':
      return {
        icon: CircleSlash,
        title: 'Attestation révoquée',
        text: 'Cette attestation n’est plus valable. Contactez l’académie pour en connaître la raison.',
        certificate,
      }
    case 'eligible':
      return {
        icon: ShieldCheck,
        title: 'Conditions remplies',
        text: 'Votre dossier remplit les conditions de délivrance. L’attestation sera délivrée après validation par l’académie.',
      }
    case 'payment_due':
      return {
        icon: Hourglass,
        title: 'Frais de formation à solder',
        text: 'Vos résultats remplissent les conditions. L’attestation sera délivrée une fois tout votre échéancier réglé (rubrique « Paiements »).',
      }
    case 'interrupted':
      return {
        icon: CircleSlash,
        title: 'Parcours interrompu',
        text: 'Votre inscription a pris fin avant le terme de la formation. Contactez l’académie pour connaître les suites possibles.',
      }
    default:
      return {
        icon: Hourglass,
        title: 'Formation en cours',
        text: `${end ? `Votre dossier sera examiné à la fin de la formation, prévue le ${formatDate(end)}. ` : ''}Vous retrouverez ici votre attestation et son code de vérification.`,
      }
  }
}

/** Espace réel : conditions et état calculés par le serveur (critères de la formation) ; PDF si délivrée. */
function LiveCertificate() {
  const query = useLearnerQuery('certificate', async (enrollment) => ({ status: await getMyCertificate(enrollment) }))
  const { download, pending } = useDownload()
  return (
    <LearnerLoad query={query}>
      {({ enrollment, status }) => {
        const state = status?.state ?? 'incomplete'
        const number = status?.certificate?.number
        return (
          <CertificateView
            hero={heroOf(state, enrollment, status?.certificate)}
            download={
              state === 'issued' && number
                ? { onClick: () => download(number, () => downloadMyCertificate(number)), pending: pending === number }
                : null
            }
            courseTitle={enrollment.course.title}
            conditions={[
              ...(status?.criteria ?? []).map((criterion) => ({
                label: criterion.label,
                detail: criterion.detail,
                missing: criterion.missing.map((item) => item.title),
                ratio: criterion.ratio,
                met: criterion.met,
              })),
              // Condition administrative (23/12/2026) : tout l'échéancier soldé, sans dérogation.
              ...(status && status.paymentSettled !== null && status.paymentSettled !== undefined
                ? [
                    {
                      label: 'Frais de formation soldés',
                      detail: status.paymentSettled
                        ? 'Échéancier entièrement réglé.'
                        : `Reste ${formatFcfa(status.paymentRemaining ?? 0)} à régler.`,
                      missing: [],
                      ratio: status.paymentSettled ? 1 : 0,
                      met: status.paymentSettled,
                    },
                  ]
                : []),
            ]}
            validation={
              state === 'issued' || state === 'revoked'
                ? { done: true, text: `Attestation délivrée le ${formatDate(status.certificate.issuedOn)}.` }
                : { done: false, text: 'Après vérification des conditions, à la fin de la formation.' }
            }
          />
        )
      }}
    </LearnerLoad>
  )
}

/** `download` : { onClick, pending } quand le PDF de l'attestation est disponible (attestation valide). */
function CertificateView({ hero, courseTitle, conditions, validation, download = null }) {
  const HeroIcon = hero.icon
  const { certificate } = hero
  return (
    <div className="flex flex-col gap-8">
      <SpaceHeader title="Mon attestation de formation" />

      <section className="flex flex-col gap-5 rounded-xl border border-line bg-white p-5 md:flex-row md:items-start md:p-6">
        <span className="grid size-12 shrink-0 place-items-center rounded-lg bg-blue-100 text-blue-800">
          <HeroIcon className="size-6" aria-hidden="true" />
        </span>
        <div className="flex min-w-0 flex-col gap-1.5">
          <h2 className="text-h4 font-semibold text-blue-800">{hero.title}</h2>
          <p className="max-w-[64ch] text-small text-muted">{hero.text}</p>
          {certificate && (
            <dl className="mt-3 grid grid-cols-1 gap-x-8 gap-y-2 text-small sm:grid-cols-[auto_auto] sm:justify-start">
              <div className="flex flex-col">
                <dt className="text-caption text-muted">Numéro</dt>
                <dd className="font-semibold tabular">{certificate.number}</dd>
              </div>
              <div className="flex flex-col">
                <dt className="text-caption text-muted">Code de vérification</dt>
                <dd className="font-semibold tracking-[0.08em] tabular">{certificate.verificationCode}</dd>
              </div>
            </dl>
          )}
          {certificate && (
            <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-3">
              {download && (
                <Button
                  variant="secondary"
                  size="sm"
                  icon={Download}
                  iconPosition="left"
                  loading={download.pending}
                  disabled={download.pending}
                  onClick={download.onClick}
                >
                  Télécharger l’attestation (PDF)
                </Button>
              )}
              <Link
                to={`${ROUTES.certificateVerification}?code=${encodeURIComponent(certificate.verificationCode)}`}
                className="text-small font-semibold text-blue-600 hover:text-blue-800"
              >
                Voir la page de vérification publique
              </Link>
            </div>
          )}
        </div>
      </section>

      <Panel title="Où en êtes-vous ?" description={`Conditions de délivrance pour ${courseTitle}.`} id="conditions">
        <ul className="flex flex-col divide-y divide-line">
          {conditions.length === 0 && (
            <li className="pb-4">
              <PanelEmpty>Aucune condition particulière n’est fixée pour cette formation.</PanelEmpty>
            </li>
          )}
          {conditions.map((condition) => (
            <li
              key={condition.label}
              className="grid grid-cols-1 gap-3 py-4 first:pt-0 last:pb-0 md:grid-cols-[minmax(0,1fr)_220px] md:items-center md:gap-8"
            >
              <div className="flex gap-3">
                {condition.met ? (
                  <CircleCheck className="mt-0.5 size-5 shrink-0 text-success" aria-hidden="true" />
                ) : (
                  <CircleDashed className="mt-0.5 size-5 shrink-0 text-orange-500" aria-hidden="true" />
                )}
                <div className="flex flex-col">
                  <p className="text-small font-semibold text-text">
                    {condition.label}
                    <span className="sr-only">{condition.met ? ' : condition remplie' : ' : en cours'}</span>
                  </p>
                  <p className="text-caption text-muted">{condition.detail}</p>
                  {condition.missing?.length > 0 && (
                    <p className="text-caption text-muted">Reste à rendre : {condition.missing.join(', ')}.</p>
                  )}
                </div>
              </div>
              <Meter value={condition.ratio} label={condition.label} thresholds={{ warning: 0, danger: 0 }} size="sm" />
            </li>
          ))}
          <li className="flex gap-3 py-4 last:pb-0">
            <Award className={cn('mt-0.5 size-5 shrink-0', validation.done ? 'text-success' : 'text-disabled')} aria-hidden="true" />
            <div className="flex flex-col">
              <p className="text-small font-semibold text-text">Validation par l’académie</p>
              <p className="text-caption text-muted">{validation.text}</p>
            </div>
          </li>
        </ul>
      </Panel>
    </div>
  )
}

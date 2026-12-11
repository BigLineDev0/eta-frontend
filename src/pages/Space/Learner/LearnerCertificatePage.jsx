import { Award, CircleCheck, CircleDashed, Hourglass } from 'lucide-react'
import { formatPercent } from '@/components/app/format'
import { Meter } from '@/components/app/Meter'
import { Panel } from '@/components/app/Panel'
import { SpaceHeader } from '@/components/app/SpaceHeader'
import { assignmentsOf, attendanceRate, programProgress, submissionStatus } from '@/demo/selectors'
import { formatDate } from '@/demo/time'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { cn } from '@/utils/cn'
import { useLearnerSpace } from './useLearnerSpace'

/** Seuil d'assiduité affiché à titre d'exemple : les conditions réelles sont définies par formation (ATT-001). */
const EXAMPLE_ATTENDANCE_THRESHOLD = 0.8

export default function LearnerCertificatePage() {
  useDocumentMeta({ title: 'Attestation · Espace apprenant' })
  const { state, learner, promotion, session, course } = useLearnerSpace()
  const rate = attendanceRate(state, learner.id)
  const assignments = assignmentsOf(state, promotion.id)
  const done = assignments.filter((assignment) => ['rendu', 'corrige'].includes(submissionStatus(assignment, learner.id).status)).length
  const progress = programProgress(promotion)

  const conditions = [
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
  ]

  return (
    <div className="flex flex-col gap-8">
      <SpaceHeader
        eyebrow="Attestation"
        title="Mon attestation de formation"
        description="Elle est délivrée à la fin de la formation, après vérification des conditions et validation par l’académie."
      />

      <section className="on-dark flex flex-col gap-6 rounded-xl bg-blue-900 p-6 text-white md:flex-row md:items-center md:p-8">
        <span className="grid size-16 shrink-0 place-items-center rounded-xl border border-white/15 bg-white/10 text-orange-400">
          <Hourglass className="size-7" aria-hidden="true" />
        </span>
        <div className="flex flex-col gap-1.5">
          <h2 className="text-h3 font-semibold">Formation en cours</h2>
          <p className="max-w-[64ch] text-body text-blue-100">
            Votre dossier sera examiné à la clôture de la promotion, prévue le {formatDate(session.end)}. Vous retrouverez ici votre
            attestation et son code de vérification.
          </p>
        </div>
      </section>

      <Panel title="Où en êtes-vous ?" description={`Conditions de délivrance pour ${course.title}.`} id="conditions">
        <ul className="flex flex-col divide-y divide-line">
          {conditions.map((condition) => (
            <li
              key={condition.label}
              className="grid gap-3 py-4 first:pt-0 last:pb-0 md:grid-cols-[minmax(0,1fr)_220px] md:items-center md:gap-8"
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
                </div>
              </div>
              <Meter value={condition.ratio} label={condition.label} thresholds={{ warning: 0, danger: 0 }} size="sm" />
            </li>
          ))}
          <li className="flex gap-3 py-4 last:pb-0">
            <Award className={cn('mt-0.5 size-5 shrink-0 text-disabled')} aria-hidden="true" />
            <div className="flex flex-col">
              <p className="text-small font-semibold text-text">Validation par l’académie</p>
              <p className="text-caption text-muted">À la clôture de la promotion.</p>
            </div>
          </li>
        </ul>
      </Panel>
    </div>
  )
}

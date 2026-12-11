import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { formatGrade, formatPercent } from '@/components/app/format'
import { ModuleTrack } from '@/components/app/ModuleTrack'
import { SpaceHeader } from '@/components/app/SpaceHeader'
import { StatusPill } from '@/components/app/StatusPill'
import { SPACE_ROUTES } from '@/config/routes'
import { learnersOf, programProgress, promotionAttendanceRate, promotionAverage, SESSION_STATES, sessionOf } from '@/demo/selectors'
import { formatDateShort } from '@/demo/time'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { useTrainerSpace } from './useTrainerSpace'

export default function TrainerPromotionsPage() {
  useDocumentMeta({ title: 'Mes promotions · Espace formateur' })
  const { state, promotions } = useTrainerSpace()

  return (
    <div className="flex flex-col gap-8">
      <SpaceHeader
        eyebrow="Mes promotions"
        title="Les groupes qui vous sont confiés"
        description="Vous consultez uniquement les promotions qui vous sont affectées."
      />
      <ul className="grid gap-5 xl:grid-cols-2">
        {promotions.map((promotion) => {
          const session = sessionOf(promotion)
          const status = SESSION_STATES[session.status]
          return (
            <li key={promotion.id}>
              <Link
                to={SPACE_ROUTES.trainer.promotion(promotion.id)}
                className="group flex h-full flex-col gap-6 rounded-xl border border-line bg-white p-6 transition-[border-color,box-shadow,translate] duration-300 ease-out-soft hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-lift md:p-7"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex flex-col gap-1">
                    <h2 className="text-h4 font-semibold text-blue-800">{promotion.name}</h2>
                    <p className="text-caption text-muted tabular">
                      Du {formatDateShort(session.start)} au {formatDateShort(session.end)} · {promotion.room}
                    </p>
                  </div>
                  <StatusPill tone={status.tone}>{status.label}</StatusPill>
                </div>
                <ModuleTrack modules={programProgress(promotion).modules} />
                <dl className="grid grid-cols-3 gap-4 border-t border-line pt-5">
                  {[
                    ['Apprenants', learnersOf(promotion.id).length],
                    ['Assiduité', formatPercent(promotionAttendanceRate(state, promotion.id))],
                    ['Moyenne', formatGrade(promotionAverage(state, promotion.id))],
                  ].map(([label, value]) => (
                    <div key={label} className="flex flex-col gap-1">
                      <dt className="text-caption text-muted">{label}</dt>
                      <dd className="text-h4 font-semibold text-text tabular">{value}</dd>
                    </div>
                  ))}
                </dl>
                <span className="inline-flex items-center gap-1.5 text-small font-semibold text-blue-600 group-hover:text-blue-800">
                  Ouvrir la promotion
                  <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

import { Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { formatGrade, formatPercent } from '@/components/app/format'
import { ModuleTrack } from '@/components/app/ModuleTrack'
import { SpaceHeader } from '@/components/app/SpaceHeader'
import { StatusPill } from '@/components/app/StatusPill'
import { EmptyState } from '@/components/common/StateViews'
import { env } from '@/config/env'
import { SPACE_ROUTES } from '@/config/routes'
import { COHORT_STATUSES, labelOf } from '@/config/statusLabels'
import { learnersOf, programProgress, promotionAttendanceRate, promotionAverage, SESSION_STATES, sessionOf } from '@/demo/selectors'
import { formatDateShort } from '@/demo/time'
import { useAsync } from '@/hooks/useAsync'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { getMyCohorts } from '@/services/trainerService'
import { SpaceLoad } from '../SpaceLoad'
import { useTrainerSpace } from './useTrainerSpace'

export default function TrainerPromotionsPage() {
  useDocumentMeta({ title: 'Mes sessions · Espace formateur' })
  return env.liveSpaces ? <LivePromotions /> : <DemoPromotions />
}

const dates = (start, end) => (start && end ? `Du ${formatDateShort(start)} au ${formatDateShort(end)}` : 'Dates à confirmer')

/** Prototype : données d'exemple. */
function DemoPromotions() {
  const { state, promotions } = useTrainerSpace()
  return (
    <PromotionsView
      promotions={promotions.map((promotion) => {
        const session = sessionOf(promotion)
        return {
          id: promotion.id,
          name: promotion.name,
          meta: `${dates(session.start, session.end)} · ${promotion.room}`,
          status: SESSION_STATES[session.status],
          modules: programProgress(promotion).modules,
          stats: [
            ['Apprenants', learnersOf(promotion.id).length],
            ['Assiduité', formatPercent(promotionAttendanceRate(state, promotion.id))],
            ['Moyenne', formatGrade(promotionAverage(state, promotion.id))],
          ],
        }
      })}
    />
  )
}

/** Espace réel : promotions affectées au formateur, résultats calculés par le serveur. */
function LivePromotions() {
  const query = useAsync(() => getMyCohorts(), 'trainer:cohorts')
  return (
    <SpaceLoad query={query}>
      {(cohorts) => (
        <PromotionsView
          promotions={cohorts.map((cohort) => ({
            id: cohort.id,
            name: cohort.name,
            meta: `${dates(cohort.session.start, cohort.session.end)} · ${cohort.room}`,
            status: labelOf(COHORT_STATUSES, cohort.status),
            modules: cohort.modules,
            stats: [
              ['Apprenants', cohort.studentsCount],
              ['Travaux rendus', formatPercent(cohort.results.completionRate)],
              ['Moyenne', formatGrade(cohort.results.average)],
            ],
          }))}
        />
      )}
    </SpaceLoad>
  )
}

function PromotionsView({ promotions }) {
  return (
    <div className="flex flex-col gap-8">
      <SpaceHeader title="Mes sessions" />
      {promotions.length === 0 ? (
        <EmptyState
          icon={Users}
          title="Aucune session affectée"
          description="Les sessions apparaissent ici dès que l’équipe pédagogique vous les confie."
        />
      ) : (
        <ul className="grid grid-cols-1 gap-5 xl:grid-cols-2">
          {promotions.map((promotion) => (
            <li key={promotion.id}>
              <Link
                to={SPACE_ROUTES.trainer.promotion(promotion.id)}
                className="group flex h-full flex-col gap-6 rounded-xl border border-line bg-white p-6 transition-colors hover:border-blue-600"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex flex-col gap-1">
                    <h2 className="text-h4 font-semibold text-blue-800">{promotion.name}</h2>
                    <p className="text-caption text-muted tabular">{promotion.meta}</p>
                  </div>
                  <StatusPill tone={promotion.status.tone}>{promotion.status.label}</StatusPill>
                </div>
                {promotion.modules.length > 0 && <ModuleTrack modules={promotion.modules} />}
                <dl className="grid grid-cols-3 gap-4 border-t border-line pt-5">
                  {promotion.stats.map(([label, value]) => (
                    <div key={label} className="flex flex-col gap-1">
                      <dt className="text-caption text-muted">{label}</dt>
                      <dd className="text-h4 font-semibold text-text tabular">{value}</dd>
                    </div>
                  ))}
                </dl>
                <span className="text-small font-semibold text-blue-600 group-hover:text-blue-800">Ouvrir la session</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

import { env } from '@/config/env'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import PendingScreen from '../PendingScreen'
import { PlanningBoard } from '../Trainer/PlanningBoard'
import { useStaffAccess } from './teamHooks'

/** Planning de toutes les promotions (espace réel) ; la planification demande le droit `seance.edit`. */
export default function TeamPlanningPage() {
  useDocumentMeta({ title: 'Planning · Espace équipe' })
  return env.liveSpaces ? <LivePlanning /> : <PendingScreen space="team" title="Planning" />
}

function LivePlanning() {
  const { can } = useStaffAccess()
  return <PlanningBoard title="Planning" canPlan={can('seance.edit')} cohortFilter />
}

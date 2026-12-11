import { useDemo } from '@/demo/demoContext'
import { STAFF } from '@/demo/fixtures'
import { can } from '@/demo/profiles'

/** Contexte d'un membre de l'équipe : rôle (pédagogie, finances, direction) et droits d'action. */
export function useTeamSpace() {
  const demo = useDemo()
  const member = STAFF.find((person) => person.id === demo.profile.personId)
  return { ...demo, member, role: demo.profile.role, can: (action) => can(demo.profile, action) }
}

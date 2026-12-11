import { LazyMotion, MotionConfig } from 'framer-motion'
import { RouterProvider } from 'react-router-dom'
import { router } from './router'

const loadMotionFeatures = () => import('@/animations/motionFeatures').then((module) => module.default)

/**
 * Racine de l'application.
 * - LazyMotion : les fonctionnalités d'animation sont chargées en différé (bundle initial plus léger) ;
 *   les composants `m.*` s'affichent immédiatement puis s'animent dès leur chargement.
 * - reducedMotion="user" : respecte le réglage « réduire les animations » du système.
 */
export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <LazyMotion features={loadMotionFeatures} strict>
        <RouterProvider router={router} />
      </LazyMotion>
    </MotionConfig>
  )
}

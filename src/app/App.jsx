import { LazyMotion, MotionConfig } from 'framer-motion'
import { RouterProvider } from 'react-router-dom'
import { AuthProvider } from '@/auth/AuthProvider'
import { env } from '@/config/env'
import { router } from './router'

const loadMotionFeatures = () => import('@/animations/motionFeatures').then((module) => module.default)

/**
 * Racine de l'application.
 * - LazyMotion : les fonctionnalités d'animation sont chargées en différé (bundle initial plus léger) ;
 *   les composants `m.*` s'affichent immédiatement puis s'animent dès leur chargement.
 * - reducedMotion="user" : respecte le réglage « réduire les animations » du système.
 * - AuthProvider : session réelle, seulement quand le site utilise l'API (VITE_USE_MOCK_DATA=false).
 */
export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <LazyMotion features={loadMotionFeatures} strict>
        {env.liveSpaces ? (
          <AuthProvider>
            <RouterProvider router={router} />
          </AuthProvider>
        ) : (
          <RouterProvider router={router} />
        )}
      </LazyMotion>
    </MotionConfig>
  )
}

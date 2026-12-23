import { ArrowRight, MessageCircle } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { Media } from '@/components/ui/Media'
import { preRegistrationFor, ROUTES } from '@/config/routes'
import { getModeLabel } from '@/services/courseService'
import { formatFcfa } from '@/utils/format'

function Row({ label, children }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-line py-3 last:border-0">
      <dt className="text-small text-muted">{label}</dt>
      <dd className="text-right text-small font-semibold text-text">{children}</dd>
    </div>
  )
}

/**
 * Encadré latéral collant : visuel, informations pratiques, conditions, actions.
 * Tarifs : affichés lorsqu'ils existent, sinon communiqués sur demande (WEB-007).
 */
export function CourseAside({ course }) {
  const { pricing } = course

  return (
    <aside aria-label="Informations pratiques" className="flex flex-col gap-6 lg:sticky lg:top-28">
      <div className="overflow-hidden rounded-lg border border-line bg-white shadow-md">
        <Media image={course.image} ratio="16/10" compact />
        <div className="flex flex-col gap-5 p-6">
          <dl>
            {course.code && <Row label="Référence">{course.code}</Row>}
            {course.formatLabel && <Row label="Format">{course.formatLabel}</Row>}
            <Row label="Durée indicative">
              {course.duration ?? 'Selon vos besoins'}
              {course.duration && course.hours ? ` · ${course.hours} h` : ''}
            </Row>
            <Row label="Modalités">{course.deliveryModes.map(getModeLabel).join(', ')}</Row>
            {course.level && <Row label="Niveau">{course.level}</Row>}
            <Row label="Prochaine session">
              <Link to={ROUTES.contact} className="text-blue-600 underline underline-offset-2 hover:text-blue-800">
                Nous consulter
              </Link>
            </Row>
          </dl>

          <div className="rounded-lg bg-surface p-4">
            <p className="text-overline font-semibold tracking-[0.12em] text-blue-600 uppercase">Conditions financières</p>
            {pricing ? (
              <>
                <dl className="mt-3 flex flex-col gap-2">
                  <div className="flex items-baseline justify-between gap-3">
                    <dt className="text-small text-muted">Frais d’inscription</dt>
                    <dd className="text-h4 font-bold text-blue-800 tabular">{formatFcfa(pricing.registrationFee)}</dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-3">
                    <dt className="text-small text-muted">Mensualité</dt>
                    <dd className="text-h4 font-bold text-blue-800 tabular">{formatFcfa(pricing.monthlyFee)}</dd>
                  </div>
                </dl>
                <p className="mt-3 text-caption text-muted">Tarifs en vigueur pour les formations professionnelles.</p>
              </>
            ) : (
              <p className="mt-2 text-small text-text">Tarifs communiqués sur demande, selon la formule retenue.</p>
            )}
          </div>

          <div className="flex flex-col gap-3">
            <Button to={preRegistrationFor(course.slug)} size="lg" fullWidth icon={ArrowRight}>
              Se préinscrire
            </Button>
            <Button to={ROUTES.contact} variant="secondary" size="lg" fullWidth icon={MessageCircle} iconPosition="left">
              Poser une question
            </Button>
          </div>
          <p className="text-caption text-muted">
            La préinscription ne vaut pas inscription définitive : l’équipe vous recontacte pour étudier votre demande.
          </p>
        </div>
      </div>
    </aside>
  )
}

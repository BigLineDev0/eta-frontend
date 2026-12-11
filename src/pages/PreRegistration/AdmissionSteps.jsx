import { MessageCircle } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ROUTES } from '@/config/routes'
import { ADMISSION_STEPS } from '@/data/institution'

/** Étapes qui suivent une préinscription (parcours A du cahier des charges). */
export function AdmissionSteps({ title = 'Et ensuite ?' }) {
  return (
    <aside aria-labelledby="admission-steps-title" className="flex flex-col gap-6 lg:sticky lg:top-28">
      <div className="rounded-xl bg-surface p-6 md:p-8">
        <h2 id="admission-steps-title" className="text-h3 font-semibold text-blue-800">
          {title}
        </h2>
        <ol className="mt-6 flex flex-col">
          {ADMISSION_STEPS.map((step, index) => (
            <li key={step.title} className="relative flex gap-4 pb-6 last:pb-0">
              {index < ADMISSION_STEPS.length - 1 && (
                <span aria-hidden="true" className="absolute top-9 bottom-1 left-[17px] w-px bg-line-strong" />
              )}
              <span className="relative grid size-9 shrink-0 place-items-center rounded-full bg-blue-800 text-small font-bold text-white tabular">
                {index + 1}
              </span>
              <div className="flex flex-col gap-1 pt-1.5">
                <p className="text-small font-semibold text-blue-800">{step.title}</p>
                <p className="text-small text-muted">{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
      <div className="flex items-start gap-3 rounded-xl border border-line p-5">
        <MessageCircle className="mt-0.5 size-5 shrink-0 text-blue-600" aria-hidden="true" />
        <p className="text-small text-muted">
          Une question avant de vous lancer ?{' '}
          <Link to={ROUTES.contact} className="font-semibold text-blue-600 underline underline-offset-2 hover:text-blue-800">
            Contactez-nous
          </Link>
          .
        </p>
      </div>
    </aside>
  )
}

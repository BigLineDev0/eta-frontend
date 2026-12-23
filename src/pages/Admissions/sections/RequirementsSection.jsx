import { ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Reveal } from '@/animations/Reveal'
import { Container } from '@/components/ui/Container'
import { SectionHeading } from '@/components/ui/SectionHeading'
import { ROUTES } from '@/config/routes'
import { DELIVERY_MODES } from '@/data/courses'
import { useCourses } from '@/hooks/useCourses'

const modeLabel = (id) => DELIVERY_MODES.find((mode) => mode.id === id)?.label ?? id
const durationOf = (course) => course.duration ?? 'Selon vos besoins'

const COLUMNS = [
  { key: 'level', label: 'Niveau', value: (course) => course.level },
  { key: 'duration', label: 'Durée', value: durationOf },
  { key: 'modes', label: 'Modalités', value: (course) => course.deliveryModes.map(modeLabel).join(', ') },
  { key: 'prerequisite', label: 'Prérequis', value: (course) => course.prerequisites[0] },
]

/**
 * Comparatif des formations (données du catalogue) : tableau dès 1100 px,
 * fiches empilées en dessous pour rester lisible sans défilement horizontal.
 */
export function RequirementsSection() {
  const { data } = useCourses()
  const courses = data ?? []

  return (
    <section aria-labelledby="requirements-title" className="section-y bg-white">
      <Container>
        <Reveal>
          <SectionHeading
            id="requirements-title"
            eyebrow="Prérequis"
            title="Quelle formation pour quel profil ?"
            description="Niveau attendu, durée et modalités de chaque formation, en un coup d’œil."
          />
        </Reveal>

        <Reveal className="mt-12 hidden overflow-hidden rounded-xl border border-line lg:block">
          <table className="w-full text-left text-small">
            <caption className="sr-only">Niveau, durée, modalités et prérequis de chaque formation</caption>
            <thead className="bg-surface">
              <tr>
                <th scope="col" className="px-6 py-4 font-semibold text-blue-800">
                  Formation
                </th>
                {COLUMNS.map((column) => (
                  <th key={column.key} scope="col" className="px-6 py-4 font-semibold text-blue-800">
                    {column.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {courses.map((course) => (
                <tr key={course.id} className="border-t border-line transition-colors hover:bg-surface/60">
                  <th scope="row" className="px-6 py-5 font-semibold">
                    <Link
                      to={ROUTES.courseDetail(course.slug)}
                      className="group inline-flex items-center gap-1.5 rounded-sm text-text hover:text-blue-600"
                    >
                      {course.title}
                      <ArrowUpRight className="size-4 text-subtle transition-colors group-hover:text-blue-600" aria-hidden="true" />
                    </Link>
                  </th>
                  {COLUMNS.map((column) => (
                    <td key={column.key} className="px-6 py-5 text-muted">
                      {column.value(course)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </Reveal>

        <ul className="mt-12 grid grid-cols-1 gap-4 md:grid-cols-2 lg:hidden">
          {courses.map((course) => (
            <Reveal as="li" key={course.id} className="flex flex-col gap-4 rounded-xl border border-line p-6">
              <Link
                to={ROUTES.courseDetail(course.slug)}
                className="group inline-flex items-start justify-between gap-3 rounded-sm text-h4 font-semibold text-blue-800 hover:text-blue-600"
              >
                {course.title}
                <ArrowUpRight className="mt-1 size-4 shrink-0 text-subtle group-hover:text-blue-600" aria-hidden="true" />
              </Link>
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-small">
                {COLUMNS.map((column) => (
                  <div key={column.key} className="contents">
                    <dt className="text-subtle">{column.label}</dt>
                    <dd className="text-text">{column.value(course)}</dd>
                  </div>
                ))}
              </dl>
            </Reveal>
          ))}
        </ul>
      </Container>
    </section>
  )
}

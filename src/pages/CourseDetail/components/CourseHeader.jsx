import { m } from 'framer-motion'
import { ArrowRight, Clock, GraduationCap, MapPin } from 'lucide-react'
import { fadeUp, staggerContainer } from '@/animations/variants'
import { Breadcrumb } from '@/components/common/Breadcrumb'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Container } from '@/components/ui/Container'
import { preRegistrationFor, ROUTES } from '@/config/routes'
import { categoryLabelOf, getModeLabel } from '@/services/courseService'

function Fact({ icon: Icon, label, value }) {
  return (
    <div className="flex items-center gap-3">
      <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-white text-blue-800 shadow-sm">
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <div className="flex flex-col">
        <dt className="text-caption text-muted">{label}</dt>
        <dd className="text-small font-semibold text-text">{value}</dd>
      </div>
    </div>
  )
}

export function CourseHeader({ course }) {
  return (
    <section className="relative -mt-20 overflow-hidden bg-surface pt-20">
      <Container className="relative py-12 md:py-16">
        <m.div variants={staggerContainer(0.07)} initial="hidden" animate="visible" className="flex max-w-[800px] flex-col gap-5">
          <m.div variants={fadeUp}>
            <Breadcrumb
              items={[
                { label: 'Accueil', to: ROUTES.home },
                { label: 'Formations', to: ROUTES.courses },
                ...(course.filiere ? [{ label: course.filiere.label, to: ROUTES.filiere(course.filiere.id) }] : []),
                { label: course.title },
              ]}
            />
          </m.div>
          <m.div variants={fadeUp} className="flex flex-wrap items-center gap-2">
            <Badge tone="info">{categoryLabelOf(course)}</Badge>
            {course.formatLabel && <Badge tone="accent">{course.formatLabel}</Badge>}
            {course.code && <span className="text-caption font-semibold text-muted tabular">Réf. {course.code}</span>}
          </m.div>
          <m.h1 variants={fadeUp} className="font-display text-h1 font-extrabold text-blue-800">
            {course.title}
          </m.h1>
          <m.p variants={fadeUp} className="max-w-[62ch] text-lead text-muted">
            {course.summary}
          </m.p>
          <m.dl variants={fadeUp} className="mt-2 flex flex-wrap gap-x-8 gap-y-4">
            <Fact
              icon={Clock}
              label="Durée indicative"
              value={course.duration ? `${course.duration}${course.hours ? ` · ${course.hours} h` : ''}` : 'Selon vos besoins'}
            />
            <Fact icon={MapPin} label="Modalités" value={course.deliveryModes.map(getModeLabel).join(', ')} />
            {course.level && <Fact icon={GraduationCap} label="Niveau" value={course.level} />}
          </m.dl>
          <m.div variants={fadeUp} className="mt-3 flex flex-col gap-3 xs:flex-row">
            <Button to={preRegistrationFor(course.slug)} size="lg" icon={ArrowRight}>
              Se préinscrire
            </Button>
            <Button to={ROUTES.contact} variant="secondary" size="lg">
              Poser une question
            </Button>
          </m.div>
        </m.div>
      </Container>
    </section>
  )
}

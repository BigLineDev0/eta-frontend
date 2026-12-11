import { CircleAlert, CircleCheck, Info, TriangleAlert } from 'lucide-react'
import { cn } from '@/utils/cn'

/** Alerte en ligne (DS) : padding 16, rayon 8, icône 20, titre 600. */
const TONES = {
  info: { classes: 'border-info-line bg-blue-100 text-blue-800', Icon: Info },
  success: { classes: 'border-success-line bg-success-bg text-success', Icon: CircleCheck },
  warning: { classes: 'border-warning-line bg-warning-bg text-warning', Icon: TriangleAlert },
  error: { classes: 'border-danger-line bg-danger-bg text-danger', Icon: CircleAlert },
}

export function Alert({ tone = 'info', title, children, className, role }) {
  const { classes, Icon } = TONES[tone]
  return (
    <div role={role ?? (tone === 'error' ? 'alert' : 'status')} className={cn('flex gap-3 rounded-lg border p-4', classes, className)}>
      <Icon className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
      <div className="flex flex-col gap-1 text-small">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className="text-text">{children}</div>}
      </div>
    </div>
  )
}

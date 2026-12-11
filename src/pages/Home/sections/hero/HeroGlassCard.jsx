import { CircleCheck } from 'lucide-react'

/** Carte de verre du héro (DS) : blanc 74 %, flou 10, rayon 12, padding 14 × 16, 260 px max. */
export function HeroGlassCard({ icon: Icon = CircleCheck, title, text }) {
  return (
    <div className="glass-card flex max-w-[260px] items-center gap-3 rounded-xl px-4 py-3.5">
      <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-blue-800 text-white">
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <span className="flex flex-col">
        <span className="text-small font-semibold text-blue-800">{title}</span>
        <span className="text-caption text-muted">{text}</span>
      </span>
    </div>
  )
}

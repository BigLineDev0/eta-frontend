import { Reveal } from '@/animations/Reveal'

/** Section de fiche formation (DS : H2 bleu accompagné du filet orange). */
export function CourseSection({ title, compact = false, children }) {
  return (
    <Reveal as="section" className="flex flex-col gap-5">
      <div className="flex flex-col gap-3">
        <span aria-hidden="true" className="h-0.5 w-10 bg-orange-500" />
        <h2
          className={
            compact
              ? 'text-h3 font-bold text-blue-800'
              : 'font-display text-[1.625rem] leading-tight font-bold text-blue-800 md:text-[1.75rem]'
          }
        >
          {title}
        </h2>
      </div>
      {children}
    </Reveal>
  )
}

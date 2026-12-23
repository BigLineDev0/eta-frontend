import { Container } from '@/components/ui/Container'

const bar = 'animate-pulse rounded-sm bg-sunken'

export function CourseDetailSkeleton() {
  return (
    <div aria-busy="true" aria-live="polite">
      <span className="sr-only">Chargement de la formation…</span>
      <div className="bg-surface">
        <Container className="flex flex-col gap-5 py-16" aria-hidden="true">
          <div className={`${bar} h-3 w-48`} />
          <div className={`${bar} h-6 w-40`} />
          <div className={`${bar} h-10 w-3/4 max-w-[560px]`} />
          <div className={`${bar} h-4 w-full max-w-[620px]`} />
          <div className={`${bar} h-4 w-2/3 max-w-[480px]`} />
        </Container>
      </div>
      <Container className="grid grid-cols-1 gap-12 py-16 lg:grid-cols-12" aria-hidden="true">
        <div className="flex flex-col gap-4 lg:col-span-8">
          {Array.from({ length: 6 }, (_, index) => (
            <div key={index} className={`${bar} h-4`} style={{ width: `${90 - index * 8}%` }} />
          ))}
        </div>
        <div className={`${bar} h-96 rounded-lg lg:col-span-4`} />
      </Container>
    </div>
  )
}

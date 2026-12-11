import { ChevronDown } from 'lucide-react'

/**
 * Programme en modules dépliables (<details> natif : accessible au clavier
 * et lisible sans JavaScript). Le premier module est ouvert par défaut.
 */
export function CourseProgram({ modules = [] }) {
  return (
    <ol className="flex flex-col gap-3">
      {modules.map((module, index) => (
        <li key={module.title}>
          <details
            open={index === 0}
            className="group rounded-lg border border-line bg-white transition-colors open:border-blue-100 open:bg-surface"
          >
            <summary className="flex cursor-pointer list-none items-center gap-4 rounded-lg p-4 md:p-5 [&::-webkit-details-marker]:hidden">
              <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-blue-800 text-small font-bold text-white tabular">
                {String(index + 1).padStart(2, '0')}
              </span>
              <span className="flex-1 text-h4 font-semibold text-blue-800">{module.title}</span>
              <ChevronDown
                className="size-5 shrink-0 text-muted transition-transform duration-300 group-open:rotate-180"
                aria-hidden="true"
              />
            </summary>
            <ul className="flex flex-col gap-2 px-4 pb-5 pl-[4.5rem] md:px-5 md:pl-[4.75rem]">
              {module.topics.map((topic) => (
                <li
                  key={topic}
                  className="relative text-body text-muted before:absolute before:top-[0.7em] before:-left-4 before:size-1.5 before:rounded-full before:bg-orange-500"
                >
                  {topic}
                </li>
              ))}
            </ul>
          </details>
        </li>
      ))}
    </ol>
  )
}

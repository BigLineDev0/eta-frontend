import { CircleCheck } from 'lucide-react'

export function CheckList({ items = [] }) {
  return (
    <ul className="flex flex-col gap-3">
      {items.map((item) => (
        <li key={item} className="flex items-start gap-3 text-body text-text">
          <CircleCheck className="mt-0.5 size-5 shrink-0 text-blue-600" aria-hidden="true" />
          {item}
        </li>
      ))}
    </ul>
  )
}

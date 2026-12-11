import { AnimatePresence, m } from 'framer-motion'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { EASE_OUT } from '@/animations/variants'
import { cn } from '@/utils/cn'

function FaqItem({ item, open, onToggle, headingLevel: Heading }) {
  const panelId = `faq-${item.id}`
  const buttonId = `${panelId}-question`

  return (
    <li
      className={cn(
        'rounded-xl border transition-[background-color,border-color,box-shadow] duration-300',
        open ? 'border-blue-200 bg-surface shadow-sm' : 'border-line bg-white hover:border-line-strong',
      )}
    >
      <Heading>
        <button
          id={buttonId}
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={onToggle}
          className="flex w-full items-center justify-between gap-6 rounded-xl px-5 py-5 text-left md:px-6"
        >
          <span className="text-h4 font-semibold text-blue-800">{item.question}</span>
          <span
            aria-hidden="true"
            className={cn(
              'grid size-9 shrink-0 place-items-center rounded-full border transition-[rotate,background-color,border-color,color] duration-300 ease-out-soft',
              open ? 'rotate-45 border-blue-800 bg-blue-800 text-white' : 'border-line-strong text-blue-800',
            )}
          >
            <Plus className="size-4" />
          </span>
        </button>
      </Heading>
      <AnimatePresence initial={false}>
        {open && (
          <m.div
            key="answer"
            id={panelId}
            role="region"
            aria-labelledby={buttonId}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.4, ease: EASE_OUT }}
            className="overflow-hidden"
          >
            <p className="max-w-[68ch] px-5 pb-6 text-body text-muted md:px-6">{item.answer}</p>
          </m.div>
        )}
      </AnimatePresence>
    </li>
  )
}

/**
 * Accordéon de questions-réponses : une réponse ouverte à la fois,
 * hauteur animée (désactivée par MotionConfig si l'utilisateur réduit les animations).
 * `openFirst` : ouvre la première question au chargement.
 */
export function FaqAccordion({ items, openFirst = false, headingLevel = 'h3', className }) {
  const [openId, setOpenId] = useState(openFirst ? (items[0]?.id ?? null) : null)

  return (
    <ul className={cn('flex flex-col gap-3', className)}>
      {items.map((item) => (
        <FaqItem
          key={item.id}
          item={item}
          headingLevel={headingLevel}
          open={openId === item.id}
          onToggle={() => setOpenId((current) => (current === item.id ? null : item.id))}
        />
      ))}
    </ul>
  )
}

import { PROPOSAL_FIELDS } from './proposalFields'

function Value({ value }) {
  if (Array.isArray(value)) {
    if (!value.length) return <p className="text-small text-subtle italic">Vide</p>
    return (
      <ul className="flex list-disc flex-col gap-1 pl-5 text-small">
        {value.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    )
  }
  if (!value) return <p className="text-small text-subtle italic">Vide</p>
  return <p className="text-small whitespace-pre-line">{value}</p>
}

function Compare({ label, before, after, isNew = false }) {
  return (
    <div className="flex flex-col gap-2">
      <p className="text-small font-semibold text-text">{label}</p>
      <div className={isNew ? 'grid' : 'grid gap-3 md:grid-cols-2'}>
        {!isNew && (
          <div className="flex flex-col gap-1.5 rounded-md border border-line bg-surface p-3 text-muted">
            <p className="text-caption font-semibold text-subtle">Actuel</p>
            <Value value={before} />
          </div>
        )}
        <div className="flex flex-col gap-1.5 rounded-md border border-blue-200 bg-blue-100/60 p-3 text-text">
          <p className="text-caption font-semibold text-blue-800">{isNew ? 'Nouveau module' : 'Proposé'}</p>
          <Value value={after} />
        </div>
      </div>
    </div>
  )
}

const moduleText = (module) =>
  [module.summary, module.durationLabel && `Durée : ${module.durationLabel}`, ...(module.topics ?? []).map((topic) => `• ${topic}`)]
    .filter(Boolean)
    .join('\n')

/**
 * Comparaison « actuel / proposé » d'une proposition de contenu. `original` : valeurs au moment de la
 * proposition, renvoyées par le serveur.
 */
export function ProposalChanges({ proposal }) {
  const fields = proposal.changes?.fields ?? {}
  const modules = proposal.changes?.modules ?? []
  const originalModules = Object.fromEntries((proposal.original?.modules ?? []).map((module) => [module.id, module]))
  return (
    <div className="flex flex-col gap-5">
      {PROPOSAL_FIELDS.filter(([key]) => key in fields).map(([key, label]) => (
        <Compare key={key} label={label} before={proposal.original?.fields?.[key]} after={fields[key]} />
      ))}
      {modules.map((module, index) => {
        const before = module.id ? originalModules[module.id] : null
        return (
          <Compare
            key={module.id ?? `new-${index}`}
            label={before ? `Module « ${before.title} »` : `Module « ${module.title} »`}
            isNew={!before}
            before={before ? `${before.title}\n${moduleText(before)}` : null}
            after={`${module.title}\n${moduleText(module)}`}
          />
        )
      })}
    </div>
  )
}

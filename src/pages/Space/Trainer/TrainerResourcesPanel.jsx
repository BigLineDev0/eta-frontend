import { ExternalLink, FileText, Upload } from 'lucide-react'
import { useState } from 'react'
import { DataList } from '@/components/app/DataList'
import { useNotify } from '@/components/app/notifyContext'
import { Panel, PanelEmpty } from '@/components/app/Panel'
import { StatusPill } from '@/components/app/StatusPill'
import { ErrorState } from '@/components/common/StateViews'
import { Button } from '@/components/ui/Button'
import { env } from '@/config/env'
import { RESOURCE_KINDS } from '@/config/statusLabels'
import { formatDateShort } from '@/demo/time'
import { useAsync } from '@/hooks/useAsync'
import { ENDPOINTS } from '@/services/api/endpoints'
import { getCohortResources, setResourcePublished } from '@/services/trainerService'
import { ResourceDialog } from './LearningDialogs'

const sizeLabel = (bytes) =>
  bytes === null
    ? null
    : bytes >= 1_048_576
      ? `${(bytes / 1_048_576).toFixed(1).replace('.', ',')} Mo`
      : `${Math.max(1, Math.round(bytes / 1024))} Ko`

/**
 * Ressources d'une session (PED-001) : publiées, elles apparaissent dans « Ma formation » des
 * apprenants. Le formateur en ajoute (fichier ou lien) et choisit de les publier ou de les retirer.
 */
export function TrainerResourcesPanel({ cohort, modules, canEdit }) {
  const notify = useNotify()
  const [version, setVersion] = useState(0)
  const [adding, setAdding] = useState(false)
  const [pending, setPending] = useState(null)
  const query = useAsync(() => getCohortResources(cohort.id), `trainer:resources:${cohort.id}:${version}`)

  const toggle = async (resource) => {
    setPending(resource.id)
    try {
      await setResourcePublished(resource.id, !resource.isPublished)
      setVersion((value) => value + 1)
      notify(resource.isPublished ? `« ${resource.title} » retirée de l’espace des apprenants.` : `« ${resource.title} » publiée.`)
    } catch (error) {
      notify(`Modification impossible : ${error.message}`)
    } finally {
      setPending(null)
    }
  }

  if (query.isError) return <ErrorState error={query.error} onRetry={query.retry} />

  return (
    <>
      <Panel
        id="resources"
        title="Ressources de la session"
        description="Seules les ressources publiées sont visibles des apprenants."
        headerExtra={
          canEdit && (
            <Button size="sm" icon={Upload} iconPosition="left" onClick={() => setAdding(true)}>
              Ajouter une ressource
            </Button>
          )
        }
      >
        {query.isLoading ? (
          <div className="h-16 animate-pulse rounded-md bg-sunken" aria-busy="true" aria-label="Chargement des ressources" />
        ) : (
          <DataList
            caption="Ressources de la session"
            rows={query.data}
            empty={<PanelEmpty>Aucune ressource pour cette session.</PanelEmpty>}
            columns={[
              {
                key: 'title',
                header: 'Ressource',
                render: (row) => (
                  <span className="flex flex-col">
                    {row.hasFile || row.url ? (
                      <a
                        href={row.hasFile ? `${env.apiBaseUrl}${ENDPOINTS.resources.download(row.id)}` : row.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 font-semibold text-blue-600 hover:text-blue-900"
                      >
                        {row.hasFile ? (
                          <FileText className="size-4 shrink-0" aria-hidden="true" />
                        ) : (
                          <ExternalLink className="size-4 shrink-0" aria-hidden="true" />
                        )}
                        {row.title}
                      </a>
                    ) : (
                      <span className="font-semibold text-text">{row.title}</span>
                    )}
                    <span className="text-caption text-muted">
                      {[RESOURCE_KINDS[row.kind] ?? row.kind, row.module?.title, row.fileType?.toUpperCase(), sizeLabel(row.fileSize)]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                  </span>
                ),
              },
              {
                key: 'date',
                header: 'Ajoutée le',
                render: (row) => <span className="text-muted tabular">{formatDateShort(row.createdAt)}</span>,
                hideOnMobile: true,
              },
              {
                key: 'status',
                header: 'Statut',
                render: (row) => (
                  <StatusPill tone={row.isPublished ? 'success' : 'neutral'}>{row.isPublished ? 'Publiée' : 'Non publiée'}</StatusPill>
                ),
              },
              ...(canEdit
                ? [
                    {
                      key: 'action',
                      header: <span className="sr-only">Action</span>,
                      mobileLabel: '',
                      render: (row) => (
                        <Button
                          size="sm"
                          variant="ghost"
                          loading={pending === row.id}
                          disabled={pending === row.id}
                          onClick={() => toggle(row)}
                        >
                          {row.isPublished ? 'Retirer' : 'Publier'}
                        </Button>
                      ),
                    },
                  ]
                : []),
            ]}
          />
        )}
      </Panel>
      {adding && (
        <ResourceDialog
          cohort={cohort}
          modules={modules}
          onClose={() => setAdding(false)}
          onCreated={(resource) => {
            setAdding(false)
            setVersion((value) => value + 1)
            notify(
              resource.isPublished
                ? `« ${resource.title} » publiée : visible dans « Ma formation ».`
                : `« ${resource.title} » ajoutée, non publiée.`,
            )
          }}
        />
      )}
    </>
  )
}

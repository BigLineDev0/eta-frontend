import { Megaphone, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { AnnouncementItems } from '@/components/app/AnnouncementItems'
import { AnnouncementEditor } from '@/components/app/dialogs/AnnouncementEditor'
import { FilterTabs } from '@/components/app/FilterTabs'
import { useNotify } from '@/components/app/notifyContext'
import { Panel } from '@/components/app/Panel'
import { ReadOnlyNote } from '@/components/app/ReadOnlyNote'
import { SpaceHeader } from '@/components/app/SpaceHeader'
import { Button } from '@/components/ui/Button'
import { env } from '@/config/env'
import { useAsync } from '@/hooks/useAsync'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { deleteAnnouncementDraft, publishAnnouncementDraft } from '@/services/announcementService'
import { ANNOUNCEMENT_AUDIENCES, getCohorts, listAnnouncements } from '@/services/teamService'
import PendingScreen from '../PendingScreen'
import { usePagedItems, useStaffAccess } from './teamHooks'
import { ConfirmDialog } from './organizationDialogs'
import { ListLoad, ListPager } from './teamLive'

/**
 * Annonces de l'académie (COM-001) : générales et par session, en un seul endroit. Pédagogie et
 * administration publient partout, les finances des annonces générales (droits calculés par le serveur).
 * Écran de l'espace réel seulement (absent du prototype).
 */
export default function TeamAnnouncementsPage() {
  useDocumentMeta({ title: 'Annonces · Espace équipe' })
  if (!env.liveSpaces) return <PendingScreen space="team" title="Annonces" />
  return <LiveAnnouncements />
}

function LiveAnnouncements() {
  const { can, user } = useStaffAccess()
  const notify = useNotify()
  const cohorts = useAsync(getCohorts, 'team:cohorts')
  const [scope, setScope] = useState('all')
  const [version, setVersion] = useState(0)
  const [editing, setEditing] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [busyId, setBusyId] = useState(null)
  const query = useAsync(() => listAnnouncements({ scope }), `announcements:${scope}:${version}`)
  const canGeneral = can('announcement.publish_general')
  const canCohort = can('announcement.publish')
  const active = (cohorts.data ?? []).filter((cohort) => cohort.status === 'active')
  const targets = [
    ...(canGeneral ? [{ value: 'general', label: 'Toute l’académie (annonce générale)' }] : []),
    ...(canCohort ? active.map((cohort) => ({ value: String(cohort.id), label: cohort.label })) : []),
  ]
  const reload = () => setVersion((value) => value + 1)

  const published = (announcement) =>
    notify(
      `Annonce publiée${announcement.cohort ? ` pour ${announcement.cohort.label}` : ''} : ${announcement.audienceLabel.toLowerCase()} en sont notifiés.`,
    )

  const publishDraft = async (item) => {
    setBusyId(item.id)
    try {
      published(await publishAnnouncementDraft(item.id))
      reload()
    } catch (error) {
      notify(`Publication impossible : ${error.message}`)
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <SpaceHeader
        title="Annonces"
        actions={
          targets.length > 0 && (
            <Button icon={Megaphone} iconPosition="left" onClick={() => setEditing('new')} disabled={cohorts.isLoading}>
              Nouvelle annonce
            </Button>
          )
        }
      />
      {!canGeneral && !canCohort && (
        <ReadOnlyNote>Consultation seule : la publication relève de la pédagogie et de l’administration.</ReadOnlyNote>
      )}

      <FilterTabs
        label="Annonces affichées"
        value={scope}
        onChange={setScope}
        options={[
          { id: 'all', label: 'Toutes' },
          { id: 'general', label: 'Générales' },
          ...active.map((cohort) => ({ id: String(cohort.id), label: cohort.label })),
        ]}
      />

      <ListLoad query={query}>
        {(first) => (
          <AnnouncementList
            key={`${scope}:${version}`}
            first={first}
            scope={scope}
            userId={user?.id}
            busyId={busyId}
            onEdit={setEditing}
            onPublish={publishDraft}
            onDelete={setDeleting}
          />
        )}
      </ListLoad>

      {editing && (
        <AnnouncementEditor
          announcement={editing === 'new' ? null : editing}
          targets={targets}
          withAudience
          audiences={ANNOUNCEMENT_AUDIENCES}
          onClose={() => setEditing(null)}
          onSaved={(announcement, action) => {
            setEditing(null)
            reload()
            if (action === 'publish') published(announcement)
            else notify(action === 'draft' ? 'Brouillon enregistré : il n’est visible que de vous.' : 'Annonce modifiée.')
          }}
        />
      )}
      {deleting && (
        <ConfirmDialog
          title="Supprimer le brouillon"
          intro={`« ${deleting.title} » n’a été lu par personne : il sera définitivement supprimé.`}
          confirmLabel="Supprimer"
          icon={Trash2}
          onClose={() => setDeleting(null)}
          onConfirm={async () => {
            await deleteAnnouncementDraft(deleting.id)
            setDeleting(null)
            reload()
            notify('Brouillon supprimé.')
          }}
        />
      )}
    </div>
  )
}

function AnnouncementList({ first, scope, ...actions }) {
  const list = usePagedItems(first, (pageNumber) => listAnnouncements({ scope, pageNumber }))
  return (
    <Panel id="announcements">
      <AnnouncementItems items={list.items} showScope empty="Aucune annonce." {...actions} />
      <div className="mt-4">
        <ListPager list={list} noun="annonces" />
      </div>
    </Panel>
  )
}

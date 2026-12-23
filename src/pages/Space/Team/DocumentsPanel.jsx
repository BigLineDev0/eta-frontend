import { Eye, EyeOff, FilePlus2, FileText, Trash2, Upload } from 'lucide-react'
import { useState } from 'react'
import { Dialog } from '@/components/app/Dialog'
import { useNotify } from '@/components/app/notifyContext'
import { Button } from '@/components/ui/Button'
import { CheckboxField, SelectField, TextField } from '@/components/ui/form/Inputs'
import { DOCUMENT_KINDS } from '@/config/statusLabels'
import { formatDateShort } from '@/demo/time'
import { useAsync } from '@/hooks/useAsync'
import { useDownload } from '@/hooks/useDownload'
import { useSubmit } from '@/hooks/useSubmit'
import { addDocument, downloadDocument, listDocuments, removeDocument, shareDocument } from '@/services/documentsService'
import { ReasonDialog } from './TeamPaymentActions'
import { ActionError } from './teamLive'

const ACCEPTED = '.pdf,.png,.jpg,.jpeg,.doc,.docx,.odt'

/**
 * Documents d'un dossier apprenant ou d'une demande. `owner` : `{ student: id }` ou `{ lead: id }` ;
 * `canEdit` : ajout, partage et retrait ; `shareable` : partage possible avec l'apprenant.
 */
export function Documents({ owner, canEdit, shareable = false }) {
  const notify = useNotify()
  const ownerKey = Object.entries(owner).flat().join(':')
  const [version, setVersion] = useState(0)
  const [dialog, setDialog] = useState(null)
  const query = useAsync(() => listDocuments(owner), `documents:${ownerKey}:${version}`)
  const { download, pending } = useDownload()
  const { saving, failure, run } = useSubmit()
  const done = (message) => {
    setDialog(null)
    setVersion((value) => value + 1)
    notify(message)
  }
  const toggleShare = (document) =>
    run(async () => {
      await shareDocument(document.id, !document.sharedWithStudent)
      done(document.sharedWithStudent ? 'Document masqué à l’apprenant.' : 'Document partagé avec l’apprenant.')
    })

  return (
    <div className="flex flex-col gap-4">
      {query.isError && <ActionError error={query.error} />}
      {query.isLoading && (
        <div className="h-12 animate-pulse rounded-md bg-sunken" aria-busy="true" aria-label="Chargement des documents" />
      )}
      {query.data?.length === 0 && <p className="text-small text-muted">Aucun document.</p>}
      {query.data?.length > 0 && (
        <ul className="flex flex-col divide-y divide-line">
          {query.data.map((document) => (
            <li key={document.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3 first:pt-0 last:pb-0">
              <FileText className="size-5 shrink-0 text-blue-600" aria-hidden="true" />
              <div className="flex min-w-0 flex-1 basis-48 flex-col">
                <button
                  type="button"
                  disabled={pending === document.id}
                  onClick={() => download(document.id, () => downloadDocument(document))}
                  className="self-start rounded-sm text-left text-small font-semibold break-words text-blue-600 hover:text-blue-800"
                >
                  {document.title}
                </button>
                <span className="text-caption text-muted">
                  {[DOCUMENT_KINDS[document.kind], document.fileType, `ajouté le ${formatDateShort(document.createdAt)}`]
                    .concat(document.author ? `par ${document.author}` : [])
                    .join(' · ')}
                  {shareable && document.sharedWithStudent && ' · visible de l’apprenant'}
                </span>
              </div>
              {canEdit && (
                <span className="flex gap-1">
                  {shareable && (
                    <Button
                      size="sm"
                      variant="ghost"
                      icon={document.sharedWithStudent ? EyeOff : Eye}
                      iconPosition="left"
                      disabled={saving}
                      onClick={() => toggleShare(document)}
                    >
                      {document.sharedWithStudent ? 'Masquer' : 'Partager'}
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="ghost"
                    icon={Trash2}
                    iconPosition="left"
                    onClick={() => setDialog({ kind: 'remove', document })}
                  >
                    Retirer
                  </Button>
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
      <ActionError error={failure} />
      {canEdit && (
        <Button
          size="sm"
          variant="secondary"
          icon={FilePlus2}
          iconPosition="left"
          className="self-start"
          onClick={() => setDialog({ kind: 'add' })}
        >
          Ajouter un document
        </Button>
      )}
      {dialog?.kind === 'add' && (
        <AddDocumentDialog owner={owner} shareable={shareable} onClose={() => setDialog(null)} onAdded={() => done('Document ajouté.')} />
      )}
      {dialog?.kind === 'remove' && (
        <ReasonDialog
          title="Retirer le document"
          description={dialog.document.title}
          intro="Il ne sera plus proposé dans le dossier. Le retrait et son motif sont inscrits au journal."
          confirmLabel="Retirer"
          icon={Trash2}
          onClose={() => setDialog(null)}
          onConfirm={async (reason) => {
            await removeDocument(dialog.document.id, reason)
            done('Document retiré.')
          }}
        />
      )}
    </div>
  )
}

function AddDocumentDialog({ owner, shareable, onClose, onAdded }) {
  const [values, setValues] = useState({ kind: 'identity', title: '', shared: false })
  const [file, setFile] = useState(null)
  const [errors, setErrors] = useState({})
  const { saving, failure, run } = useSubmit()
  const submit = (event) => {
    event.preventDefault()
    if (!file) {
      setErrors({ file: 'Choisissez un fichier.' })
      return
    }
    setErrors({})
    run(async () => {
      await addDocument(owner, { ...values, title: values.title.trim() || DOCUMENT_KINDS[values.kind], file })
      onAdded()
    })
  }
  return (
    <Dialog
      open
      onClose={onClose}
      title="Ajouter un document"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Annuler
          </Button>
          <Button type="submit" form="document-form" icon={Upload} iconPosition="left" loading={saving} disabled={saving}>
            Ajouter
          </Button>
        </>
      }
    >
      <form id="document-form" noValidate onSubmit={submit} className="flex flex-col gap-5">
        <SelectField
          label="Type"
          required
          value={values.kind}
          onChange={(event) => setValues((current) => ({ ...current, kind: event.target.value }))}
          options={Object.entries(DOCUMENT_KINDS).map(([value, label]) => ({ value, label }))}
          placeholder={null}
        />
        <TextField
          label="Intitulé"
          maxLength={160}
          value={values.title}
          onChange={(event) => setValues((current) => ({ ...current, title: event.target.value }))}
          hint="Facultatif : par défaut, le type du document."
        />
        <TextField
          label="Fichier"
          type="file"
          required
          accept={ACCEPTED}
          onChange={(event) => setFile(event.target.files?.[0] ?? null)}
          error={errors.file}
          hint="PDF, image ou document bureautique."
        />
        {shareable && (
          <CheckboxField
            label="Visible de l’apprenant dans « Mon profil »"
            checked={values.shared}
            onChange={(event) => setValues((current) => ({ ...current, shared: event.target.checked }))}
          />
        )}
        <ActionError error={failure} />
      </form>
    </Dialog>
  )
}

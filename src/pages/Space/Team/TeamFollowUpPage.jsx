import { CalendarCheck, CircleCheckBig, HandHelping, MessageSquarePlus } from 'lucide-react'
import { useState } from 'react'
import { AlertCard } from '@/components/app/AlertCard'
import { NoteDialog } from '@/components/app/dialogs/NoteDialog'
import { FilterTabs } from '@/components/app/FilterTabs'
import { PanelEmpty } from '@/components/app/Panel'
import { ReadOnlyNote } from '@/components/app/ReadOnlyNote'
import { Button } from '@/components/ui/Button'
import { env } from '@/config/env'
import { learnerById } from '@/demo/selectors'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { FollowUpHeader, LiveFollowUpPage } from './TeamFollowUpLive'
import { useTeamSpace } from './useTeamSpace'

/** Actions de suivi proposées au responsable pédagogique. Chaque action laisse une trace datée et signée. */
const ACTIONS = {
  meeting: {
    title: 'Planifier un échange',
    label: 'Date, lieu et objet de l’échange',
    submitLabel: 'Planifier',
    status: 'en-suivi',
    prefix: 'Échange planifié',
    notice: 'Échange planifié : l’alerte passe en suivi.',
  },
  measure: {
    title: 'Proposer une mesure',
    label: 'Détails de la mesure',
    choiceLabel: 'Mesure proposée',
    choices: [
      { value: 'soutien', label: 'Soutien pédagogique' },
      { value: 'horaire', label: 'Adaptation d’horaire' },
      { value: 'echeancier', label: 'Aménagement de l’échéancier' },
      { value: 'autre', label: 'Autre mesure' },
    ],
    submitLabel: 'Proposer',
    status: 'en-suivi',
    notice: 'Mesure enregistrée dans le suivi.',
  },
  note: { title: 'Ajouter une observation', submitLabel: 'Ajouter', notice: 'Observation ajoutée au suivi.' },
  close: {
    title: 'Clôturer l’alerte',
    label: 'Bilan du suivi',
    choiceLabel: 'Motif de clôture',
    choices: [
      { value: 'retablie', label: 'Situation rétablie' },
      { value: 'interruption', label: 'Interruption confirmée' },
      { value: 'autre', label: 'Autre motif' },
    ],
    submitLabel: 'Clôturer',
    status: 'cloturee',
    notice: 'Alerte clôturée.',
  },
}

export default function TeamFollowUpPage() {
  useDocumentMeta({ title: 'Suivi des apprenants · Espace équipe' })
  return env.liveSpaces ? <LiveFollowUpPage /> : <DemoFollowUpPage />
}

/** Prototype : alertes et actions de suivi enregistrées en mémoire. */
function DemoFollowUpPage() {
  const { state, dispatch, notify, member, can } = useTeamSpace()
  const [filter, setFilter] = useState('ouverte')
  const [pending, setPending] = useState(null)
  const canAct = can('alert.act')
  const alerts = state.alerts.filter((alert) => alert.status === filter)
  const count = (status) => state.alerts.filter((alert) => alert.status === status).length
  const action = pending && ACTIONS[pending.type]

  const save = ({ choice, text }) => {
    const label = choice ? `${choice.label} : ${text}` : action.prefix ? `${action.prefix} : ${text}` : text
    dispatch({ type: 'alert/log', alertId: pending.alert.id, text: label, status: action.status, by: member.id })
    notify(action.notice)
    setPending(null)
  }

  return (
    <div className="flex flex-col gap-6">
      <FollowUpHeader />
      {!canAct && <ReadOnlyNote>Consultation seule : les actions de suivi relèvent du responsable pédagogique.</ReadOnlyNote>}
      <FilterTabs
        label="Filtrer par état"
        value={filter}
        onChange={setFilter}
        options={[
          { id: 'ouverte', label: 'Ouvertes', count: count('ouverte') },
          { id: 'en-suivi', label: 'En suivi', count: count('en-suivi') },
          { id: 'cloturee', label: 'Clôturées', count: count('cloturee') },
        ]}
      />
      {alerts.length ? (
        <div className="flex flex-col gap-5">
          {alerts.map((alert) => (
            <AlertCard
              key={alert.id}
              alert={alert}
              actions={
                canAct &&
                alert.status !== 'cloturee' && (
                  <>
                    {alert.status === 'ouverte' && (
                      <Button size="sm" icon={CalendarCheck} iconPosition="left" onClick={() => setPending({ type: 'meeting', alert })}>
                        Planifier un échange
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="secondary"
                      icon={HandHelping}
                      iconPosition="left"
                      onClick={() => setPending({ type: 'measure', alert })}
                    >
                      Proposer une mesure
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      icon={MessageSquarePlus}
                      iconPosition="left"
                      onClick={() => setPending({ type: 'note', alert })}
                    >
                      Observation
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      icon={CircleCheckBig}
                      iconPosition="left"
                      onClick={() => setPending({ type: 'close', alert })}
                    >
                      Clôturer
                    </Button>
                  </>
                )
              }
            />
          ))}
        </div>
      ) : (
        <PanelEmpty icon={CircleCheckBig}>Aucune alerte dans cet état.</PanelEmpty>
      )}
      <NoteDialog
        key={pending ? `${pending.type}-${pending.alert.id}` : 'none'}
        open={Boolean(pending)}
        onClose={() => setPending(null)}
        title={action?.title}
        description={pending && learnerById(pending.alert.learnerId).name}
        label={action?.label}
        choices={action?.choices}
        choiceLabel={action?.choiceLabel}
        submitLabel={action?.submitLabel}
        onSave={save}
      />
    </div>
  )
}

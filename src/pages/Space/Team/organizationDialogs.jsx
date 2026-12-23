import { CalendarPlus, DoorOpen, Plus, Save, Trash2, UserMinus, UserPlus } from 'lucide-react'
import { useState } from 'react'
import { Dialog } from '@/components/app/Dialog'
import { StatusPill } from '@/components/app/StatusPill'
import { Button } from '@/components/ui/Button'
import { CheckboxField, SelectField, TextAreaField, TextField } from '@/components/ui/form/Inputs'
import { DELIVERY_MODES, TRAINER_ROLES, WEEKDAYS } from '@/config/statusLabels'
import { formatDateShort, TODAY } from '@/demo/time'
import { useAsync } from '@/hooks/useAsync'
import { useSubmit } from '@/hooks/useSubmit'
import {
  assignTrainer,
  createSession,
  endAssignment,
  getCohort,
  listRooms,
  listTrainers,
  saveRoom,
  updateSession,
} from '@/services/organizationService'
import { isoDay } from '@/services/spaceFormat'
import { ActionError } from './teamLive'

/**
 * Boîtes de dialogue de l'organisation (sessions, formateurs, salles), partagées par la fiche formation
 * et la page « Sessions ». Une session = une session : son organisation se saisit avec elle. Les contrôles de forme évitent un aller-retour ;
 * les règles (cycle de vie, motif après démarrage, unicité du formateur principal) restent au serveur.
 */

export function DialogFooter({ form, saving, label, icon, onClose, disabled = false }) {
  return (
    <>
      <Button variant="ghost" onClick={onClose}>
        Annuler
      </Button>
      <Button type="submit" form={form} icon={icon} iconPosition="left" loading={saving} disabled={saving || disabled}>
        {label}
      </Button>
    </>
  )
}

/** Confirmation simple d'une transition, sans motif. */
export function ConfirmDialog({ title, description, intro, confirmLabel, icon, onConfirm, onClose }) {
  const { saving, failure, run } = useSubmit()
  return (
    <Dialog
      open
      onClose={onClose}
      title={title}
      description={description}
      footer={<DialogFooter form="confirm-form" saving={saving} label={confirmLabel} icon={icon} onClose={onClose} />}
    >
      <form
        id="confirm-form"
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          run(onConfirm)
        }}
        className="flex flex-col gap-5"
      >
        {intro && <p className="text-small text-muted">{intro}</p>}
        <ActionError error={failure} />
      </form>
    </Dialog>
  )
}

/* ---------- Session ---------- */

const FEE_DUE = [
  { value: 'on_confirmation', label: 'À la confirmation de l’inscription' },
  { value: 'before_start', label: 'Avant le démarrage' },
]

const amountText = (value) => (value === null || value === undefined ? '' : String(value))

/**
 * Création (`course` imposée, ou choisie parmi `courses`) ou modification d'une session. `template` : session
 * dont reprendre la modalité, la capacité et les conditions (duplication) ; les dates restent à choisir.
 * Après démarrage, modifier les dates ou les conditions exige un motif, conservé au journal.
 */
export function SessionDialog({ session = null, template = null, course = null, courses = [], onClose, onSaved }) {
  const creating = !session
  const source = session ?? template
  const [values, setValues] = useState(() => ({
    course: course ? String(course.id) : '',
    label: session?.label ?? '',
    startDate: session?.startDate ?? '',
    endDate: session?.endDate ?? '',
    mode: source?.mode ?? course?.deliveryModes?.[0] ?? '',
    capacity: source?.capacity ? String(source.capacity) : '',
    registrationOpen: session?.registrationOpen ?? false,
    registrationFee: amountText(source?.registrationFee),
    monthlyFee: amountText(source?.monthlyFee),
    installmentsCount: source?.installmentsCount ? String(source.installmentsCount) : '',
    firstInstallmentDate: session?.firstInstallmentDate ?? '',
    registrationFeeDue: source?.registrationFeeDue ?? 'on_confirmation',
    partialPaymentAllowed: source?.partialPaymentAllowed ?? true,
    otherFees: (source?.otherFees ?? []).map((fee) => ({ label: fee.label, amount: String(fee.amount) })),
    room: source?.organisation?.room ? String(source.organisation.room) : '',
    weekdays: source?.organisation?.weekdays ?? [],
    startTime: source?.organisation?.startTime ?? '',
    endTime: source?.organisation?.endTime ?? '',
    reason: '',
  }))
  // Session clôturée : son organisation est figée (le serveur le refuse aussi).
  const organisationLocked = Boolean(session?.organisation && session.organisation.status !== 'active')
  const [errors, setErrors] = useState({})
  const { saving, failure, run } = useSubmit()
  const set = (name) => (event) => setValues((current) => ({ ...current, [name]: event.target.value }))
  const toggle = (name) => (event) => setValues((current) => ({ ...current, [name]: event.target.checked }))

  const chosen = course ?? courses.find((item) => String(item.id) === values.course)
  // Sans formation choisie, aucune modalité à proposer.
  const modes = (chosen?.deliveryModes ?? (creating ? [] : Object.keys(DELIVERY_MODES))).map((mode) => ({
    value: mode,
    label: DELIVERY_MODES[mode],
  }))
  const started = session?.status === 'in_progress'

  const submit = (event) => {
    event.preventDefault()
    const next = {}
    if (creating && !values.course) next.course = 'Choisissez la formation.'
    if (!values.label.trim()) next.label = 'Indiquez un libellé, par exemple « Session d’octobre 2027 ».'
    if (!values.startDate) next.startDate = 'Indiquez la date de début.'
    if (!values.endDate) next.endDate = 'Indiquez la date de fin.'
    if (values.startDate && values.endDate && values.endDate < values.startDate) next.endDate = 'La fin doit suivre le début.'
    if (!values.mode) next.mode = 'Choisissez la modalité.'
    if (values.installmentsCount && !values.firstInstallmentDate) next.firstInstallmentDate = 'Indiquez la première échéance.'
    if (values.otherFees.some((fee) => !fee.label.trim() || !(Number(fee.amount) > 0))) {
      next.otherFees = 'Indiquez un libellé et un montant pour chaque frais, ou retirez la ligne.'
    }
    if (values.startTime && values.endTime && values.endTime <= values.startTime) next.endTime = 'L’heure de fin doit suivre le début.'
    setErrors(next)
    if (Object.keys(next).length) return
    const payload = { ...values, label: values.label.trim(), reason: values.reason.trim() }
    if (!started) delete payload.reason
    if (organisationLocked) delete payload.weekdays
    if (!session || session.status !== 'published') delete payload.registrationOpen
    run(async () => onSaved(creating ? await createSession(payload) : await updateSession(session.id, payload)))
  }

  return (
    <Dialog
      open
      side
      onClose={onClose}
      title={template ? 'Dupliquer la session' : creating ? 'Programmer une session' : 'Modifier la session'}
      description={
        template
          ? `D’après « ${template.label} » : choisissez le libellé et les dates. Les inscrits et les formateurs ne sont pas copiés.`
          : creating
            ? 'La session est créée en brouillon. Les tarifs laissés vides reprennent ceux de la formation.'
            : `${session.course?.title ?? ''} · ${session.label}`
      }
      footer={
        <DialogFooter
          form="session-form"
          saving={saving}
          label={creating ? 'Créer la session' : 'Enregistrer'}
          icon={creating ? CalendarPlus : Save}
          onClose={onClose}
        />
      }
    >
      <form id="session-form" noValidate onSubmit={submit} className="flex flex-col gap-5">
        {creating && !course && (
          <SelectField
            label="Formation"
            required
            value={values.course}
            onChange={(event) => {
              const picked = courses.find((item) => String(item.id) === event.target.value)
              setValues((current) => ({ ...current, course: event.target.value, mode: picked?.deliveryModes?.[0] ?? '' }))
            }}
            options={courses.map((item) => ({ value: String(item.id), label: item.title }))}
            error={errors.course}
            hint="La session paraît sur le site quand la formation est publiée et les préinscriptions ouvertes."
          />
        )}
        <TextField label="Libellé" required value={values.label} onChange={set('label')} error={errors.label} />
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <TextField label="Début" type="date" required value={values.startDate} onChange={set('startDate')} error={errors.startDate} />
          <TextField label="Fin" type="date" required value={values.endDate} onChange={set('endDate')} error={errors.endDate} />
        </div>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <SelectField
            label="Modalité"
            required
            value={values.mode}
            onChange={set('mode')}
            options={modes}
            error={errors.mode}
            placeholder={modes.length ? null : 'Choisissez d’abord la formation'}
          />
          <TextField
            label="Capacité"
            type="number"
            min="1"
            value={values.capacity}
            onChange={set('capacity')}
            hint="Facultatif : places de la session."
          />
        </div>
        {session?.status === 'published' && (
          <CheckboxField
            label="Préinscriptions ouvertes sur le site"
            checked={values.registrationOpen}
            onChange={toggle('registrationOpen')}
          />
        )}

        <Organisation
          values={values}
          errors={errors}
          locked={organisationLocked}
          currentRoom={session?.organisation?.room}
          onChange={(patch) => setValues((current) => ({ ...current, ...patch }))}
        />

        <fieldset className="flex flex-col gap-5 border-t border-line pt-5">
          <legend className="sr-only">Conditions commerciales</legend>
          <p className="text-small font-semibold text-text">Conditions commerciales</p>
          <p className="-mt-3 text-caption text-muted">
            Elles sont copiées dans chaque inscription confirmée : les modifier ensuite ne change pas les inscriptions existantes.
          </p>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <TextField
              label="Frais d’inscription (FCFA)"
              type="number"
              min="0"
              value={values.registrationFee}
              onChange={set('registrationFee')}
              placeholder={creating ? 'Tarif de la formation' : undefined}
            />
            <TextField
              label="Mensualité (FCFA)"
              type="number"
              min="0"
              value={values.monthlyFee}
              onChange={set('monthlyFee')}
              placeholder={creating ? 'Tarif de la formation' : undefined}
            />
          </div>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <TextField
              label="Nombre de mensualités"
              type="number"
              min="0"
              value={values.installmentsCount}
              onChange={set('installmentsCount')}
            />
            <TextField
              label="Première mensualité"
              type="date"
              value={values.firstInstallmentDate}
              onChange={set('firstInstallmentDate')}
              error={errors.firstInstallmentDate}
            />
          </div>
          <SelectField
            label="Frais d’inscription dus"
            value={values.registrationFeeDue}
            onChange={set('registrationFeeDue')}
            options={FEE_DUE}
            placeholder={null}
          />
          <CheckboxField
            label="Paiements partiels acceptés"
            checked={values.partialPaymentAllowed}
            onChange={toggle('partialPaymentAllowed')}
          />
          <OtherFees
            fees={values.otherFees}
            error={errors.otherFees}
            onChange={(otherFees) => setValues((current) => ({ ...current, otherFees }))}
          />
        </fieldset>

        {started && (
          <TextAreaField
            label="Motif"
            rows={3}
            value={values.reason}
            onChange={set('reason')}
            hint="Obligatoire pour changer les dates ou les conditions d’une session démarrée ; conservé au journal."
          />
        )}
        <ActionError error={failure} />
      </form>
    </Dialog>
  )
}

/** Frais supplémentaires d'une session (tenue, examen…) : chacun devient une échéance de l'inscription. */
function OtherFees({ fees, error, onChange }) {
  const change = (index, name) => (event) =>
    onChange(fees.map((fee, position) => (position === index ? { ...fee, [name]: event.target.value } : fee)))
  return (
    <div className="flex flex-col gap-3">
      <p className="text-small font-semibold text-text">Autres frais</p>
      {fees.map((fee, index) => (
        <div key={index} className="grid grid-cols-[minmax(0,1fr)_7.5rem_auto] items-end gap-2">
          <TextField label="Libellé du frais" value={fee.label} onChange={change(index, 'label')} maxLength={120} />
          <TextField label="Montant" type="number" min="1" value={fee.amount} onChange={change(index, 'amount')} />
          <Button
            variant="ghost"
            icon={Trash2}
            aria-label={`Retirer ${fee.label || 'ce frais'}`}
            onClick={() => onChange(fees.filter((_, position) => position !== index))}
          />
        </div>
      ))}
      {error && <p className="text-caption text-danger">{error}</p>}
      <Button
        size="sm"
        variant="secondary"
        icon={Plus}
        iconPosition="left"
        className="self-start"
        onClick={() => onChange([...fees, { label: '', amount: '' }])}
      >
        Ajouter un frais
      </Button>
    </div>
  )
}

/* ---------- Organisation de la session ---------- */

/** Salle habituelle, jours et horaires : ils servent à générer les séances. */
function Organisation({ values, errors, locked, currentRoom, onChange }) {
  const rooms = useAsync(listRooms, 'organization:rooms')
  const set = (name) => (event) => onChange({ [name]: event.target.value })
  const toggleDay = (day) =>
    onChange({
      weekdays: values.weekdays.includes(day)
        ? values.weekdays.filter((item) => item !== day)
        : [...values.weekdays, day].sort((a, b) => a - b),
    })
  const roomOptions = (rooms.data ?? [])
    .filter((room) => room.isActive || room.id === currentRoom)
    .map((room) => ({ value: String(room.id), label: room.capacity ? `${room.name} · ${room.capacity} places` : room.name }))
  return (
    <fieldset disabled={locked} className="flex flex-col gap-5 border-t border-line pt-5">
      <legend className="sr-only">Organisation</legend>
      <p className="text-small font-semibold text-text">Organisation</p>
      <SelectField
        label="Salle habituelle"
        value={values.room}
        onChange={set('room')}
        options={roomOptions}
        placeholder={rooms.data && roomOptions.length === 0 ? 'Aucune salle enregistrée' : 'Aucune (à définir)'}
        disabled={locked || !rooms.data}
      />
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-small font-semibold text-text">Jours habituels</legend>
        <div className="flex flex-wrap gap-x-5">
          {WEEKDAYS.map((label, day) => (
            <CheckboxField key={label} label={label} checked={values.weekdays.includes(day)} onChange={() => toggleDay(day)} />
          ))}
        </div>
      </fieldset>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <TextField label="Heure de début" type="time" value={values.startTime} onChange={set('startTime')} />
        <TextField label="Heure de fin" type="time" value={values.endTime} onChange={set('endTime')} error={errors.endTime} />
      </div>
    </fieldset>
  )
}

/** Affectations d'une session : formateur principal (un seul en cours) et assistants. */
export function TrainersDialog({ cohort, onClose, onChanged }) {
  const [version, setVersion] = useState(0)
  const detail = useAsync(() => getCohort(cohort.id), `cohort:${cohort.id}:${version}`)
  const trainers = useAsync(listTrainers, 'organization:trainers')
  const [values, setValues] = useState({ trainerId: '', role: 'lead', startDate: isoDay(TODAY) })
  const [error, setError] = useState(null)
  const { saving, failure, run, setFailure } = useSubmit()
  const set = (name) => (event) => setValues((current) => ({ ...current, [name]: event.target.value }))
  const refresh = () => {
    setVersion((value) => value + 1)
    onChanged()
  }

  const active = (detail.data?.assignments ?? []).filter((item) => item.isActive)
  const past = (detail.data?.assignments ?? []).filter((item) => !item.isActive)
  const busy = new Set(active.map((item) => String(item.trainerId)))
  const options = (trainers.data ?? []).filter((item) => !busy.has(item.value))

  const submit = (event) => {
    event.preventDefault()
    if (!values.trainerId) {
      setError('Choisissez un formateur.')
      return
    }
    setError(null)
    run(async () => {
      await assignTrainer(cohort.id, values)
      setValues((current) => ({ ...current, trainerId: '' }))
      refresh()
    })
  }
  // Retrait immédiat : le dernier jour est la veille (une affectation court jusqu'à sa date de fin
  // incluse), ou son jour de début si elle commence aujourd'hui ou plus tard.
  const end = (assignment) => {
    const yesterday = new Date(TODAY)
    yesterday.setDate(yesterday.getDate() - 1)
    const last = assignment.start && assignment.start > yesterday ? assignment.start : yesterday
    setFailure(null)
    run(async () => {
      await endAssignment(cohort.id, assignment.id, isoDay(last))
      // Date proposée au remplaçant : le lendemain du dernier jour, donc aujourd'hui dans le cas courant.
      const next = new Date(last)
      next.setDate(next.getDate() + 1)
      setValues((current) => ({ ...current, startDate: isoDay(next) }))
      refresh()
    })
  }

  return (
    <Dialog
      open
      side
      onClose={onClose}
      title="Formateurs de la session"
      description={cohort.label}
      footer={
        <Button variant="ghost" onClick={onClose}>
          Fermer
        </Button>
      }
    >
      <div className="flex flex-col gap-6">
        <section aria-labelledby="assign-current" className="flex flex-col gap-3">
          <h3 id="assign-current" className="text-small font-semibold text-text">
            En cours
          </h3>
          {detail.isLoading && <p className="text-small text-muted">Chargement…</p>}
          {detail.data && active.length === 0 && <p className="text-small text-muted">Aucun formateur affecté.</p>}
          <ul className="flex flex-col divide-y divide-line">
            {active.map((item) => (
              <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5 text-small">
                <span className="flex flex-col">
                  <span className="font-semibold text-text">{item.trainerName}</span>
                  <span className="text-caption text-muted">
                    {TRAINER_ROLES[item.role]} · depuis le {formatDateShort(item.start)}
                    {item.end && ` · jusqu’au ${formatDateShort(item.end)}`}
                  </span>
                </span>
                <Button size="sm" variant="ghost" icon={UserMinus} iconPosition="left" disabled={saving} onClick={() => end(item)}>
                  Retirer
                </Button>
              </li>
            ))}
          </ul>
        </section>

        <form id="assign-form" noValidate onSubmit={submit} className="flex flex-col gap-4 border-t border-line pt-5">
          <h3 className="text-small font-semibold text-text">Affecter un formateur</h3>
          <SelectField
            label="Formateur"
            required
            value={values.trainerId}
            onChange={set('trainerId')}
            options={options}
            error={error}
            placeholder={trainers.data && options.length === 0 ? 'Aucun autre formateur actif' : 'Sélectionnez…'}
            disabled={!trainers.data}
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <SelectField
              label="Rôle"
              value={values.role}
              onChange={set('role')}
              options={Object.entries(TRAINER_ROLES).map(([value, label]) => ({ value, label }))}
              placeholder={null}
            />
            <TextField label="À partir du" type="date" required value={values.startDate} onChange={set('startDate')} />
          </div>
          <p className="text-caption text-muted">
            Une session n’a qu’un formateur principal à la fois : retirez celui en cours avant d’en désigner un autre. Un formateur retiré
            n’accède plus à la session ; son historique reste conservé.
          </p>
          <Button type="submit" icon={UserPlus} iconPosition="left" loading={saving} disabled={saving} className="self-start">
            Affecter
          </Button>
        </form>
        <ActionError error={failure} />

        {past.length > 0 && (
          <section aria-labelledby="assign-past" className="flex flex-col gap-2 border-t border-line pt-5">
            <h3 id="assign-past" className="text-small font-semibold text-text">
              Historique
            </h3>
            <ul className="flex flex-col gap-1.5 text-caption text-muted">
              {past.map((item) => (
                <li key={item.id}>
                  {item.trainerName} · {TRAINER_ROLES[item.role].toLowerCase()} · du {formatDateShort(item.start)} au{' '}
                  {formatDateShort(item.end)}
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </Dialog>
  )
}

/* ---------- Salles (administrateur) ---------- */

export function RoomsDialog({ onClose }) {
  const [version, setVersion] = useState(0)
  const rooms = useAsync(listRooms, `organization:rooms:${version}`)
  const [draft, setDraft] = useState({ name: '', capacity: '' })
  const [error, setError] = useState(null)
  const { saving, failure, run } = useSubmit()

  const add = (event) => {
    event.preventDefault()
    if (!draft.name.trim()) {
      setError('Indiquez le nom de la salle.')
      return
    }
    setError(null)
    run(async () => {
      await saveRoom({ name: draft.name.trim(), capacity: draft.capacity, isActive: true })
      setDraft({ name: '', capacity: '' })
      setVersion((value) => value + 1)
    })
  }
  const toggle = (room) =>
    run(async () => {
      await saveRoom({ ...room, capacity: room.capacity ?? '', isActive: !room.isActive })
      setVersion((value) => value + 1)
    })

  return (
    <Dialog
      open
      side
      onClose={onClose}
      title="Salles"
      description="Les sessions choisissent leur salle habituelle parmi les salles en service. Une salle n’est jamais supprimée : elle est mise hors service."
      footer={
        <Button variant="ghost" onClick={onClose}>
          Fermer
        </Button>
      }
    >
      <div className="flex flex-col gap-6">
        {rooms.data && rooms.data.length === 0 && <p className="text-small text-muted">Aucune salle enregistrée.</p>}
        <ul className="flex flex-col divide-y divide-line">
          {(rooms.data ?? []).map((room) => (
            <li key={room.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5 text-small">
              <span className="flex items-center gap-2">
                <span className="font-semibold text-text">{room.name}</span>
                {room.capacity && <span className="text-muted">· {room.capacity} places</span>}
                {!room.isActive && <StatusPill tone="neutral">Hors service</StatusPill>}
              </span>
              <Button size="sm" variant="ghost" disabled={saving} onClick={() => toggle(room)}>
                {room.isActive ? 'Mettre hors service' : 'Remettre en service'}
              </Button>
            </li>
          ))}
        </ul>
        <form id="room-form" noValidate onSubmit={add} className="flex flex-col gap-4 border-t border-line pt-5">
          <h3 className="text-small font-semibold text-text">Ajouter une salle</h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <TextField
              label="Nom"
              required
              value={draft.name}
              onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))}
              error={error}
            />
            <TextField
              label="Places"
              type="number"
              min="1"
              value={draft.capacity}
              onChange={(event) => setDraft((current) => ({ ...current, capacity: event.target.value }))}
            />
          </div>
          <Button type="submit" icon={DoorOpen} iconPosition="left" loading={saving} disabled={saving} className="self-start">
            Ajouter
          </Button>
        </form>
        <ActionError error={failure} />
      </div>
    </Dialog>
  )
}

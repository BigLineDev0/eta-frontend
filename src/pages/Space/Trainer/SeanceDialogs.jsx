import { CalendarClock, CalendarPlus, CalendarSync, CalendarX } from 'lucide-react'
import { useState } from 'react'
import { Dialog } from '@/components/app/Dialog'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { SelectField, TextAreaField, TextField } from '@/components/ui/form/Inputs'
import { DELIVERY_MODES } from '@/config/statusLabels'
import { addDays, formatDateShort, formatDayLong, formatTime, TODAY } from '@/demo/time'
import { isoDay } from '@/services/spaceFormat'
import { cancelSeance, createSeance, generateSeances, postponeSeance } from '@/services/trainerService'
import { ActionError } from '../Team/teamLive'

/**
 * Planification des séances (PLN-001, PLN-003) : planifier, annuler, reporter, générer d'après le rythme
 * de la session. Le serveur contrôle le périmètre, les chevauchements (409) et notifie les apprenants.
 */

const MODE_OPTIONS = Object.entries(DELIVERY_MODES).map(([value, label]) => ({ value, label }))

/** « 2027-01-12 » + « 09:30 » → Date locale ; `null` si incomplet. */
const toDateTime = (day, time) => (day && time ? new Date(`${day}T${time}`) : null)

/** Contrôles communs : date, heures, fin après le début, pas dans le passé. */
function checkSlot({ day, start, end }) {
  const errors = {}
  if (!day) errors.day = 'Choisissez la date.'
  if (!start) errors.start = 'Heure de début ?'
  if (!end) errors.end = 'Heure de fin ?'
  const startsAt = toDateTime(day, start)
  const endsAt = toDateTime(day, end)
  if (startsAt && endsAt && endsAt <= startsAt) errors.end = 'La fin doit suivre le début.'
  if (startsAt && startsAt <= new Date()) errors.day = 'Choisissez un créneau à venir.'
  return { errors, startsAt, endsAt }
}

const slotLabel = (seance) => `${formatDayLong(seance.start)} · ${formatTime(seance.start)} – ${formatTime(seance.end)}`

function useSubmit(run) {
  const [saving, setSaving] = useState(false)
  const [failure, setFailure] = useState(null)
  const submit = async (...args) => {
    setSaving(true)
    setFailure(null)
    try {
      await run(...args)
    } catch (error) {
      setFailure(error)
    } finally {
      setSaving(false)
    }
  }
  return { saving, failure, submit }
}

function Footer({ formId, saving, label, savingLabel, icon, onClose, disabled = false }) {
  return (
    <>
      <Button variant="ghost" onClick={onClose}>
        Annuler
      </Button>
      <Button type="submit" form={formId} icon={icon} iconPosition="left" loading={saving} disabled={saving || disabled}>
        {saving ? savingLabel : label}
      </Button>
    </>
  )
}

/** Champs date + horaires, alignés sur une ligne à partir de la tablette. */
function SlotFields({ values, errors, onChange }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1.4fr_1fr_1fr]">
      <TextField label="Date" type="date" required min={isoDay(TODAY)} value={values.day} onChange={onChange('day')} error={errors.day} />
      <TextField label="Début" type="time" required value={values.start} onChange={onChange('start')} error={errors.start} />
      <TextField label="Fin" type="time" required value={values.end} onChange={onChange('end')} error={errors.end} />
    </div>
  )
}

/* ---------- Planifier ---------- */

export function ScheduleSeanceDialog({ cohorts, onClose, onDone }) {
  const first = cohorts[0]
  const [values, setValues] = useState({
    cohortId: String(first.id),
    moduleId: '',
    title: '',
    day: '',
    start: first.startTime,
    end: first.endTime,
    mode: first.deliveryMode,
    onlineUrl: '',
  })
  const [errors, setErrors] = useState({})
  const cohort = cohorts.find((item) => String(item.id) === values.cohortId) ?? first
  const onChange = (name) => (event) => {
    const value = event.target.value
    setValues((current) => {
      if (name !== 'cohortId') return { ...current, [name]: value }
      // Changement de promotion : horaires et modalité habituels de la nouvelle promotion.
      const next = cohorts.find((item) => String(item.id) === value)
      return { ...current, cohortId: value, moduleId: '', start: next.startTime, end: next.endTime, mode: next.deliveryMode }
    })
  }

  const { saving, failure, submit } = useSubmit(async () => {
    const { errors: slotErrors, startsAt, endsAt } = checkSlot(values)
    const nextErrors = { ...slotErrors }
    if (values.mode !== 'presentiel' && values.onlineUrl && !/^https?:\/\//.test(values.onlineUrl.trim())) {
      nextErrors.onlineUrl = 'Adresse complète attendue (https://…).'
    }
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return
    const result = await createSeance({
      cohortId: cohort.id,
      moduleId: values.moduleId,
      title: values.title.trim(),
      startsAt,
      endsAt,
      deliveryMode: values.mode,
      onlineUrl: values.mode === 'presentiel' ? '' : values.onlineUrl.trim(),
    })
    onDone(result, cohort)
  })

  return (
    <Dialog
      open
      onClose={onClose}
      side
      title="Planifier une séance"
      description="Les apprenants de la session sont notifiés dès l’enregistrement."
      footer={
        <Footer
          formId="schedule-form"
          saving={saving}
          label="Planifier"
          savingLabel="Enregistrement…"
          icon={CalendarPlus}
          onClose={onClose}
        />
      }
    >
      <form
        id="schedule-form"
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          submit()
        }}
        className="flex flex-col gap-5"
      >
        {cohorts.length > 1 && (
          <SelectField
            label="Session"
            required
            value={values.cohortId}
            onChange={onChange('cohortId')}
            options={cohorts.map((item) => ({ value: String(item.id), label: `${item.label} · ${item.course}` }))}
          />
        )}
        <SelectField
          label="Module du programme"
          value={values.moduleId}
          onChange={onChange('moduleId')}
          placeholder="Aucun module en particulier"
          options={cohort.modules.map((module) => ({ value: String(module.id), label: `${module.index + 1}. ${module.title}` }))}
        />
        <TextField
          label="Intitulé"
          value={values.title}
          onChange={onChange('title')}
          maxLength={160}
          hint="Facultatif : par défaut, le titre du module."
        />
        <SlotFields values={values} errors={errors} onChange={onChange} />
        <SelectField label="Modalité" required value={values.mode} onChange={onChange('mode')} options={MODE_OPTIONS} />
        {values.mode === 'presentiel' ? (
          <p className="text-caption text-muted">
            {cohort.room ? `Salle habituelle : ${cohort.room}.` : 'Salle à confirmer par l’équipe.'}
          </p>
        ) : (
          <TextField
            label="Lien de la classe en ligne"
            type="url"
            value={values.onlineUrl}
            onChange={onChange('onlineUrl')}
            error={errors.onlineUrl}
            hint="Communiqué aux apprenants avec la séance."
          />
        )}
        <ActionError error={failure} />
      </form>
    </Dialog>
  )
}

/* ---------- Annuler ---------- */

export function CancelSeanceDialog({ seance, onClose, onDone }) {
  const [reason, setReason] = useState('')
  const [error, setError] = useState(null)
  const { saving, failure, submit } = useSubmit(async () => {
    if (reason.trim().length < 5) {
      setError('Indiquez le motif en quelques mots.')
      return
    }
    setError(null)
    onDone(await cancelSeance(seance.id, reason.trim()))
  })
  return (
    <Dialog
      open
      onClose={onClose}
      title="Annuler la séance ?"
      description={`${seance.promotionLabel ?? ''} · ${seance.title}`}
      footer={
        <Footer
          formId="cancel-seance-form"
          saving={saving}
          label="Annuler la séance"
          savingLabel="Annulation…"
          icon={CalendarX}
          onClose={onClose}
        />
      }
    >
      <form
        id="cancel-seance-form"
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          submit()
        }}
        className="flex flex-col gap-5"
      >
        <p className="text-small text-text">{slotLabel(seance)}</p>
        <p className="text-small text-muted">
          Les apprenants sont prévenus de l’annulation. Le motif reste interne : il n’apparaît pas dans leur espace.
        </p>
        <TextAreaField label="Motif" required rows={3} value={reason} onChange={(event) => setReason(event.target.value)} error={error} />
        <ActionError error={failure} />
      </form>
    </Dialog>
  )
}

/* ---------- Reporter ---------- */

export function PostponeSeanceDialog({ seance, onClose, onDone }) {
  const pad = (date) => `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
  const [values, setValues] = useState({ day: '', start: pad(seance.start), end: pad(seance.end), reason: '' })
  const [errors, setErrors] = useState({})
  const onChange = (name) => (event) => setValues((current) => ({ ...current, [name]: event.target.value }))
  const { saving, failure, submit } = useSubmit(async () => {
    const { errors: slotErrors, startsAt, endsAt } = checkSlot(values)
    const nextErrors = { ...slotErrors }
    if (values.reason.trim().length < 5) nextErrors.reason = 'Indiquez le motif en quelques mots.'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return
    onDone(await postponeSeance(seance.id, { startsAt, endsAt, reason: values.reason.trim() }))
  })
  return (
    <Dialog
      open
      onClose={onClose}
      title="Reporter la séance"
      description={`${seance.promotionLabel ?? ''} · ${seance.title}`}
      footer={
        <Footer formId="postpone-form" saving={saving} label="Reporter" savingLabel="Report…" icon={CalendarSync} onClose={onClose} />
      }
    >
      <form
        id="postpone-form"
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          submit()
        }}
        className="flex flex-col gap-5"
      >
        <p className="text-small text-muted">
          Prévue le <span className="font-semibold text-text">{slotLabel(seance)}</span>. Elle sera marquée « reportée » et une nouvelle
          séance sera créée au créneau choisi ; les apprenants sont prévenus.
        </p>
        <SlotFields values={values} errors={errors} onChange={onChange} />
        <TextAreaField
          label="Motif"
          required
          rows={2}
          value={values.reason}
          onChange={onChange('reason')}
          error={errors.reason}
          hint="Interne : il n’apparaît pas dans l’espace des apprenants."
        />
        <ActionError error={failure} />
      </form>
    </Dialog>
  )
}

/* ---------- Générer d'après le rythme de la session ---------- */

export function GenerateSeancesDialog({ cohorts, onClose, onDone }) {
  const [values, setValues] = useState({ cohortId: String(cohorts[0].id), from: isoDay(addDays(TODAY, 1)), to: isoDay(addDays(TODAY, 28)) })
  const [errors, setErrors] = useState({})
  const [preview, setPreview] = useState(null)
  const cohort = cohorts.find((item) => String(item.id) === values.cohortId) ?? cohorts[0]
  const onChange = (name) => (event) => {
    setPreview(null)
    setValues((current) => ({ ...current, [name]: event.target.value }))
  }
  const hasRhythm = cohort.weekdays.length > 0 && cohort.startTime && cohort.endTime

  const { saving, failure, submit } = useSubmit(async () => {
    const nextErrors = {}
    if (!values.from) nextErrors.from = 'Date de début ?'
    if (!values.to) nextErrors.to = 'Date de fin ?'
    if (values.from && values.to && values.to < values.from) nextErrors.to = 'La fin doit suivre le début.'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return
    const request = { cohortId: cohort.id, from: values.from, to: values.to }
    if (!preview) {
      setPreview(await generateSeances({ ...request, dryRun: true }))
      return
    }
    onDone(await generateSeances({ ...request, dryRun: false }), cohort)
  })

  return (
    <Dialog
      open
      onClose={onClose}
      side
      title="Générer les séances d’une période"
      description="D’après les jours et horaires habituels de la session. Un aperçu est présenté avant toute création."
      footer={
        <Footer
          formId="generate-form"
          saving={saving}
          label={preview ? `Créer ${preview.planned.length} séance${preview.planned.length > 1 ? 's' : ''}` : 'Voir l’aperçu'}
          savingLabel={preview ? 'Création…' : 'Calcul…'}
          icon={CalendarClock}
          onClose={onClose}
          disabled={!hasRhythm || (preview && preview.planned.length === 0)}
        />
      }
    >
      <form
        id="generate-form"
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          submit()
        }}
        className="flex flex-col gap-5"
      >
        {cohorts.length > 1 && (
          <SelectField
            label="Session"
            required
            value={values.cohortId}
            onChange={onChange('cohortId')}
            options={cohorts.map((item) => ({ value: String(item.id), label: `${item.label} · ${item.course}` }))}
          />
        )}
        {!hasRhythm && (
          <Alert tone="warning" title="Rythme non défini">
            Les jours et horaires habituels de cette session ne sont pas renseignés : demandez-les à l’équipe pédagogique, ou planifiez les
            séances une à une.
          </Alert>
        )}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <TextField label="Du" type="date" required value={values.from} onChange={onChange('from')} error={errors.from} />
          <TextField label="Au" type="date" required value={values.to} onChange={onChange('to')} error={errors.to} />
        </div>
        {preview && <GeneratePreview preview={preview} />}
        <ActionError error={failure} />
      </form>
    </Dialog>
  )
}

function GeneratePreview({ preview }) {
  return (
    <section aria-label="Aperçu" className="flex flex-col gap-3 rounded-lg border border-line bg-surface p-4">
      <p className="text-small font-semibold text-text">
        {preview.planned.length === 0
          ? 'Aucune séance à créer sur cette période.'
          : `${preview.planned.length} séance${preview.planned.length > 1 ? 's' : ''} à créer`}
      </p>
      {preview.planned.length > 0 && (
        <ul className="flex max-h-56 flex-col gap-1 overflow-y-auto text-caption text-text">
          {preview.planned.map((slot) => (
            <li key={slot.start.toISOString()} className="tabular">
              {formatDateShort(slot.start)} · {formatTime(slot.start)} – {formatTime(slot.end)}
              {slot.warnings.length > 0 && <span className="text-warning"> · {slot.warnings.join(' ')}</span>}
            </li>
          ))}
        </ul>
      )}
      {preview.skipped.length > 0 && (
        <div className="flex flex-col gap-1">
          <p className="text-caption font-semibold text-muted">
            {preview.skipped.length} créneau{preview.skipped.length > 1 ? 'x' : ''} écarté{preview.skipped.length > 1 ? 's' : ''}
          </p>
          <ul className="flex flex-col gap-0.5 text-caption text-muted">
            {preview.skipped.slice(0, 6).map((slot) => (
              <li key={slot.start.toISOString()} className="tabular">
                {formatDateShort(slot.start)} · {slot.reason}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}

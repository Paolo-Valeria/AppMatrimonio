import { useId, useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from 'react'
import { form, formErrors } from '../../content/prenotazioni'
import ui from '../home/ui/ui.module.css'
import { RsvpSuccess } from './RsvpSuccess'
import { emptyValues, LIMITS, toRow, validate, type RsvpErrors, type RsvpField, type RsvpValues } from './validation'
import styles from './rsvp.module.css'

type Status = { kind: 'idle' } | { kind: 'sending' } | { kind: 'failed'; message: string } | { kind: 'sent'; nome: string }

/** Supabase lives in its own chunk: fetched when the guest starts filling in the form. */
const loadSaver = () => import('./saveRsvp')

/**
 * One guest per submission: name, surname, phone and/or email, notes.
 * Errors appear after the first attempt and update while the guest corrects
 * them; the summary at the top lists them and takes the focus.
 */
export function RsvpForm() {
  const [values, setValues] = useState<RsvpValues>(emptyValues)
  const [errors, setErrors] = useState<RsvpErrors>({})
  const [attempted, setAttempted] = useState(false)
  const [status, setStatus] = useState<Status>({ kind: 'idle' })
  const summary = useRef<HTMLDivElement>(null)
  const honeypot = useRef<HTMLInputElement>(null)
  const ids = useId()

  if (status.kind === 'sent') {
    return (
      <RsvpSuccess
        nome={status.nome}
        onAnother={() => {
          setValues(emptyValues)
          setErrors({})
          setAttempted(false)
          setStatus({ kind: 'idle' })
        }}
      />
    )
  }

  const update = (field: RsvpField) => (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const target = event.target
    const next = { ...values, [field]: target instanceof HTMLInputElement && target.type === 'checkbox' ? target.checked : target.value }
    setValues(next)
    if (attempted) setErrors(validate(next))
    if (status.kind === 'failed') setStatus({ kind: 'idle' })
  }

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (status.kind === 'sending') return

    // Bots fill every field, people never see this one: pretend it worked.
    if (honeypot.current?.value) {
      setStatus({ kind: 'sent', nome: values.nome.trim() })
      return
    }

    const found = validate(values)
    setAttempted(true)
    setErrors(found)
    if (Object.keys(found).length > 0) {
      requestAnimationFrame(() => summary.current?.focus())
      return
    }

    setStatus({ kind: 'sending' })
    const { saveRsvp } = await loadSaver()
    const result = await saveRsvp(toRow(values))
    if (result.ok) {
      setStatus({ kind: 'sent', nome: values.nome.trim() })
      return
    }
    const message =
      result.reason === 'network' ? formErrors.network : result.reason === 'server' ? formErrors.server : formErrors.notConfigured
    setStatus({ kind: 'failed', message })
  }

  const errorList = Object.entries(errors).filter(
    // The "at least one contact" message is shown once, not twice.
    ([field, message]) => !(field === 'email' && message === formErrors.contatto),
  ) as [RsvpField, string][]
  const sending = status.kind === 'sending'
  const missingContact = errors.telefono === formErrors.contatto
  /** The "at least one contact" message goes under the pair of fields, not under each. */
  const fieldError = (field: 'telefono' | 'email') => (missingContact ? undefined : errors[field])
  const fieldId = (field: RsvpField) => `${ids}-${field}`

  return (
    <form className={styles.form} noValidate onSubmit={onSubmit} onFocus={() => void loadSaver()} aria-busy={sending}>
      <p className={styles.intro}>{form.intro}</p>

      {errorList.length > 0 && (
        <div ref={summary} className={styles.summary} tabIndex={-1} role="alert">
          <p>{formErrors.summary}</p>
          <ul>
            {errorList.map(([field, message]) => (
              <li key={field}>
                <a href={`#${fieldId(field)}`}>{message}</a>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className={styles.row}>
        <Field id={fieldId('nome')} label={form.labels.nome} required error={errors.nome}>
          <input
            id={fieldId('nome')}
            name="given-name"
            autoComplete="given-name"
            value={values.nome}
            onChange={update('nome')}
            maxLength={LIMITS.name}
            required
            aria-invalid={Boolean(errors.nome)}
            aria-describedby={errors.nome ? `${fieldId('nome')}-error` : undefined}
          />
        </Field>
        <Field id={fieldId('cognome')} label={form.labels.cognome} required error={errors.cognome}>
          <input
            id={fieldId('cognome')}
            name="family-name"
            autoComplete="family-name"
            value={values.cognome}
            onChange={update('cognome')}
            maxLength={LIMITS.name}
            required
            aria-invalid={Boolean(errors.cognome)}
            aria-describedby={errors.cognome ? `${fieldId('cognome')}-error` : undefined}
          />
        </Field>
      </div>

      <fieldset className={styles.contact} aria-describedby={`${ids}-contact-hint`}>
        <legend className={styles.legend}>Recapito</legend>
        <p id={`${ids}-contact-hint`} className={styles.hint}>
          {form.contactHint}
        </p>
        <div className={styles.row}>
          <Field id={fieldId('telefono')} label={form.labels.telefono} error={fieldError('telefono')} invalid={Boolean(errors.telefono)}>
            <input
              id={fieldId('telefono')}
              type="tel"
              name="tel"
              autoComplete="tel"
              inputMode="tel"
              value={values.telefono}
              onChange={update('telefono')}
              maxLength={24}
              aria-invalid={Boolean(errors.telefono)}
              aria-describedby={errors.telefono ? (missingContact ? `${ids}-contact-error` : `${fieldId('telefono')}-error`) : undefined}
            />
          </Field>
          <Field id={fieldId('email')} label={form.labels.email} error={fieldError('email')} invalid={Boolean(errors.email)}>
            <input
              id={fieldId('email')}
              type="email"
              name="email"
              autoComplete="email"
              inputMode="email"
              spellCheck={false}
              value={values.email}
              onChange={update('email')}
              maxLength={LIMITS.email}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? (missingContact ? `${ids}-contact-error` : `${fieldId('email')}-error`) : undefined}
            />
          </Field>
        </div>
        {missingContact && (
          <p id={`${ids}-contact-error`} className={styles.error}>
            {formErrors.contatto}
          </p>
        )}
      </fieldset>

      <Field
        id={fieldId('note')}
        label={form.labels.note}
        error={errors.note}
        aside={
          <span className={styles.counter} data-near={values.note.length > LIMITS.note * 0.9}>
            {values.note.length}/{LIMITS.note}
          </span>
        }
      >
        <textarea
          id={fieldId('note')}
          name="note"
          rows={4}
          value={values.note}
          onChange={update('note')}
          maxLength={LIMITS.note}
          placeholder={form.notePlaceholder}
          aria-invalid={Boolean(errors.note)}
          aria-describedby={errors.note ? `${fieldId('note')}-error` : undefined}
        />
      </Field>

      {/* Honeypot: invisible to people and screen readers, tempting to bots. */}
      <div className={styles.trap} aria-hidden="true">
        <label>
          Sito web
          <input ref={honeypot} type="text" name="sito-web" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <div className={styles.consent} data-invalid={Boolean(errors.consenso)}>
        <input
          id={fieldId('consenso')}
          type="checkbox"
          checked={values.consenso}
          onChange={update('consenso')}
          required
          aria-invalid={Boolean(errors.consenso)}
          aria-describedby={errors.consenso ? `${fieldId('consenso')}-error` : undefined}
        />
        <label htmlFor={fieldId('consenso')}>
          {form.labels.consenso}{' '}
          <a href="#privacy" className={styles.inlineLink}>
            Informativa privacy
          </a>
        </label>
        {errors.consenso && (
          <p id={`${fieldId('consenso')}-error`} className={styles.error}>
            {errors.consenso}
          </p>
        )}
      </div>

      <p className={styles.status} role="status">
        {status.kind === 'failed' ? status.message : sending ? form.sending : ''}
      </p>

      <button type="submit" className={`${ui.button} ${styles.submit}`} disabled={sending} data-sending={sending}>
        <span className={styles.submitLabel}>{sending ? form.sending : form.submit}</span>
        <span className={styles.submitShine} aria-hidden="true" />
      </button>

      <p className={styles.requiredNote}>
        <span aria-hidden="true">*</span> {form.required}
      </p>
    </form>
  )
}

interface FieldProps {
  id: string
  label: string
  required?: boolean
  error?: string
  /** Red outline without a message of its own (the message is shown elsewhere). */
  invalid?: boolean
  aside?: ReactNode
  children: ReactNode
}

/** Label, glass input with a golden line drawn on focus, message under it. */
function Field({ id, label, required, error, invalid, aside, children }: FieldProps) {
  return (
    <div className={styles.field} data-invalid={Boolean(error) || Boolean(invalid)}>
      <div className={styles.labelRow}>
        <label htmlFor={id} className={styles.label}>
          {label}
          {required && (
            <span className={styles.star} aria-hidden="true">
              {' '}
              *
            </span>
          )}
        </label>
        {aside}
      </div>
      <div className={styles.control}>
        {children}
        <span className={styles.focusLine} aria-hidden="true" />
      </div>
      {error && (
        <p id={`${id}-error`} className={styles.error}>
          {error}
        </p>
      )}
    </div>
  )
}

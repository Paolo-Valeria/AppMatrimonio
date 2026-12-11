import { formErrors } from '../../content/prenotazioni'

/** What the guest typed, as typed. */
export interface RsvpValues {
  nome: string
  cognome: string
  telefono: string
  email: string
  note: string
  consenso: boolean
}

/** What is saved: trimmed, normalized, empty contacts as null. */
export interface RsvpRow {
  nome: string
  cognome: string
  telefono: string | null
  email: string | null
  note: string | null
  consenso_privacy: true
}

export type RsvpField = 'nome' | 'cognome' | 'telefono' | 'email' | 'note' | 'consenso'
export type RsvpErrors = Partial<Record<RsvpField, string>>

export const emptyValues: RsvpValues = {
  nome: '',
  cognome: '',
  telefono: '',
  email: '',
  note: '',
  consenso: false,
}

export const LIMITS = { name: 60, email: 254, note: 1000 } as const

/** Same rules as the database constraints (supabase/migrations). */
const PHONE = /^\+?[0-9]{6,15}$/
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

/** "+39 333-123.45 67" → "+393331234567"; a leading 00 becomes +. */
export function normalizePhone(value: string) {
  const compact = value.replace(/[\s.\-()/]/g, '')
  return compact.startsWith('00') ? `+${compact.slice(2)}` : compact
}

export function validate(values: RsvpValues): RsvpErrors {
  const errors: RsvpErrors = {}
  const nome = values.nome.trim()
  const cognome = values.cognome.trim()
  const telefono = normalizePhone(values.telefono.trim())
  const email = values.email.trim()

  if (!nome || nome.length > LIMITS.name) errors.nome = formErrors.nome
  if (!cognome || cognome.length > LIMITS.name) errors.cognome = formErrors.cognome

  if (!telefono && !email) {
    errors.telefono = formErrors.contatto
    errors.email = formErrors.contatto
  } else {
    if (telefono && !PHONE.test(telefono)) errors.telefono = formErrors.telefono
    if (email && (email.length > LIMITS.email || !EMAIL.test(email))) errors.email = formErrors.email
  }

  if (values.note.trim().length > LIMITS.note) errors.note = formErrors.note
  if (!values.consenso) errors.consenso = formErrors.consenso
  return errors
}

/** Call only when `validate(values)` returned no errors. */
export function toRow(values: RsvpValues): RsvpRow {
  const telefono = normalizePhone(values.telefono.trim())
  const email = values.email.trim().toLowerCase()
  const note = values.note.trim()
  return {
    nome: values.nome.trim(),
    cognome: values.cognome.trim(),
    telefono: telefono || null,
    email: email || null,
    note: note || null,
    consenso_privacy: true,
  }
}

import type { AdminVisit, Paginated, VisitFormErrors, VisitPage } from '~/types/admin'
import { isValidIsoDate } from '~/utils/openingHours'
import { normalizePhoneHref } from '~/utils/safeContactUrl'
import { CLIENT_LIMITS } from '~/utils/clients'

/** Règles communes des passages : lecture tolérante de l'API, montant, contrôle du formulaire. */

export const MAX_AMOUNT = 10_000_000

/** Le montant tapé (« 15 000 », « 15000 ») devient « 15000 ». Vide si ce n'est pas un nombre entier. */
export function cleanAmount(value: string): string {
  const compact = String(value ?? '').replace(/[\s  ]/g, '')
  return /^\d{1,9}$/.test(compact) ? String(Number(compact)) : ''
}

/** Somme de montants en texte (les montants invalides comptent pour 0). */
export function sumAmounts(values: Array<string | null | undefined>): number {
  return values.reduce<number>((sum, value) => {
    const amount = Number(value)
    return Number.isFinite(amount) ? sum + amount : sum
  }, 0)
}

/* ---------- Lecture tolérante de l'API ---------- */

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : typeof value === 'number' ? String(value) : ''
}

function positiveInt(value: unknown): number | null {
  const number = Number(value)
  return Number.isInteger(number) && number >= 1 ? number : null
}

function unwrap(payload: unknown): Record<string, unknown> | null {
  const inner = payload && typeof payload === 'object' && 'data' in payload ? (payload as { data: unknown }).data : null
  const record = inner && typeof inner === 'object' && !Array.isArray(inner) ? inner : payload
  return record && typeof record === 'object' && !Array.isArray(record) ? (record as Record<string, unknown>) : null
}

function nested(raw: Record<string, unknown>, key: string): Record<string, unknown> | null {
  const value = raw[key]
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : null
}

/**
 * Un passage venu de l'API. Les noms peuvent arriver à plat (`client_name`) ou dans un objet (`client: { id, name }`).
 * Null si l'essentiel manque (identifiant, client, date).
 */
export function normalizeVisit(payload: unknown): AdminVisit | null {
  const raw = unwrap(payload)
  if (!raw) return null

  const client = nested(raw, 'client')
  const service = nested(raw, 'service')
  const staff = nested(raw, 'staff') ?? nested(raw, 'employee')

  const id = positiveInt(raw.id)
  const clientId = positiveInt(raw.client_id ?? client?.id)
  const visitedOn = text(raw.visited_on ?? raw.date)
  if (!id || !clientId || !/^\d{4}-\d{2}-\d{2}/.test(visitedOn)) return null

  const amount = text(raw.amount)
  const discount = text(raw.discount_amount)

  return {
    id,
    client_id: clientId,
    client_name: text(raw.client_name) || text(client?.name) || 'Client',
    client_phone: text(raw.client_phone) || text(client?.phone),
    service_id: positiveInt(raw.service_id ?? service?.id),
    service_name: text(raw.service_name) || text(service?.name) || 'Soin',
    staff_id: positiveInt(raw.staff_id ?? staff?.id),
    staff_name: text(raw.staff_name) || text(staff?.name) || '—',
    amount: Number.isFinite(Number(amount)) && amount !== '' ? amount : '0',
    visited_on: visitedOn.slice(0, 10),
    reservation_id: positiveInt(raw.reservation_id),
    subscription_id: positiveInt(raw.subscription_id),
    discount_amount: discount !== '' && Number.isFinite(Number(discount)) && Number(discount) > 0 ? discount : null,
    referral_tier_id: positiveInt(raw.referral_tier_id),
    payment_method: (['mixx', 'moov', 'xpress', 'card', 'cash'] as const).find(method => method === raw.payment_method) ?? null,
    created_at: text(raw.created_at) || null
  }
}

/** Page de passages : `{ data, meta }` avec `meta.total_amount` (somme de tous les passages filtrés), ou simple tableau. */
export function normalizeVisits(payload: unknown, fallbackPerPage = 10): VisitPage | null {
  const container = payload as { data?: unknown; meta?: Record<string, unknown> } | unknown[] | null
  const rows = Array.isArray(container) ? container : Array.isArray(container?.data) ? container.data : null
  if (!rows) return null

  const data = rows.map(row => normalizeVisit(row)).filter((row): row is AdminVisit => row !== null)
  const meta = (!Array.isArray(container) && container?.meta) || {}
  const total = Number(meta.total)
  const totalAmount = text(meta.total_amount)

  const base: Paginated<AdminVisit>['meta'] = {
    current_page: Number(meta.current_page) || 1,
    last_page: Number(meta.last_page) || 1,
    per_page: Number(meta.per_page) || fallbackPerPage,
    total: Number.isFinite(total) && total >= 0 ? total : data.length
  }

  return {
    data,
    meta: { ...base, total_amount: totalAmount !== '' && Number.isFinite(Number(totalAmount)) ? totalAmount : null }
  }
}

/* ---------- Contrôle du formulaire ---------- */

export type VisitFormValues = {
  /** « existing » : un client déjà enregistrée ; « new » : on la crée en même temps. */
  mode: 'existing' | 'new'
  client_id: number | null
  name: string
  phone: string
  service_id: number | null
  staff_id: number | null
  amount: string
  date: string
}

export function validateVisitForm(values: VisitFormValues, today: string): VisitFormErrors {
  const errors: VisitFormErrors = {}

  if (values.mode === 'existing') {
    if (!values.client_id) errors.client = 'Choisissez le client, ou créez-la.'
  } else {
    const name = values.name.trim()
    if (!name) errors.name = 'Indiquez le nom du client.'
    else if (name.length < 2) errors.name = 'Ce nom est trop court.'
    else if (name.length > CLIENT_LIMITS.name) errors.name = `Ce nom est trop long (${CLIENT_LIMITS.name} caractères au maximum).`

    const phone = values.phone.trim()
    if (!phone) errors.phone = 'Indiquez un numéro de téléphone.'
    else if (!normalizePhoneHref(phone)) errors.phone = 'Ce numéro n’est pas valide. Exemple : +228 90 00 00 00.'
  }

  if (!values.service_id) errors.service_id = 'Choisissez le soin.'
  if (values.staff_id === null) errors.staff_id = 'Choisissez l’employé.'

  const typed = String(values.amount ?? '').trim()
  if (!typed) errors.amount = 'Indiquez le montant. Mettez 0 si le soin est offert.'
  else if (!cleanAmount(typed)) errors.amount = 'Le montant doit être un nombre entier, sans virgule. Exemple : 15000.'
  else if (Number(cleanAmount(typed)) > MAX_AMOUNT) errors.amount = 'Ce montant est trop grand. Vérifiez-le.'

  if (!values.date) errors.date = 'Choisissez la date.'
  else if (!isValidIsoDate(values.date)) errors.date = 'Cette date n’est pas valide.'
  else if (values.date > today) errors.date = 'Un passage ne peut pas être dans le futur.'

  return errors
}

export function mapVisitApiErrors(fieldErrors: Record<string, string[]>): VisitFormErrors {
  const errors: VisitFormErrors = {}

  for (const [rawKey, messages] of Object.entries(fieldErrors)) {
    const message = Array.isArray(messages) ? messages[0] : undefined
    if (!message) continue

    const key = rawKey.split('.')[0] ?? rawKey
    if (key === 'client_id') errors.client ??= message
    else if (key === 'service_id' || key === 'staff_id' || key === 'amount' || key === 'date' || key === 'subscription_id' || key === 'referral_tier_id') errors[key] ??= message
    else if (key === 'name' || key === 'phone') errors[key] ??= message
  }

  return errors
}

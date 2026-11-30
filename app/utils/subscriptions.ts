import type {
  AdminPackage,
  AdminSubscription,
  PackageFormErrors,
  PackageService,
  Paginated,
  PublicPackage,
  SubscriptionFormErrors,
  SubscriptionPage,
  SubscriptionState
} from '~/types/admin'
import { cleanAmount, MAX_AMOUNT } from '~/utils/visits'
import { dateToIso, isoToDate, isValidIsoDate } from '~/utils/openingHours'

/**
 * Règles communes des forfaits et des abonnements (abonnement = un forfait vendu à un client).
 *
 * - Une « séance » = une venue du client. Plusieurs soins le même jour comptent pour une seule séance :
 *   c'est ce qui permet « coupe + barbe » dans la même séance, ou une offre combinée d'une seule séance.
 * - Le forfait est recopié dans l'abonnement à la vente : modifier le forfait ensuite ne change pas les abonnements déjà vendus.
 */

export const PACKAGE_LIMITS = { name: 80, description: 200, sessionsMax: 100, validityMax: 730, note: 500 }

/** Nombre maximum de forfaits affichés en même temps sur le site public. */

/* ---------- Dates ---------- */

export function addDays(iso: string, days: number): string {
  const date = isoToDate(iso)
  date.setDate(date.getDate() + days)
  return dateToIso(date)
}

/** Dernier jour valable, inclus : un forfait de 30 jours commencé le 1er novembre vaut jusqu'au 30 novembre. */
export function lastValidDay(startsOn: string, validityDays: number): string {
  return addDays(startsOn, Math.max(1, validityDays) - 1)
}

/** Nombre de jours entre deux dates (aujourd'hui → dernier jour valable) : 0 = c'est le dernier jour. */
export function daysUntil(endsOn: string, today: string): number {
  return Math.round((isoToDate(endsOn).getTime() - isoToDate(today).getTime()) / 86_400_000)
}

/** Un abonnement en cours qui se termine dans la semaine : on le signale. */
export const EXPIRES_SOON_DAYS = 7

/* ---------- État d'un abonnement ---------- */

export function sessionsLeft(subscription: Pick<AdminSubscription, 'sessions_total' | 'sessions_used'>): number {
  return Math.max(0, subscription.sessions_total - subscription.sessions_used)
}

/** Ce qui est affiché : annulé, séances toutes utilisées, expiré (dernier jour dépassé) ou en cours. */
export function subscriptionState(subscription: AdminSubscription, today: string): SubscriptionState {
  if (subscription.cancelled_on) return 'cancelled'
  if (sessionsLeft(subscription) === 0) return 'used_up'
  if (today > subscription.ends_on) return 'expired'
  return 'active'
}

export const SUBSCRIPTION_STATES: Record<SubscriptionState, { label: string; badge: 'ok' | 'warn' | 'off' | 'error' }> = {
  active: { label: 'En cours', badge: 'ok' },
  used_up: { label: 'Séances utilisées', badge: 'off' },
  expired: { label: 'Expiré', badge: 'warn' },
  cancelled: { label: 'Annulé', badge: 'error' }
}

export function coversService(subscription: Pick<AdminSubscription, 'services'>, serviceId: number | null): boolean {
  return serviceId !== null && subscription.services.some(service => service.id === serviceId)
}

/**
 * Peut-on utiliser cet abonnement pour un passage à cette date ? Non annulé, dans la période de validité,
 * et il reste une séance (ou une séance déjà utilisée ce même jour : plusieurs soins le même jour = une séance).
 */
export function usableOn(subscription: AdminSubscription, date: string): boolean {
  if (subscription.cancelled_on) return false
  if (date < subscription.starts_on || date > subscription.ends_on) return false
  return sessionsLeft(subscription) > 0 || subscription.used_on.includes(date)
}

export function sessionsLeftLabel(count: number): string {
  if (count <= 0) return 'Aucune séance restante'
  return count === 1 ? '1 séance restante' : `${count} séances restantes`
}

export function sessionsCountLabel(count: number): string {
  return count === 1 ? '1 séance' : `${count} séances`
}

export function validityLabel(days: number): string {
  return days === 1 ? '1 jour' : `${days} jours`
}

/** « Soin A, Soin B » */
export function servicesLabel(services: PackageService[]): string {
  return services.map(service => service.name).join(', ')
}

/* ---------- Lecture tolérante de l'API ---------- */

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : typeof value === 'number' ? String(value) : ''
}

function positiveInt(value: unknown): number | null {
  const number = Number(value)
  return Number.isInteger(number) && number >= 1 ? number : null
}

function nonNegativeInt(value: unknown): number {
  const number = Number(value)
  return Number.isInteger(number) && number >= 0 ? number : 0
}

function flag(value: unknown, fallback: boolean): boolean {
  if (typeof value === 'boolean') return value
  if (value === 1 || value === '1' || value === 'true') return true
  if (value === 0 || value === '0' || value === 'false') return false
  return fallback
}

function unwrap(payload: unknown): Record<string, unknown> | null {
  const inner = payload && typeof payload === 'object' && 'data' in payload ? (payload as { data: unknown }).data : null
  const record = inner && typeof inner === 'object' && !Array.isArray(inner) ? inner : payload
  return record && typeof record === 'object' && !Array.isArray(record) ? (record as Record<string, unknown>) : null
}

function isoDay(value: unknown): string {
  const raw = text(value)
  return /^\d{4}-\d{2}-\d{2}/.test(raw) ? raw.slice(0, 10) : ''
}

/** Les soins arrivent en objets `{ id, name }`, ou en `service_ids` + `service_names`. */
function readServices(raw: Record<string, unknown>): PackageService[] {
  const list = Array.isArray(raw.services) ? raw.services : null

  if (list) {
    return list
      .map((item) => {
        const record = item && typeof item === 'object' ? (item as Record<string, unknown>) : null
        const id = positiveInt(record?.id)
        return id ? { id, name: text(record?.name) || 'Soin' } : null
      })
      .filter((item): item is PackageService => item !== null)
  }

  const ids = Array.isArray(raw.service_ids) ? raw.service_ids : []
  const names = Array.isArray(raw.service_names) ? raw.service_names : []

  return ids
    .map((value, index) => {
      const id = positiveInt(value)
      return id ? { id, name: text(names[index]) || 'Soin' } : null
    })
    .filter((item): item is PackageService => item !== null)
}

/** Le prix d'un forfait : un nombre supérieur à 0 (texte), sinon null = « prix à indiquer à la vente ». */
function readPrice(value: unknown): string | null {
  const raw = text(value)
  const number = Number(raw)
  return raw !== '' && Number.isFinite(number) && number > 0 ? raw : null
}

export function normalizePackage(payload: unknown): AdminPackage | null {
  const raw = unwrap(payload)
  if (!raw) return null

  const id = positiveInt(raw.id)
  const sessions = positiveInt(raw.sessions ?? raw.sessions_count)
  const validity = positiveInt(raw.validity_days)
  if (!id || !sessions || !validity) return null

  return {
    id,
    name: text(raw.name) || 'Forfait',
    description: text(raw.description),
    services: readServices(raw),
    sessions,
    validity_days: validity,
    price: readPrice(raw.price),
    is_active: flag(raw.is_active, true),
    // Un ancien enregistrement sans ce champ n'est pas affiché sur le site.
    show_on_site: flag(raw.is_active, true) && flag(raw.show_on_site, false),
    created_at: text(raw.created_at) || null
  }
}

/** Ce que montre le site public : les forfaits en vente et marqués « sur le site », dans l'ordre de création (aucune limite de nombre). */
export function toPublicPackages(items: AdminPackage[]): PublicPackage[] {
  return items
    .filter(item => item.is_active && item.show_on_site)
    .sort((a, b) => a.id - b.id)
    .map(item => ({
      id: item.id,
      name: item.name,
      description: item.description,
      services: item.services.map(service => service.name),
      sessions: item.sessions,
      validity_days: item.validity_days,
      price: item.price
    }))
}

/** Lecture tolérante de GET /public/packages (liste, ou `{ data: [...] }`). Les lignes illisibles sont ignorées. */
export function normalizePublicPackages(payload: unknown): PublicPackage[] | null {
  const container = payload as { data?: unknown } | unknown[] | null
  const rows = Array.isArray(container) ? container : Array.isArray(container?.data) ? container.data : null
  if (!rows) return null

  const items = rows
    .map((row) => {
      const raw = row && typeof row === 'object' ? (row as Record<string, unknown>) : null
      const id = raw ? positiveInt(raw.id) : null
      const sessions = raw ? positiveInt(raw.sessions ?? raw.sessions_count) : null
      const validity = raw ? positiveInt(raw.validity_days) : null
      const name = raw ? text(raw.name) : ''
      if (!raw || !id || !sessions || !validity || !name) return null

      return {
        id,
        name,
        description: text(raw.description),
        services: readServices(raw).map(service => service.name),
        sessions,
        validity_days: validity,
        price: readPrice(raw.price)
      } satisfies PublicPackage
    })
    .filter((item): item is PublicPackage => item !== null)

  return items
}

type Page<T> = { data: T[]; meta: Paginated<T>['meta']; totalAmount: string | null }

function readPage<T>(payload: unknown, mapRow: (row: unknown) => T | null, fallbackPerPage: number): Page<T> | null {
  const container = payload as { data?: unknown; meta?: Record<string, unknown> } | unknown[] | null
  const rows = Array.isArray(container) ? container : Array.isArray(container?.data) ? container.data : null
  if (!rows) return null

  const data = rows.map(row => mapRow(row)).filter((row): row is T => row !== null)
  const meta = (!Array.isArray(container) && container?.meta) || {}
  const total = Number(meta.total)
  const amount = text(meta.total_amount)

  return {
    data,
    meta: {
      current_page: Number(meta.current_page) || 1,
      last_page: Number(meta.last_page) || 1,
      per_page: Number(meta.per_page) || fallbackPerPage,
      total: Number.isFinite(total) && total >= 0 ? total : data.length
    },
    totalAmount: amount !== '' && Number.isFinite(Number(amount)) ? amount : null
  }
}

export function normalizePackages(payload: unknown, fallbackPerPage = 10): Paginated<AdminPackage> | null {
  const page = readPage(payload, normalizePackage, fallbackPerPage)
  return page ? { data: page.data, meta: page.meta } : null
}

export function normalizeSubscription(payload: unknown): AdminSubscription | null {
  const raw = unwrap(payload)
  if (!raw) return null

  const client = raw.client && typeof raw.client === 'object' ? (raw.client as Record<string, unknown>) : null
  const pack = raw.package && typeof raw.package === 'object' ? (raw.package as Record<string, unknown>) : null

  const id = positiveInt(raw.id)
  const clientId = positiveInt(raw.client_id ?? client?.id)
  const total = positiveInt(raw.sessions_total ?? raw.sessions)
  const startsOn = isoDay(raw.starts_on)
  const endsOn = isoDay(raw.ends_on)
  if (!id || !clientId || !total || !startsOn || !endsOn) return null

  const usedOn = Array.isArray(raw.used_on)
    ? [...new Set(raw.used_on.map(isoDay).filter(Boolean))].sort()
    : []
  const amount = text(raw.amount)

  return {
    id,
    client_id: clientId,
    client_name: text(raw.client_name) || text(client?.name) || 'Client',
    client_phone: text(raw.client_phone) || text(client?.phone),
    package_id: positiveInt(raw.package_id ?? pack?.id),
    package_name: text(raw.package_name) || text(pack?.name) || 'Forfait',
    services: readServices(raw),
    sessions_total: total,
    // Si le serveur ne donne pas le total utilisé, on le déduit des jours d'utilisation.
    sessions_used: raw.sessions_used === undefined ? usedOn.length : nonNegativeInt(raw.sessions_used),
    used_on: usedOn,
    sold_on: isoDay(raw.sold_on) || isoDay(raw.created_at) || startsOn,
    starts_on: startsOn,
    ends_on: endsOn,
    amount: amount !== '' && Number.isFinite(Number(amount)) ? amount : null,
    cancelled_on: isoDay(raw.cancelled_on) || null,
    note: text(raw.note) || null,
    created_at: text(raw.created_at) || null
  }
}

export function normalizeSubscriptions(payload: unknown, fallbackPerPage = 10): SubscriptionPage | null {
  const page = readPage(payload, normalizeSubscription, fallbackPerPage)
  return page ? { data: page.data, meta: { ...page.meta, total_amount: page.totalAmount } } : null
}

/* ---------- Contrôle des formulaires ---------- */

export type PackageFormValues = {
  name: string
  description: string
  service_ids: number[]
  sessions: string
  validity_days: string
  price: string
}

function wholeNumber(value: string): number | null {
  const compact = String(value ?? '').replace(/[\s  ]/g, '')
  return /^\d{1,9}$/.test(compact) ? Number(compact) : null
}

export function validatePackageForm(values: PackageFormValues): PackageFormErrors {
  const errors: PackageFormErrors = {}

  const name = values.name.trim()
  if (!name) errors.name = 'Donnez un nom au forfait.'
  else if (name.length < 2) errors.name = 'Ce nom est trop court.'
  else if (name.length > PACKAGE_LIMITS.name) errors.name = `Ce nom est trop long (${PACKAGE_LIMITS.name} caractères au maximum).`

  if (values.description.trim().length > PACKAGE_LIMITS.description) {
    errors.description = `Ce texte est trop long (${PACKAGE_LIMITS.description} caractères au maximum).`
  }

  if (values.service_ids.length === 0) errors.service_ids = 'Choisissez au moins un soin.'

  const sessions = wholeNumber(values.sessions)
  if (!values.sessions.trim()) errors.sessions = 'Indiquez le nombre de séances.'
  else if (sessions === null || sessions < 1 || sessions > PACKAGE_LIMITS.sessionsMax) {
    errors.sessions = `Le nombre de séances est un nombre entier de 1 à ${PACKAGE_LIMITS.sessionsMax}.`
  }

  const validity = wholeNumber(values.validity_days)
  if (!values.validity_days.trim()) errors.validity_days = 'Indiquez la durée de validité, en jours.'
  else if (validity === null || validity < 1 || validity > PACKAGE_LIMITS.validityMax) {
    errors.validity_days = `La durée est un nombre entier de jours, de 1 à ${PACKAGE_LIMITS.validityMax}.`
  }

  const price = values.price.trim()
  if (price) {
    const clean = cleanAmount(price)
    if (!clean) errors.price = 'Le prix doit être un nombre entier, sans virgule. Exemple : 45000.'
    else if (Number(clean) < 1) errors.price = 'Le prix doit être supérieur à 0. Laissez vide si vous ne le connaissez pas encore.'
    else if (Number(clean) > MAX_AMOUNT) errors.price = 'Ce prix est trop grand. Vérifiez-le.'
  }

  return errors
}

export function mapPackageApiErrors(fieldErrors: Record<string, string[]>): PackageFormErrors {
  const errors: PackageFormErrors = {}

  for (const [rawKey, messages] of Object.entries(fieldErrors)) {
    const message = Array.isArray(messages) ? messages[0] : undefined
    if (!message) continue

    const key = rawKey.split('.')[0] ?? rawKey
    if (key === 'name' || key === 'description' || key === 'sessions' || key === 'validity_days' || key === 'price' || key === 'show_on_site') errors[key] ??= message
    else if (key === 'service_ids' || key === 'services') errors.service_ids ??= message
  }

  return errors
}

export type SubscriptionFormValues = {
  client_id: number | null
  package_id: number | null
  starts_on: string
  amount: string
}

export function validateSubscriptionForm(values: SubscriptionFormValues, today: string): SubscriptionFormErrors {
  const errors: SubscriptionFormErrors = {}

  if (!values.client_id) errors.client = 'Choisissez le client. S’il n’a pas de fiche, créez-la d’abord.'
  if (!values.package_id) errors.package_id = 'Choisissez le forfait.'

  if (!values.starts_on) errors.starts_on = 'Choisissez le premier jour valable.'
  else if (!isValidIsoDate(values.starts_on)) errors.starts_on = 'Cette date n’est pas valide.'
  else if (values.starts_on > today) errors.starts_on = 'L’abonnement ne peut pas commencer dans le futur.'

  const typed = String(values.amount ?? '').trim()
  if (!typed) errors.amount = 'Indiquez le montant payé. Mettez 0 si l’abonnement est offert.'
  else if (!cleanAmount(typed)) errors.amount = 'Le montant doit être un nombre entier, sans virgule. Exemple : 45000.'
  else if (Number(cleanAmount(typed)) > MAX_AMOUNT) errors.amount = 'Ce montant est trop grand. Vérifiez-le.'

  return errors
}

export function mapSubscriptionApiErrors(fieldErrors: Record<string, string[]>): SubscriptionFormErrors {
  const errors: SubscriptionFormErrors = {}

  for (const [rawKey, messages] of Object.entries(fieldErrors)) {
    const message = Array.isArray(messages) ? messages[0] : undefined
    if (!message) continue

    const key = rawKey.split('.')[0] ?? rawKey
    if (key === 'client_id') errors.client ??= message
    else if (key === 'package_id' || key === 'starts_on' || key === 'amount' || key === 'note') errors[key] ??= message
  }

  return errors
}

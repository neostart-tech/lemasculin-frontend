import { CLIENT_BADGES } from '~/data/clientBadges'
import type { ClientBadge, ClientBadgeId } from '~/data/clientBadges'
import type { AdminClient, ClientBadgeErrors, ClientBadgeSettings, ClientFormErrors, ClientSort, Paginated } from '~/types/admin'
import { normalizePhoneHref } from '~/utils/safeContactUrl'

/** Règles communes des clients : lecture tolérante de l'API, badge, contrôle du formulaire, numéros de téléphone. */

export const CLIENT_LIMITS = { name: 100, note: 500 } as const

export const CLIENT_SORTS: { id: ClientSort; label: string; adminOnly: boolean }[] = [
  { id: 'name', label: 'Nom (A à Z)', adminOnly: false },
  { id: 'visits', label: 'Plus de passages', adminOnly: true },
  { id: 'spent', label: 'Plus gros montant', adminOnly: true },
  { id: 'recent', label: 'Passage le plus récent', adminOnly: true }
]

/* ---------- Badge ---------- */

/** Seuils de départ (des exemples) : le gérant les change dans « Régler les badges ». */
export const DEFAULT_BADGE_SETTINGS: ClientBadgeSettings = { loyal_min_visits: 5, vip_min_visits: 12 }

export const BADGE_LIMITS = { min: 1, max: 999 } as const

function wholeNumber(value: unknown): number | null {
  const number = typeof value === 'string' && value.trim() !== '' ? Number(value) : value
  return typeof number === 'number' && Number.isInteger(number) ? number : null
}

/** Lecture tolérante de la réponse du serveur. Null = réponse illisible (on ne remplace jamais les seuils par une valeur inventée). */
export function normalizeBadgeSettings(payload: unknown): ClientBadgeSettings | null {
  const root = typeof payload === 'object' && payload !== null && 'data' in payload && typeof (payload as { data: unknown }).data === 'object' && (payload as { data: unknown }).data !== null
    ? (payload as { data: Record<string, unknown> }).data
    : payload
  if (typeof root !== 'object' || root === null) return null

  const record = root as Record<string, unknown>
  const loyal = wholeNumber(record.loyal_min_visits)
  const vip = wholeNumber(record.vip_min_visits)
  if (loyal === null || vip === null || loyal < BADGE_LIMITS.min || vip <= loyal) return null

  return { loyal_min_visits: loyal, vip_min_visits: vip }
}

/** Contrôle du formulaire des badges (même règle côté serveur). */
export function validateBadgeSettings(values: { loyal_min_visits: unknown; vip_min_visits: unknown }): ClientBadgeErrors {
  const errors: ClientBadgeErrors = {}
  const loyal = wholeNumber(values.loyal_min_visits)
  const vip = wholeNumber(values.vip_min_visits)

  if (loyal === null || loyal < BADGE_LIMITS.min || loyal > BADGE_LIMITS.max) errors.loyal_min_visits = `Indiquez un nombre entier de passages (de ${BADGE_LIMITS.min} à ${BADGE_LIMITS.max}).`
  if (vip === null || vip < BADGE_LIMITS.min || vip > BADGE_LIMITS.max) errors.vip_min_visits = `Indiquez un nombre entier de passages (de ${BADGE_LIMITS.min} à ${BADGE_LIMITS.max}).`
  else if (loyal !== null && !errors.loyal_min_visits && vip <= loyal) errors.vip_min_visits = 'Le badge VIP doit demander plus de passages que le badge Fidèle.'

  return errors
}

/** Les badges (du plus haut au plus bas) d'après les seuils réglés. */
export function badgesFromSettings(settings: ClientBadgeSettings): ClientBadge[] {
  return CLIENT_BADGES.map(badge => ({
    ...badge,
    minVisits: badge.id === 'vip' ? settings.vip_min_visits : settings.loyal_min_visits
  })).sort((a, b) => b.minVisits - a.minVisits)
}

/** Le badge d'un client d'après son nombre de passages. Null = pas encore de badge. */
export function clientBadge(visitsCount: number, badges: ClientBadge[] = CLIENT_BADGES): ClientBadge | null {
  const sorted = [...badges].sort((a, b) => b.minVisits - a.minVisits)
  return sorted.find(badge => visitsCount >= badge.minVisits) ?? null
}

/** Bornes de passages d'un badge (pour le filtre de la liste) : « Fidèle » = de son seuil jusqu'au seuil du badge au-dessus, moins un. */
export function badgeRange(id: ClientBadgeId, badges: ClientBadge[] = CLIENT_BADGES): { visits_min: number; visits_max?: number } | null {
  const sorted = [...badges].sort((a, b) => a.minVisits - b.minVisits)
  const index = sorted.findIndex(badge => badge.id === id)
  if (index === -1) return null

  const next = sorted[index + 1]
  return next
    ? { visits_min: sorted[index]!.minVisits, visits_max: next.minVisits - 1 }
    : { visits_min: sorted[index]!.minVisits }
}

/** « 3 passages » / « 1 passage » / « Aucun passage ». */
export function visitsLabel(count: number): string {
  if (count <= 0) return 'Aucun passage'
  return `${count} passage${count > 1 ? 's' : ''}`
}

/* ---------- Téléphone ---------- */

/**
 * Deux numéros sont-ils les mêmes ? On compare les chiffres sans l'indicatif du pays et sans espaces :
 * « +228 90 00 00 01 », « 00228 90000001 » et « 90 00 00 01 » sont le même numéro.
 */
export function phoneKey(value: string): string {
  let digits = String(value ?? '').replace(/\D/g, '')
  if (digits.startsWith('00')) digits = digits.slice(2)
  if (digits.length > 8 && digits.startsWith('228')) digits = digits.slice(3)
  return digits
}

export function samePhone(a: string, b: string): boolean {
  const first = phoneKey(a)
  const second = phoneKey(b)
  return first.length >= 6 && first === second
}

/* ---------- Lecture tolérante de l'API ---------- */

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : typeof value === 'number' ? String(value) : ''
}

function amountText(value: unknown): string | null {
  const result = text(value)
  return result !== '' && Number.isFinite(Number(result)) ? result : null
}

function unwrap(payload: unknown): Record<string, unknown> | null {
  const record = payload && typeof payload === 'object' && 'data' in payload && (payload as { data: unknown }).data && typeof (payload as { data: unknown }).data === 'object' && !Array.isArray((payload as { data: unknown }).data)
    ? (payload as { data: unknown }).data
    : payload
  return record && typeof record === 'object' && !Array.isArray(record) ? (record as Record<string, unknown>) : null
}

/** Un client venu de l'API. Null si l'essentiel manque (identifiant ou nom). */
export function normalizeClient(payload: unknown): AdminClient | null {
  const raw = unwrap(payload)
  if (!raw) return null

  const id = Number(raw.id)
  const name = text(raw.name) || text(raw.nom)
  if (!Number.isInteger(id) || id < 1 || !name) return null

  const visits = Number(raw.visits_count)
  const lastVisit = text(raw.last_visit_on)

  return {
    id,
    name,
    phone: text(raw.phone) || text(raw.tel),
    note: text(raw.note) || null,
    visits_count: Number.isFinite(visits) && visits > 0 ? Math.floor(visits) : 0,
    total_spent: amountText(raw.total_spent),
    last_visit_on: /^\d{4}-\d{2}-\d{2}/.test(lastVisit) ? lastVisit.slice(0, 10) : null,
    created_at: text(raw.created_at) || null,
    ...staffOfClient(raw)
  }
}

/** Le coiffeur référent : `staff_id` + `staff_name`, ou un objet `staff` `{ id, name }`. */
function staffOfClient(raw: Record<string, unknown>): { staff_id: number | null; staff_name: string | null } {
  const nested = raw.staff && typeof raw.staff === 'object' ? (raw.staff as Record<string, unknown>) : undefined
  const id = Number(raw.staff_id ?? nested?.id)
  if (!Number.isInteger(id) || id < 1) return { staff_id: null, staff_name: null }
  return { staff_id: id, staff_name: text(raw.staff_name) || text(nested?.name) || null }
}

/** Page de l'API : `{ data, meta }` ou simple tableau. Null si la réponse est illisible. */
export function normalizeClients(payload: unknown, fallbackPerPage = 10): Paginated<AdminClient> | null {
  const container = payload as { data?: unknown; meta?: Record<string, unknown> } | unknown[] | null
  const rows = Array.isArray(container) ? container : Array.isArray(container?.data) ? container.data : null
  if (!rows) return null

  const data = rows.map(row => normalizeClient(row)).filter((row): row is AdminClient => row !== null)
  const meta = (!Array.isArray(container) && container?.meta) || {}
  const total = Number(meta.total)

  return {
    data,
    meta: {
      current_page: Number(meta.current_page) || 1,
      last_page: Number(meta.last_page) || 1,
      per_page: Number(meta.per_page) || fallbackPerPage,
      total: Number.isFinite(total) && total >= 0 ? total : data.length
    }
  }
}

/* ---------- Contrôle du formulaire ---------- */

export function validateClientForm(values: { name: string; phone: string; note: string }): ClientFormErrors {
  const errors: ClientFormErrors = {}

  const name = values.name.trim()
  if (!name) errors.name = 'Indiquez le nom du client.'
  else if (name.length < 2) errors.name = 'Ce nom est trop court.'
  else if (name.length > CLIENT_LIMITS.name) errors.name = `Ce nom est trop long (${CLIENT_LIMITS.name} caractères au maximum).`

  const phone = values.phone.trim()
  if (!phone) errors.phone = 'Indiquez un numéro de téléphone.'
  else if (!normalizePhoneHref(phone)) errors.phone = 'Ce numéro n’est pas valide. Exemple : +228 90 00 00 00.'

  if (values.note.length > CLIENT_LIMITS.note) errors.note = `La note est trop longue (${CLIENT_LIMITS.note} caractères au maximum).`

  return errors
}

export function mapClientApiErrors(fieldErrors: Record<string, string[]>): ClientFormErrors {
  const errors: ClientFormErrors = {}

  for (const [rawKey, messages] of Object.entries(fieldErrors)) {
    const message = Array.isArray(messages) ? messages[0] : undefined
    if (!message) continue

    const key = rawKey.split('.')[0] ?? rawKey
    if (key === 'name' || key === 'phone' || key === 'note' || key === 'referrer_id') errors[key] ??= message
    else if (key === 'nom') errors.name ??= message
    else if (key === 'tel') errors.phone ??= message
  }

  return errors
}

import type { AdminReservation, ClosedDay, OpeningDay, Paginated, ReservationStatus } from '~/types/admin'

/**
 * Règles communes des rendez-vous de l'admin : statuts, lecture tolérante de l'API, date et heure du salon,
 * contrôle du formulaire, liens téléphone et WhatsApp.
 */

export type StatusBadge = 'ok' | 'warn' | 'off' | 'error'

export type StatusInfo = {
  id: ReservationStatus
  label: string
  /** Texte court pour une pastille de filtre. */
  filterLabel: string
  badge: StatusBadge
  /** Phrase d'aide sous la fiche. */
  hint: string
}

export const RESERVATION_STATUSES: StatusInfo[] = [
  { id: 'pending', label: 'En attente', filterLabel: 'En attente', badge: 'warn', hint: 'Demande à confirmer ou à refuser.' },
  { id: 'confirmed', label: 'Confirmé', filterLabel: 'Confirmés', badge: 'ok', hint: 'Le rendez-vous est accepté.' },
  { id: 'completed', label: 'Terminé', filterLabel: 'Terminés', badge: 'off', hint: 'Le soin a eu lieu.' },
  { id: 'cancelled', label: 'Annulé', filterLabel: 'Annulés', badge: 'error', hint: 'Le rendez-vous n’aura pas lieu.' },
  { id: 'no_show', label: 'Absence', filterLabel: 'Absences', badge: 'error', hint: 'Le client ne s’est pas présenté.' }
]

/** Statuts qui occupent le créneau (une demande en attente bloque aussi l'heure). */
export const ACTIVE_STATUSES: string[] = ['pending', 'confirmed']

/**
 * Règle de l'équipe (confirmée par Lulu le 17 nov.) : l’employé ne voit que la journée en cours ;
 * les autres jours et l'historique sont réservés au gérant. La démonstration l'applique ; la vraie
 * protection doit être faite par l'API (liste limitée à aujourd'hui, 403 sur un rendez-vous d'un autre jour).
 */
export const STAFF_TODAY_ONLY_MESSAGE = 'Vous ne voyez que les rendez-vous d’aujourd’hui. Les autres jours sont réservés au gérant.'

export function reservationStatusInfo(status: string): { label: string; badge: StatusBadge } {
  const known = RESERVATION_STATUSES.find(item => item.id === status)
  // Valeur inconnue (l'API en a peut-être d'autres) : on l'affiche telle quelle, sans couleur d'alerte.
  return known ?? { label: status || 'Statut inconnu', badge: 'off' }
}

export function isKnownStatus(value: unknown): value is ReservationStatus {
  return RESERVATION_STATUSES.some(item => item.id === value)
}

/* ---------- Date et heure du salon ---------- */

/**
 * Sépare « 2026-11-14T10:30:00+00:00 » en { date: '2026-11-14', time: '10:30' } sans changer de fuseau :
 * le salon raisonne dans sa propre heure, quel que soit l'appareil qui affiche la page.
 */
export function splitScheduledAt(value: string): { date: string; time: string } | null {
  const match = /^(\d{4}-\d{2}-\d{2})[T ](\d{2}):(\d{2})/.exec(String(value ?? '').trim())
  return match ? { date: match[1] as string, time: `${match[2]}:${match[3]}` } : null
}

export function joinScheduledAt(date: string, time: string): string {
  return `${date}T${time}:00+00:00`
}

/** « sam. 14 nov. » */
export function formatShortDate(iso: string): string {
  if (!isValidIsoDate(iso)) return iso
  return new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' }).format(isoToDate(iso))
}

/** « 14:30 » à partir d'une heure déjà au bon format ; sinon on renvoie le texte. */
export function formatClock(time: string): string {
  return /^\d{2}:\d{2}$/.test(time) ? time : time || '—'
}

/** Heure de fin : 10:30 + 75 min = 11:45. */
export function addMinutes(time: string, minutes: number): string {
  return minutesToTime((timeToMinutes(time) + Math.max(0, minutes)) % (24 * 60))
}

/** Le rendez-vous est déjà passé (par rapport à l'heure de l'appareil, qui est aussi celle du salon pour l'équipe). */
export function isPastReservation(scheduledAt: string, now = new Date()): boolean {
  const parts = splitScheduledAt(scheduledAt)
  if (!parts) return false
  const today = dateToIso(now)
  if (parts.date !== today) return parts.date < today
  return timeToMinutes(parts.time) < now.getHours() * 60 + now.getMinutes()
}

/** Prix : vide ou 0 = « Tarif sur demande » (0 ne veut pas dire gratuit, comme pour les soins). */
export function formatReservationPrice(value: string | null | undefined): string {
  const amount = Number(value)
  if (value === null || value === undefined || String(value).trim() === '' || !Number.isFinite(amount) || amount <= 0) {
    return 'Tarif sur demande'
  }
  return formatFcfa(amount)
}

/** Vrai si un prix est connu (sinon on n'affiche rien dans les listes plutôt que « Tarif sur demande » partout). */
export function hasPrice(value: string | null | undefined): boolean {
  return formatReservationPrice(value) !== 'Tarif sur demande'
}

/* ---------- Lecture tolérante de l'API ---------- */

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : typeof value === 'number' ? String(value) : ''
}

function nullableText(value: unknown): string | null {
  const result = text(value)
  return result === '' ? null : result
}

/**
 * Un rendez-vous venu de l'API. Le contrat dit « soin (service_id et son nom) » sans fixer la forme :
 * on accepte `service_name`, `service: { id, name }` ou `service` en texte. Date : `scheduled_at`, ou `date` + `time`.
 * Retourne null si l'essentiel manque (identifiant, date).
 */
export function normalizeReservation(payload: unknown): AdminReservation | null {
  const raw = (payload && typeof payload === 'object' && 'data' in payload && payload.data && typeof payload.data === 'object' && !Array.isArray(payload.data)
    ? (payload as { data: unknown }).data
    : payload) as Record<string, unknown> | null

  if (!raw || typeof raw !== 'object') return null

  const id = Number(raw.id)
  if (!Number.isInteger(id) || id < 1) return null

  let scheduledAt = text(raw.scheduled_at)
  if (!splitScheduledAt(scheduledAt) && text(raw.date) && text(raw.time)) {
    scheduledAt = joinScheduledAt(text(raw.date), text(raw.time).slice(0, 5))
  }
  if (!splitScheduledAt(scheduledAt)) return null

  const service = raw.service
  const serviceObject = service && typeof service === 'object' ? (service as Record<string, unknown>) : null
  const serviceId = Number(raw.service_id ?? serviceObject?.id)

  return {
    id,
    service_id: Number.isInteger(serviceId) && serviceId > 0 ? serviceId : null,
    service_name: text(raw.service_name) || text(serviceObject?.name) || (typeof service === 'string' ? service.trim() : '') || 'Soin',
    nom: text(raw.nom) || text(raw.name) || text(raw.customer_name) || 'Sans nom',
    tel: text(raw.tel) || text(raw.phone),
    scheduled_at: scheduledAt,
    total_price: nullableText(raw.total_price),
    status: text(raw.status) || 'pending',
    note: nullableText(raw.note),
    created_at: nullableText(raw.created_at),
    promo_code: nullableText(raw.promo_code),
    duration_minutes: positiveInteger(raw.duration_minutes),
    ...staffOf(raw),
    ...smsOf(raw)
  }
}

const SMS_STATUSES = ['queued', 'sent', 'failed', 'skipped'] as const

/** Le dernier SMS : `sms_status` + `sms_sent_at`, ou un objet `sms` `{ status, sent_at }`. Absent = rien d'envoyé. */
function smsOf(raw: Record<string, unknown>): { sms_status: AdminReservation['sms_status']; sms_sent_at: string | null } {
  const nested = raw.sms && typeof raw.sms === 'object' ? (raw.sms as Record<string, unknown>) : null
  const status = text(raw.sms_status ?? nested?.status)
  return {
    sms_status: (SMS_STATUSES as readonly string[]).includes(status) ? (status as (typeof SMS_STATUSES)[number]) : null,
    sms_sent_at: nullableText(raw.sms_sent_at ?? nested?.sent_at)
  }
}

function positiveInteger(value: unknown): number | null {
  const number = Number(value)
  return Number.isInteger(number) && number > 0 ? number : null
}

/** Le coiffeur : `staff_id` + `staff_name`, ou un objet `staff` / `employee` `{ id, name }`. */
function staffOf(raw: Record<string, unknown>): { staff_id: number | null; staff_name: string | null } {
  const nested = [raw.staff, raw.employee].find(value => value && typeof value === 'object') as Record<string, unknown> | undefined
  const id = positiveInteger(raw.staff_id ?? nested?.id)
  return { staff_id: id, staff_name: id ? (nullableText(raw.staff_name) ?? nullableText(nested?.name)) : null }
}

/** Liste de l'API : `{ data, meta }` (contrat), ou simplement un tableau. Retourne null si la réponse est illisible. */
export function normalizeReservations(payload: unknown, fallbackPerPage = 10): Paginated<AdminReservation> | null {
  const container = payload as { data?: unknown; meta?: Record<string, unknown> } | unknown[] | null
  const rows = Array.isArray(container) ? container : Array.isArray(container?.data) ? container.data : null
  if (!rows) return null

  const data = rows.map(row => normalizeReservation(row)).filter((row): row is AdminReservation => row !== null)
  const meta = (!Array.isArray(container) && container?.meta) || {}
  const perPage = Number(meta.per_page) || fallbackPerPage
  const total = Number(meta.total)

  return {
    data,
    meta: {
      current_page: Number(meta.current_page) || 1,
      last_page: Number(meta.last_page) || 1,
      per_page: perPage,
      total: Number.isFinite(total) && total >= 0 ? total : data.length
    }
  }
}

/* ---------- Téléphone et WhatsApp ---------- */

/** Lien « appeler ». Vide si le numéro n'est pas exploitable. */
export function callLink(tel: string): string {
  return normalizePhoneHref(tel)
}

/**
 * Lien WhatsApp. wa.me veut l'indicatif du pays : un numéro de 8 chiffres sans indicatif est pris pour un numéro du Togo (+228).
 * Les autres numéros sans « + » ni « 00 » sont envoyés tels quels.
 */
export function whatsappLink(tel: string): string {
  if (!normalizePhoneHref(tel)) return ''
  const trimmed = tel.trim()
  let digits = trimmed.replace(/\D/g, '')
  if (!trimmed.startsWith('+')) {
    if (digits.startsWith('00')) digits = digits.slice(2)
    else if (digits.length === 8) digits = `228${digits}`
  }
  return `https://wa.me/${digits}`
}

/* ---------- Contrôle du formulaire ---------- */

export const MAX_NAME_LENGTH = 100
export const MAX_NOTE_LENGTH = 500

export type ReservationFormErrors = {
  service_id?: string
  date?: string
  time?: string
  nom?: string
  tel?: string
  note?: string
}

export function validateReservationForm(
  form: { service_id: number | null; date: string; time: string; nom: string; tel: string; note: string },
  options: { requireIdentity?: boolean } = {}
): ReservationFormErrors {
  const errors: ReservationFormErrors = {}
  const requireIdentity = options.requireIdentity !== false

  if (requireIdentity) {
    if (!form.service_id) errors.service_id = 'Choisissez un soin.'
    if (!form.nom.trim()) errors.nom = 'Indiquez le nom du client.'
    else if (form.nom.trim().length > MAX_NAME_LENGTH) errors.nom = `Le nom est trop long (${MAX_NAME_LENGTH} caractères au maximum).`
    if (!form.tel.trim()) errors.tel = 'Indiquez un numéro de téléphone.'
    else if (!normalizePhoneHref(form.tel)) errors.tel = 'Ce numéro n’est pas valide. Exemple : +228 90 00 00 00.'
  }

  if (!form.date) errors.date = 'Choisissez une date.'
  else if (!isValidIsoDate(form.date)) errors.date = 'Cette date n’est pas valide.'

  if (!form.time) errors.time = 'Choisissez une heure.'
  else if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(form.time)) errors.time = 'Cette heure n’est pas valide.'

  if (form.note.length > MAX_NOTE_LENGTH) errors.note = `La note est trop longue (${MAX_NOTE_LENGTH} caractères au maximum).`

  return errors
}

/* ---------- Avertissement horaires (sans bloquer : c'est l'équipe qui décide) ---------- */

/**
 * Prévient si la date tombe un jour fermé ou si l'heure est hors des horaires d'ouverture.
 * Retourne null quand tout est normal ou quand on ne sait pas (horaires non chargés, date ou heure incomplètes).
 */
export function scheduleWarning(date: string, time: string, week: OpeningDay[], closedDays: ClosedDay[]): string | null {
  if (!isValidIsoDate(date) || week.length === 0) return null

  const status = dayStatus(date, week, closedDays)
  if (status.state !== 'open') return `Attention : ce jour-là, le salon est ${status.text}. Vous pouvez quand même enregistrer le rendez-vous.`

  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return null

  const ranges = week.find(day => day.day_of_week === isoWeekday(date))?.ranges ?? []
  const minutes = timeToMinutes(time)
  const inside = ranges.some(range => minutes >= timeToMinutes(range.start) && minutes < timeToMinutes(range.end))

  return inside ? null : `Attention : cette heure est en dehors des horaires d’ouverture (${formatRanges(ranges)}). Vous pouvez quand même enregistrer le rendez-vous.`
}

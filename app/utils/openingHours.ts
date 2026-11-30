import type { ClosedDay, OpeningDay, TimeRange } from '~/types/admin'

/**
 * Horaires d'ouverture et jours fermés : règles communes à l'admin (formulaires, mode démo)
 * et, plus tard, au site public (page Contact, calendrier de réservation).
 * Le calcul des créneaux reste du ressort de l'API : ici on ne fait que lire, contrôler et afficher.
 */

export const WEEK_DAYS = [
  { day_of_week: 1, label: 'Lundi' },
  { day_of_week: 2, label: 'Mardi' },
  { day_of_week: 3, label: 'Mercredi' },
  { day_of_week: 4, label: 'Jeudi' },
  { day_of_week: 5, label: 'Vendredi' },
  { day_of_week: 6, label: 'Samedi' },
  { day_of_week: 7, label: 'Dimanche' }
] as const

export const MAX_RANGES_PER_DAY = 3
export const MAX_CLOSED_PERIOD_DAYS = 31
export const MAX_REASON_LENGTH = 120

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

export function weekDayLabel(dayOfWeek: number): string {
  return WEEK_DAYS.find(item => item.day_of_week === dayOfWeek)?.label ?? ''
}

/** Une semaine entière fermée (point de départ quand rien n'est renvoyé). */
export function emptyWeek(): OpeningDay[] {
  return WEEK_DAYS.map(item => ({ day_of_week: item.day_of_week, is_open: false, ranges: [] }))
}

/* ---------- Dates (toujours en heure locale de l'appareil, jamais en UTC) ---------- */

export function dateToIso(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

/** Midi local : évite tout décalage lors des changements d'heure. */
export function isoToDate(iso: string): Date {
  return new Date(`${iso}T12:00:00`)
}

export function todayIso(): string {
  return dateToIso(new Date())
}

/** Vrai pour une vraie date du calendrier (le 31 février est refusé). */
export function isValidIsoDate(value: string): boolean {
  if (!DATE_PATTERN.test(value)) return false
  const date = isoToDate(value)
  return !Number.isNaN(date.getTime()) && dateToIso(date) === value
}

/** 1 = lundi … 7 = dimanche. */
export function isoWeekday(iso: string): number {
  const day = isoToDate(iso).getDay()
  return day === 0 ? 7 : day
}

/** « vendredi 25 décembre 2026 ». */
export function formatLongDate(iso: string): string {
  if (!isValidIsoDate(iso)) return iso
  return new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(isoToDate(iso))
}

/** Toutes les dates de `from` à `to` incluses (AAAA-MM-JJ). */
export function expandPeriod(from: string, to: string): string[] {
  const dates: string[] = []
  const cursor = isoToDate(from)
  const end = isoToDate(to)

  while (cursor <= end && dates.length <= MAX_CLOSED_PERIOD_DAYS * 2) {
    dates.push(dateToIso(cursor))
    cursor.setDate(cursor.getDate() + 1)
  }

  return dates
}

/* ---------- Lecture tolérante de ce que renvoie l'API ---------- */

function toTime(value: unknown): string | null {
  const match = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(String(value ?? '').trim())
  if (!match) return null

  const hours = Number(match[1])
  const minutes = Number(match[2])
  if (hours > 23 || minutes > 59) return null

  return `${String(hours).padStart(2, '0')}:${match[2]}`
}

function byStart(a: TimeRange, b: TimeRange): number {
  return a.start < b.start ? -1 : a.start > b.start ? 1 : 0
}

function listFrom(payload: unknown, key: string): unknown[] | null {
  if (Array.isArray(payload)) return payload

  if (payload && typeof payload === 'object') {
    const record = payload as Record<string, unknown>
    if (Array.isArray(record[key])) return record[key] as unknown[]
    if (Array.isArray(record.data)) return record.data
    if (record.data && typeof record.data === 'object') return listFrom(record.data, key)
  }

  return null
}

/**
 * Transforme la réponse de l'API en 7 jours rangés du lundi au dimanche.
 * Les jours absents de la réponse sont considérés comme fermés. Renvoie null si la réponse n'est pas une liste.
 */
export function normalizeOpeningHours(payload: unknown): OpeningDay[] | null {
  const list = listFrom(payload, 'days')
  if (!list) return null

  const week = emptyWeek()

  for (const entry of list) {
    if (!entry || typeof entry !== 'object') continue

    const record = entry as Record<string, unknown>
    const dayOfWeek = Number(record.day_of_week)
    const target = week.find(day => day.day_of_week === dayOfWeek)
    if (!target) continue

    const ranges: TimeRange[] = []
    for (const raw of Array.isArray(record.ranges) ? record.ranges : []) {
      const range = raw as Record<string, unknown> | null
      const start = toTime(range?.start)
      const end = toTime(range?.end)
      if (start && end) ranges.push({ start, end })
    }

    target.is_open = Boolean(record.is_open)
    target.ranges = ranges.sort(byStart)
  }

  return week
}

/** Ce que l'on envoie : jours fermés sans plage, plages triées. */
export function prepareOpeningHours(days: OpeningDay[]): OpeningDay[] {
  return days.map(day => ({
    day_of_week: day.day_of_week,
    is_open: day.is_open,
    ranges: day.is_open ? day.ranges.map(range => ({ start: range.start, end: range.end })).sort(byStart) : []
  }))
}

/** Liste des jours fermés renvoyée par l'API, du plus proche au plus lointain. Null si ce n'est pas une liste. */
export function normalizeClosedDays(payload: unknown): ClosedDay[] | null {
  const list = listFrom(payload, 'closed_days')
  if (!list) return null

  const result: ClosedDay[] = []

  for (const entry of list) {
    const record = entry as Record<string, unknown> | null
    const id = Number(record?.id)
    const date = String(record?.date ?? '').slice(0, 10)
    if (!Number.isFinite(id) || !isValidIsoDate(date)) continue

    result.push({ id, date, reason: String(record?.reason ?? '').trim() })
  }

  return result.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))
}

/* ---------- Contrôles avant envoi ---------- */

/** Erreurs par jour (clé = day_of_week). Vide = tout est bon. */
export function validateOpeningHours(days: OpeningDay[]): Record<number, string> {
  const errors: Record<number, string> = {}

  for (const day of days) {
    if (!day.is_open) continue

    if (day.ranges.length === 0) {
      errors[day.day_of_week] = 'Ajoutez une plage horaire, ou fermez ce jour.'
      continue
    }

    if (day.ranges.length > MAX_RANGES_PER_DAY) {
      errors[day.day_of_week] = `${MAX_RANGES_PER_DAY} plages au maximum par jour.`
      continue
    }

    const sorted = [...day.ranges].sort(byStart)

    if (sorted.some(range => !TIME_PATTERN.test(range.start) || !TIME_PATTERN.test(range.end))) {
      errors[day.day_of_week] = 'Renseignez l’heure d’ouverture et l’heure de fermeture de chaque plage.'
      continue
    }

    if (sorted.some(range => range.start >= range.end)) {
      errors[day.day_of_week] = 'Dans chaque plage, la fermeture doit être après l’ouverture.'
      continue
    }

    if (sorted.some((range, index) => index > 0 && range.start < (sorted[index - 1] as TimeRange).end)) {
      errors[day.day_of_week] = 'Deux plages se chevauchent : ajustez les heures.'
    }
  }

  return errors
}

export type ClosedDayErrors = { date?: string; until?: string; reason?: string }

/** Contrôle du formulaire « Fermer un jour ou une période ». */
export function validateClosedDayForm(form: { date: string; until: string; reason: string }, today: string): ClosedDayErrors {
  const errors: ClosedDayErrors = {}

  if (!form.date) {
    errors.date = 'Choisissez la date à fermer.'
  } else if (!isValidIsoDate(form.date)) {
    errors.date = 'Cette date n’est pas valide.'
  } else if (form.date < today) {
    errors.date = 'Choisissez un jour à partir d’aujourd’hui.'
  }

  if (form.until) {
    if (!isValidIsoDate(form.until)) {
      errors.until = 'Cette date n’est pas valide.'
    } else if (!errors.date && form.until < form.date) {
      errors.until = 'La fin doit être le même jour ou après le premier jour.'
    } else if (!errors.date && expandPeriod(form.date, form.until).length > MAX_CLOSED_PERIOD_DAYS) {
      errors.until = `Une période est limitée à ${MAX_CLOSED_PERIOD_DAYS} jours. Faites-en plusieurs si besoin.`
    }
  }

  const reason = form.reason.trim()
  if (!reason) {
    errors.reason = 'Indiquez le motif (par exemple « Jour férié » ou « Congés »).'
  } else if (reason.length > MAX_REASON_LENGTH) {
    errors.reason = `Le motif est limité à ${MAX_REASON_LENGTH} caractères.`
  }

  return errors
}

/* ---------- Affichage ---------- */

/** « 09:00 – 13:00 et 14:30 – 19:00 ». */
export function formatRanges(ranges: TimeRange[]): string {
  return ranges.map(range => `${range.start} – ${range.end}`).join(' et ')
}

export type DayStatus = { state: 'open' | 'closed-exception' | 'closed-weekly'; text: string }

/** Situation d'un jour précis, d'après les horaires de la semaine et les jours fermés. */
export function dayStatus(iso: string, week: OpeningDay[], closedDays: ClosedDay[]): DayStatus {
  const exception = closedDays.find(day => day.date === iso)

  if (exception) {
    return { state: 'closed-exception', text: exception.reason ? `fermé exceptionnellement (${exception.reason})` : 'fermé exceptionnellement' }
  }

  const day = week.find(item => item.day_of_week === isoWeekday(iso))

  if (!day || !day.is_open || day.ranges.length === 0) {
    return { state: 'closed-weekly', text: 'fermé (jour de fermeture de la semaine)' }
  }

  return { state: 'open', text: `ouvert de ${formatRanges(day.ranges).replace(/ – /g, ' à ')}` }
}

/* ---------- Site public : horaires lisibles, jours fermés sans identifiant, créneaux de démonstration ---------- */

export type PublicClosedDay = { date: string; reason: string }
export type PublicOpeningHours = { week: OpeningDay[]; closed: PublicClosedDay[] }

/**
 * Réponse de GET /public/opening-hours : les mêmes `days` que l'admin et, si le back les fournit, les jours fermés à venir
 * dans `closed_days` (liste de { date, reason } ou de simples dates). Null si la réponse n'est pas lisible.
 */
export function parsePublicOpeningHours(payload: unknown): PublicOpeningHours | null {
  const week = normalizeOpeningHours(payload)
  if (!week) return null

  let root: unknown = payload
  if (root && typeof root === 'object' && !Array.isArray(root)) {
    const record = root as Record<string, unknown>
    if (record.data && typeof record.data === 'object' && !Array.isArray(record.data)) root = record.data
  }

  const raw = (root && typeof root === 'object' ? (root as Record<string, unknown>).closed_days : null)
  const closed: PublicClosedDay[] = []

  for (const entry of Array.isArray(raw) ? raw : []) {
    const record = (entry && typeof entry === 'object' ? entry : {}) as Record<string, unknown>
    const date = String(typeof entry === 'string' ? entry : (record.date ?? '')).slice(0, 10)
    if (isValidIsoDate(date)) closed.push({ date, reason: typeof entry === 'string' ? '' : String(record.reason ?? '').trim() })
  }

  return { week, closed }
}

/** « 09:00 » devient « 09h00 », comme dans les textes du site. */
export function formatHourFr(time: string): string {
  return time.replace(':', 'h')
}

export type HoursGroup = { label: string; text: string; open: boolean }

/**
 * Regroupe les jours consécutifs qui ont les mêmes horaires :
 * « Lundi - samedi : 09h00 - 19h00 », « Dimanche : fermé ».
 */
export function formatHoursGroups(week: OpeningDay[]): HoursGroup[] {
  const signature = (day: OpeningDay) => (day.is_open && day.ranges.length ? day.ranges.map(range => `${range.start}-${range.end}`).join('|') : 'closed')
  const groups: { days: OpeningDay[] }[] = []

  for (const day of week) {
    const last = groups[groups.length - 1]
    if (last && signature(last.days[0] as OpeningDay) === signature(day)) last.days.push(day)
    else groups.push({ days: [day] })
  }

  return groups.map(({ days }) => {
    const first = weekDayLabel((days[0] as OpeningDay).day_of_week)
    const last = weekDayLabel((days[days.length - 1] as OpeningDay).day_of_week).toLowerCase()
    const label = days.length === 1 ? first : days.length === 2 ? `${first} et ${last}` : `${first} - ${last}`
    const open = signature(days[0] as OpeningDay) !== 'closed'

    return {
      label,
      open,
      text: open ? (days[0] as OpeningDay).ranges.map(range => `${formatHourFr(range.start)} - ${formatHourFr(range.end)}`).join(' et ') : 'fermé'
    }
  })
}

export function timeToMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number)
  return (hours ?? 0) * 60 + (minutes ?? 0)
}

export function minutesToTime(minutes: number): string {
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`
}

/**
 * Créneaux d'une journée d'après ses plages et la durée du soin (un créneau doit finir avant la fermeture de la plage).
 * UNIQUEMENT pour le mode démonstration : avec la vraie API, c'est GET /public/slots qui calcule les créneaux.
 */
export function generateSlots(ranges: TimeRange[], durationMinutes: number, stepMinutes = 30): string[] {
  const slots: string[] = []
  const duration = Math.max(5, durationMinutes || 60)

  for (const range of ranges) {
    for (let start = timeToMinutes(range.start); start + duration <= timeToMinutes(range.end); start += stepMinutes) {
      slots.push(minutesToTime(start))
    }
  }

  return slots
}

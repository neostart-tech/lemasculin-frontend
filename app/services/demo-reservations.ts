import { services as codeServices } from '~/data/services'
import type { AdminReservation } from '~/types/admin'

/**
 * Rendez-vous du mode démonstration (NUXT_PUBLIC_ADMIN_MOCK=true), gardés dans le navigateur.
 * Partagé entre l'admin (page Rendez-vous) et la réservation du site : une demande faite sur le site apparaît dans l'admin.
 * Les clients d'exemple sont fictifs (« Client A », « Client B »…) : aucun nom ni numéro réel.
 */

export const MOCK_RESERVATIONS_KEY = 'masc-admin-mock-reservations'

/** En démo, on garde aussi la durée du soin pour bloquer les créneaux qui se chevauchent (l'API réelle s'en charge elle-même). */
export type DemoReservation = AdminReservation & {
  duration_minutes: number
  /** Compte en ligne du client qui a demandé ce rendez-vous depuis le site (connecté à ce moment-là). */
  account_id?: number | null
}

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

function isoDay(offsetDays: number): string {
  const date = new Date()
  date.setHours(12, 0, 0, 0)
  date.setDate(date.getDate() + offsetDays)
  // Le salon est fermé le dimanche par défaut : les exemples ne tombent pas ce jour-là.
  if (date.getDay() === 0) date.setDate(date.getDate() + 1)
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

// Les cinq soins du site ont les identifiants 24 à 28 en démonstration (voir le catalogue de démonstration des soins).
const DEMO_SERVICES = codeServices.map((service, index) => ({
  id: 24 + index,
  name: service.name,
  duration: service.durationMinutes
}))

// Coiffeurs des comptes de démonstration (ids 2 et 3, voir les comptes d'exemple de l'équipe) : de quoi voir le planning par personne.
const STAFF_A = { staff_id: 2, staff_name: 'Employé A' }
const STAFF_B = { staff_id: 3, staff_name: 'Employé B' }
const STAFF_BY_ROW: Array<{ staff_id: number | null; staff_name: string | null }> = [
  STAFF_A, STAFF_B, STAFF_A, STAFF_B, STAFF_A, STAFF_A, STAFF_B, { staff_id: null, staff_name: null }, STAFF_B, STAFF_A, { staff_id: null, staff_name: null }, STAFF_B
]

/** Exemples relatifs à aujourd'hui : de quoi voir toutes les situations (à traiter, du jour, passés, annulés). */
function buildSeed(): DemoReservation[] {
  const rows: Array<[offset: number, time: string, service: number, who: string, status: string, note: string | null]> = [
    [-7, '10:00', 0, 'A', 'completed', null],
    [-3, '14:00', 2, 'B', 'completed', null],
    [-3, '16:00', 4, 'C', 'cancelled', 'Annulé par le client, prévenu par téléphone (exemple).'],
    [-1, '10:00', 1, 'D', 'completed', null],
    [-1, '14:30', 3, 'E', 'no_show', null],
    [0, '09:30', 0, 'F', 'confirmed', null],
    [0, '11:00', 2, 'G', 'pending', null],
    [0, '15:30', 4, 'H', 'pending', null],
    [1, '10:00', 1, 'I', 'confirmed', 'Préfère une cabine au calme (exemple).'],
    [1, '14:00', 3, 'J', 'pending', null],
    [2, '09:00', 0, 'K', 'pending', null],
    [5, '16:00', 4, 'L', 'confirmed', null]
  ]

  return rows.map(([offset, time, serviceIndex, who, status, note], index) => {
    const service = DEMO_SERVICES[serviceIndex] ?? DEMO_SERVICES[0]!
    return {
      id: index + 1,
      service_id: service.id,
      service_name: service.name,
      nom: `Client ${who}`,
      tel: `+228 90 00 00 ${pad(index + 1)}`,
      scheduled_at: `${isoDay(offset)}T${time}:00+00:00`,
      total_price: null,
      status,
      note,
      created_at: `${isoDay(Math.min(offset, 0) - 1)}T08:00:00+00:00`,
      promo_code: null,
      duration_minutes: service.duration,
      ...(STAFF_BY_ROW[index] ?? { staff_id: null, staff_name: null })
    }
  })
}

export function readDemoReservations(): DemoReservation[] {
  const seed = buildSeed()
  if (!import.meta.client) return seed

  try {
    const raw = localStorage.getItem(MOCK_RESERVATIONS_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as DemoReservation[]
      if (Array.isArray(parsed)) return parsed
    }
  } catch {
    // Données illisibles : on repart des exemples.
  }

  writeDemoReservations(seed)
  return seed
}

export function writeDemoReservations(items: DemoReservation[]) {
  if (!import.meta.client) return
  try {
    localStorage.setItem(MOCK_RESERVATIONS_KEY, JSON.stringify(items))
  } catch {
    // Pas de place dans le navigateur : en démonstration, on ignore plutôt que de bloquer la page.
  }
}

export type NewDemoReservation = {
  service_id: number
  service_name: string
  duration_minutes: number
  total_price?: string | null
  date: string
  time: string
  nom: string
  tel: string
  note?: string | null
  status: string
  promo_code?: string | null
  staff_id?: number | null
  staff_name?: string | null
  account_id?: number | null
}

/** Ajoute un rendez-vous de démonstration (saisi par l'équipe, ou demandé depuis le site). */
export function addDemoReservation(input: NewDemoReservation): DemoReservation {
  const items = readDemoReservations()
  const created: DemoReservation = {
    id: items.reduce((max, item) => Math.max(max, item.id), 0) + 1,
    service_id: input.service_id,
    service_name: input.service_name,
    nom: input.nom.trim(),
    tel: input.tel.trim(),
    scheduled_at: `${input.date}T${input.time}:00+00:00`,
    total_price: input.total_price ?? null,
    status: input.status,
    note: input.note?.trim() || null,
    created_at: new Date().toISOString(),
    promo_code: input.promo_code ?? null,
    staff_id: input.staff_id ?? null,
    staff_name: input.staff_id ? (input.staff_name ?? null) : null,
    duration_minutes: input.duration_minutes,
    ...(input.account_id ? { account_id: input.account_id } : {})
  }

  writeDemoReservations([...items, created])
  return created
}

/** Le créneau [heure, heure + durée] chevauche-t-il un rendez-vous en attente ou confirmé de ce jour-là ? */
export function isDemoSlotTaken(items: DemoReservation[], date: string, time: string, durationMinutes: number): boolean {
  const toMinutes = (value: string) => Number(value.slice(0, 2)) * 60 + Number(value.slice(3, 5))
  const start = toMinutes(time)
  const end = start + Math.max(5, durationMinutes)

  return items.some((item) => {
    if (item.status !== 'pending' && item.status !== 'confirmed') return false
    if (!item.scheduled_at.startsWith(date)) return false

    const otherStart = toMinutes(item.scheduled_at.slice(11, 16))
    const otherEnd = otherStart + Math.max(5, item.duration_minutes || 60)
    return start < otherEnd && otherStart < end
  })
}

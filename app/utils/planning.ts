import type { AdminReservation } from '~/types/admin'
import { splitScheduledAt } from '~/utils/reservations'
import { timeToMinutes } from '~/utils/openingHours'

/**
 * Calculs du planning (vue calendrier des rendez-vous). Aucun accès à l'API : on reçoit des rendez-vous, on rend des blocs à placer.
 */

/** Durée par défaut quand ni le rendez-vous ni son soin n'en donnent une (un soin dure rarement moins). */
export const DEFAULT_DURATION = 60

/** Hauteur d'une heure dans la grille, en pixels. */
export const HOUR_HEIGHT = 84

export type PlanEvent = {
  id: number
  date: string
  /** Minutes depuis minuit. */
  start: number
  end: number
  nom: string
  service: string
  status: string
  staffId: number | null
  staffName: string | null
}

export type PlacedEvent = PlanEvent & {
  /** Colonne dans le groupe de rendez-vous qui se chevauchent (0, 1, 2…). */
  lane: number
  /** Nombre de colonnes du groupe : sert à partager la largeur. */
  lanes: number
}

/** Les rendez-vous annulés ou « absence » ne tiennent pas de place dans le planning. */
export function occupiesTime(status: string): boolean {
  return status !== 'cancelled' && status !== 'no_show'
}

/** Transforme un rendez-vous de l'API en bloc de planning. `durationOf` donne la durée d'un soin (id → minutes). */
export function toPlanEvent(item: AdminReservation, durationOf: (serviceId: number | null) => number | null): PlanEvent | null {
  const parts = splitScheduledAt(item.scheduled_at)
  if (!parts) return null

  const start = timeToMinutes(parts.time)
  const duration = item.duration_minutes ?? durationOf(item.service_id) ?? DEFAULT_DURATION

  return {
    id: item.id,
    date: parts.date,
    start,
    end: Math.min(24 * 60, start + Math.max(15, duration)),
    nom: item.nom,
    service: item.service_name,
    status: item.status,
    staffId: item.staff_id ?? null,
    staffName: item.staff_name ?? null
  }
}

/**
 * Place côte à côte les rendez-vous qui se chevauchent (deux soins en même temps pour deux coiffeurs, par exemple).
 * Chaque groupe de rendez-vous qui se touchent est réparti en colonnes ; les autres gardent toute la largeur.
 */
export function packLanes(events: PlanEvent[]): PlacedEvent[] {
  const sorted = [...events].sort((a, b) => a.start - b.start || a.end - b.end || a.id - b.id)
  const placed: PlacedEvent[] = []

  let group: PlacedEvent[] = []
  let laneEnds: number[] = []
  let groupEnd = -1

  const closeGroup = () => {
    for (const item of group) item.lanes = Math.max(1, laneEnds.length)
    placed.push(...group)
    group = []
    laneEnds = []
  }

  for (const event of sorted) {
    if (group.length && event.start >= groupEnd) closeGroup()

    let lane = laneEnds.findIndex(end => end <= event.start)
    if (lane === -1) {
      lane = laneEnds.length
      laneEnds.push(event.end)
    } else {
      laneEnds[lane] = event.end
    }

    group.push({ ...event, lane, lanes: 1 })
    groupEnd = Math.max(groupEnd, event.end)
  }
  closeGroup()

  return placed
}

/** Heures affichées dans la grille : au moins 8 h – 19 h, élargies si un rendez-vous sort de cette plage. Toujours des heures pleines. */
export function gridHours(events: PlanEvent[], openFrom = 8 * 60, openTo = 19 * 60): { start: number; end: number } {
  let start = openFrom
  let end = openTo
  for (const event of events) {
    start = Math.min(start, event.start)
    end = Math.max(end, event.end)
  }
  return { start: Math.max(0, Math.floor(start / 60) * 60), end: Math.min(24 * 60, Math.ceil(end / 60) * 60) }
}

/** Hauteur d'un bloc selon sa durée : « compact » (moins de 40 min : nom et heure), « short » (moins de 55 min : sans le coiffeur), sinon « full ». */
export function blockSize(event: PlanEvent): 'compact' | 'short' | 'full' {
  const height = ((event.end - event.start) / 60) * HOUR_HEIGHT
  if (height < 56) return 'compact'
  return height < 78 ? 'short' : 'full'
}

/** Position verticale d'un bloc, en pixels, dans une grille qui commence à `gridStart` (minutes). */
export function blockStyle(event: PlacedEvent, gridStart: number): { top: string; height: string; left: string; width: string } {
  const top = ((event.start - gridStart) / 60) * HOUR_HEIGHT
  const height = Math.max(26, ((event.end - event.start) / 60) * HOUR_HEIGHT - 2)
  const width = 100 / event.lanes
  return {
    top: `${top}px`,
    height: `${height}px`,
    left: `calc(${event.lane * width}% + 2px)`,
    width: `calc(${width}% - 4px)`
  }
}

/** Lundi de la semaine qui contient `iso`. */
export function mondayOf(iso: string): string {
  const date = new Date(`${iso}T12:00:00`)
  const offset = date.getDay() === 0 ? -6 : 1 - date.getDay()
  date.setDate(date.getDate() + offset)
  return toIso(date)
}

export function shiftDays(iso: string, amount: number): string {
  const date = new Date(`${iso}T12:00:00`)
  date.setDate(date.getDate() + amount)
  return toIso(date)
}

function toIso(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

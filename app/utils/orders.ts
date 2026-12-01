import type { DeliveryZone, DeliveryZoneErrors, DeliveryZoneInput, Order, OrderLine, OrderReception, OrderStatus } from '~/types/order'
import type { PaymentMethodId } from '~/types/admin'

export const ORDER_STATUSES: { id: OrderStatus; label: string; badge: 'ok' | 'warn' | 'off' | 'error' }[] = [
  { id: 'pending_payment', label: 'En attente de paiement', badge: 'warn' },
  { id: 'payment_failed', label: 'Paiement échoué', badge: 'error' },
  { id: 'paid', label: 'Payée', badge: 'ok' },
  { id: 'ready', label: 'Prête', badge: 'ok' },
  { id: 'completed', label: 'Remise', badge: 'off' },
  { id: 'cancelled', label: 'Annulée', badge: 'error' }
]

/** Le libellé suit la façon de recevoir : « Prête à retirer » ou « En livraison », « Retirée » ou « Livrée ». */
export function orderStatusInfo(status: string, reception: OrderReception = 'pickup') {
  const base = ORDER_STATUSES.find(item => item.id === status) ?? { id: status, label: status || 'Statut inconnu', badge: 'off' as const }
  if (status === 'ready') return { ...base, label: reception === 'delivery' ? 'En livraison' : 'Prête à retirer' }
  if (status === 'completed') return { ...base, label: reception === 'delivery' ? 'Livrée' : 'Retirée' }
  return base
}

/** Le client peut payer (ou payer à nouveau) tant que rien n'est payé. */
export const canPay = (order: Pick<Order, 'status'>) => order.status === 'pending_payment' || order.status === 'payment_failed'

/** Une commande payée ne s'annule pas ici (aucun remboursement n'est conçu), comme une facture payée. */
export const canCancel = (order: Pick<Order, 'status'>) => canPay(order)

/** Une commande payée peut être attribuée à un membre de l'équipe tant qu'elle n'est pas remise. */
export const canAssign = (order: Pick<Order, 'status'>) => order.status === 'paid' || order.status === 'ready'

/**
 * Étapes que l'on peut déclencher : le serveur contrôle l'ordre.
 * Le gérant fait tout, y compris annuler une commande non payée ; l'employé fait seulement avancer les commandes qui lui sont attribuées.
 */
export function adminActions(order: Pick<Order, 'status' | 'reception'>, role: 'admin' | 'employee' = 'admin'): { to: OrderStatus; label: string; primary: boolean }[] {
  if (role !== 'admin') return adminActions(order).filter(action => action.to !== 'cancelled')
  if (order.status === 'paid') {
    return [{ to: 'ready', label: order.reception === 'delivery' ? 'Marquer en livraison' : 'Marquer prête à retirer', primary: true }]
  }
  if (order.status === 'ready') {
    return [{ to: 'completed', label: order.reception === 'delivery' ? 'Marquer comme livrée' : 'Marquer comme retirée', primary: true }]
  }
  if (canCancel(order)) return [{ to: 'cancelled', label: 'Annuler la commande', primary: false }]
  return []
}

/* ---------- Lecture tolérante des réponses du serveur ---------- */

const text = (value: unknown) => (typeof value === 'string' ? value.trim() : typeof value === 'number' ? String(value) : '')
const num = (value: unknown) => {
  const n = typeof value === 'number' ? value : Number(String(value ?? '').replace(/\s/g, '').replace(',', '.'))
  return Number.isFinite(n) ? n : 0
}

function record(payload: unknown): Record<string, unknown> | null {
  const raw = payload && typeof payload === 'object' && 'data' in payload && (payload as { data: unknown }).data && typeof (payload as { data: unknown }).data === 'object' && !Array.isArray((payload as { data: unknown }).data)
    ? (payload as { data: unknown }).data
    : payload
  return raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, unknown>) : null
}

const readDay = (value: unknown): string | null => {
  const day = text(value).slice(0, 10)
  return /^\d{4}-\d{2}-\d{2}$/.test(day) ? day : null
}
const readHour = (value: unknown): string | null => {
  const hour = text(value).slice(0, 5)
  return /^\d{2}:\d{2}$/.test(hour) ? hour : null
}

function normalizeLine(payload: unknown): OrderLine | null {
  const item = record(payload)
  if (!item) return null
  const name = text(item.name)
  const quantity = Math.floor(num(item.quantity))
  if (!name || quantity < 1) return null
  const productId = Number(item.product_id)
  return { product_id: Number.isInteger(productId) && productId > 0 ? productId : null, name, quantity, unit_price: num(item.unit_price) }
}

export function normalizeOrder(payload: unknown): Order | null {
  const item = record(payload)
  if (!item) return null

  const id = Number(item.id)
  const number = text(item.number)
  const status = text(item.status)
  if (!Number.isInteger(id) || id < 1 || !number || !ORDER_STATUSES.some(entry => entry.id === status)) return null

  const lines = Array.isArray(item.lines) ? item.lines.map(normalizeLine).filter((line): line is OrderLine => line !== null) : []
  const delivery = record(item.delivery)
  const reception: OrderReception = item.reception === 'delivery' ? 'delivery' : 'pickup'
  const subtotal = item.subtotal !== undefined ? num(item.subtotal) : lines.reduce((sum, line) => sum + line.unit_price * line.quantity, 0)
  const fee = num(item.delivery_fee)
  const clientId = Number(item.client_id)
  const invoiceId = Number(item.invoice_id)
  const staffId = Number(item.staff_id)

  return {
    id,
    number,
    status: status as OrderStatus,
    reception,
    lines,
    subtotal,
    delivery_fee: fee,
    total: item.total !== undefined ? num(item.total) : subtotal + fee,
    zone_name: text(item.zone_name) || null,
    delivery_delay: text(item.delivery_delay) || null,
    delivery: reception === 'delivery' && delivery
      ? { address: text(delivery.address), recipient: text(delivery.recipient), phone: text(delivery.phone), date: readDay(delivery.date), time: readHour(delivery.time) }
      : null,
    payment_method: (text(item.payment_method) || null) as PaymentMethodId | null,
    payment_url: text(item.payment_url) || null,
    client_id: Number.isInteger(clientId) && clientId > 0 ? clientId : null,
    client_name: text(item.client_name),
    client_phone: text(item.client_phone),
    invoice_id: Number.isInteger(invoiceId) && invoiceId > 0 ? invoiceId : null,
    staff_id: Number.isInteger(staffId) && staffId > 0 ? staffId : null,
    staff_name: text(item.staff_name) || null,
    paid_on: text(item.paid_on) || null,
    created_at: text(item.created_at) || null
  }
}

export function normalizeOrders(payload: unknown): Order[] {
  const raw = Array.isArray(payload) ? payload : payload && typeof payload === 'object' && Array.isArray((payload as { data?: unknown }).data) ? (payload as { data: unknown[] }).data : []
  return raw.map(normalizeOrder).filter((order): order is Order => order !== null)
}

export function normalizeZones(payload: unknown): DeliveryZone[] {
  const raw = Array.isArray(payload) ? payload : payload && typeof payload === 'object' && Array.isArray((payload as { data?: unknown }).data) ? (payload as { data: unknown[] }).data : []
  const zones: DeliveryZone[] = []
  for (const entry of raw) {
    const item = record(entry)
    if (!item) continue
    const id = Number(item.id)
    const name = text(item.name)
    if (!Number.isInteger(id) || id < 1 || !name) continue
    zones.push({ id, name, fee: Math.max(0, num(item.fee)), delay: text(item.delay) })
  }
  return zones
}

/* ---------- Zones de livraison : contrôle du formulaire du gérant ---------- */

export const ZONE_LIMITS = { name: 60, delay: 60, fee: 1_000_000, count: 30 } as const

/** Les erreurs sont rangées par numéro de ligne (0 = première zone). */
export function validateZones(rows: DeliveryZoneInput[]): DeliveryZoneErrors {
  const errors: DeliveryZoneErrors = {}
  const seen = new Map<string, number>()

  rows.forEach((row, index) => {
    const rowErrors: DeliveryZoneErrors[number] = {}
    const name = row.name.trim()
    const fee = row.fee.trim().replace(/\s/g, '').replace(',', '.')

    if (!name) rowErrors.name = 'Donnez un nom à cette zone.'
    else if (name.length > ZONE_LIMITS.name) rowErrors.name = `Ce nom est trop long (${ZONE_LIMITS.name} caractères au maximum).`
    else if (seen.has(name.toLowerCase())) rowErrors.name = 'Cette zone existe déjà.'
    else seen.set(name.toLowerCase(), index)

    if (fee === '' || !/^\d+(\.\d+)?$/.test(fee)) rowErrors.fee = 'Indiquez les frais en FCFA (0 si la livraison est offerte).'
    else if (Number(fee) > ZONE_LIMITS.fee) rowErrors.fee = 'Ce montant est trop élevé.'

    if (row.delay.trim().length > ZONE_LIMITS.delay) rowErrors.delay = `Ce délai est trop long (${ZONE_LIMITS.delay} caractères au maximum).`

    if (Object.keys(rowErrors).length) errors[index] = rowErrors
  })

  return errors
}

export const zonesToInputs = (zones: DeliveryZone[]): DeliveryZoneInput[] => zones.map(zone => ({ id: zone.id, name: zone.name, fee: String(zone.fee), delay: zone.delay }))

export const zoneLabel = (zone: DeliveryZone, format: (value: number) => string) => `${zone.name} — ${zone.fee > 0 ? format(zone.fee) : 'livraison offerte'}${zone.delay ? ` · ${zone.delay}` : ''}`

/**
 * Où envoyer le client pour payer. Seules sont suivies : la page de paiement simulée (démonstration), « Mes commandes »,
 * ou une adresse https donnée par le serveur (page de l'agrégateur). Toute autre valeur renvoie à la fiche de la commande.
 */
export function paymentTarget(url: string | null, orderId: number): { external: boolean; url: string } {
  if (url && /^\/(paiement|mon-espace)\/[\w/-]*$/.test(url)) return { external: false, url }
  if (url && /^https:\/\/[^\s]+$/i.test(url)) return { external: true, url }
  return { external: false, url: `/mon-espace/commandes/${orderId}` }
}

/** Date du jour d'une commande (AAAA-MM-JJ) à partir de son horodatage. */
export const orderDay = (order: Pick<Order, 'created_at'>): string => (order.created_at ?? '').slice(0, 10)

/* ---------- Livraison : jour et heure souhaités ---------- */

/** Heures proposées au client (heures pleines). Aucune règle n'a été donnée : à confirmer avec le salon. */
export const DELIVERY_HOURS = ['08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00'] as const

/** On peut choisir un jour jusqu'à 30 jours à l'avance. */
export const DELIVERY_MAX_DAYS = 30

/** AAAA-MM-JJ à l'heure locale (toISOString donnerait l'heure de Greenwich : un jour de décalage possible le soir). */
export function localDay(date: Date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

export function deliveryDayBounds(now: Date = new Date()): { min: string; max: string } {
  const last = new Date(now.getFullYear(), now.getMonth(), now.getDate() + DELIVERY_MAX_DAYS)
  return { min: localDay(now), max: localDay(last) }
}

export type DeliverySlotErrors = Partial<Record<'date' | 'time', string>>

/** Contrôle du jour et de l'heure choisis (le serveur refait le même contrôle : ce n'est qu'un confort). */
export function validateDeliverySlot(date: string, time: string, now: Date = new Date()): DeliverySlotErrors {
  const errors: DeliverySlotErrors = {}
  const { min, max } = deliveryDayBounds(now)

  if (!date) errors.date = 'Choisissez le jour de livraison.'
  else if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date))) errors.date = 'Ce jour n’est pas valide.'
  else if (date < min) errors.date = 'Ce jour est déjà passé.'
  else if (date > max) errors.date = `Choisissez un jour dans les ${DELIVERY_MAX_DAYS} prochains jours.`

  if (!time) errors.time = 'Choisissez l’heure de livraison.'
  else if (!(DELIVERY_HOURS as readonly string[]).includes(time)) errors.time = 'Cette heure n’est pas proposée.'
  else if (!errors.date && date === min && time <= `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`) errors.time = 'Cette heure est déjà passée.'

  return errors
}

/** « samedi 12 décembre à 10 h 00 » (vide si le client n'a rien choisi). */
export function deliverySlotLabel(delivery: Pick<NonNullable<Order['delivery']>, 'date' | 'time'> | null): string {
  if (!delivery?.date) return ''
  const [year, month, day] = delivery.date.split('-').map(Number)
  const label = new Date(year ?? 1970, (month ?? 1) - 1, day ?? 1).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
  if (!delivery.time) return label
  const [hour, minute] = delivery.time.split(':')
  return `${label} à ${Number(hour)} h ${minute}`
}

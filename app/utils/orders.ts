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
    delivery: reception === 'delivery' && delivery ? { address: text(delivery.address), recipient: text(delivery.recipient), phone: text(delivery.phone) } : null,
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

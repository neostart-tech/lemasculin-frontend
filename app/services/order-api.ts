import type { Paginated } from '~/types/admin'
import type { CreateOrderInput, DeliveryZone, DeliveryZoneInput, Order, OrderListQuery, OrderStatus, OnlinePaymentMethod } from '~/types/order'
import { demoStaffMember } from '~/services/admin-api'
import { DEMO_ORDERS_KEY, readStored } from '~/services/demo-data'
import { demoAccountSummary, demoAddressOf } from '~/services/account-api'
import { addressLine } from '~/utils/account'
import { canAssign, normalizeOrder, normalizeOrders, normalizeZones, validateDeliverySlot, validateZones } from '~/utils/orders'

/**
 * Commandes de la boutique, paiement en ligne et zones de livraison.
 * Les routes ci-dessous sont des PROPOSITIONS à valider avec l'API (voir commandes-paiement-livraison.md).
 * En mode démonstration (NUXT_PUBLIC_ADMIN_MOCK=true), tout est gardé dans ce navigateur et le paiement est simulé.
 */

export class OrderApiError extends Error {
  status: number
  fieldErrors: Record<string, string[]>

  constructor(message: string, status = 0, fieldErrors: Record<string, string[]> = {}) {
    super(message)
    this.name = 'OrderApiError'
    this.status = status
    this.fieldErrors = fieldErrors
  }
}

function toError(error: unknown): OrderApiError {
  if (error instanceof OrderApiError) return error
  const err = error as { data?: { message?: string; errors?: Record<string, string[]> }; statusCode?: number; status?: number }
  const status = err?.statusCode ?? err?.status ?? 0
  const message = status === 429
    ? 'Trop d’essais. Patientez quelques minutes avant de réessayer.'
    : err?.data?.message || 'Le serveur ne répond pas pour le moment. Réessayez dans un instant.'
  return new OrderApiError(message, status, err?.data?.errors ?? {})
}

/** Appels avec la session de la personne connectée (client ou gérant selon la route). */
function useCaller() {
  const config = useRuntimeConfig()
  const { authHeaders } = useAuth()

  return async function call<T>(path: string, options: Record<string, unknown> = {}): Promise<T> {
    try {
      return await ($fetch as (url: string, options: Record<string, unknown>) => Promise<T>)(
        `${String(config.public.apiBaseUrl)}${path}`,
        { ...options, headers: authHeaders() }
      )
    } catch (error) {
      throw toError(error)
    }
  }
}

/* -------------------------------------------------------------------------- */
/* Démonstration : tout reste dans ce navigateur                               */
/* -------------------------------------------------------------------------- */

const ORDERS_KEY = DEMO_ORDERS_KEY
export const MOCK_ZONES_KEY = 'masc-admin-mock-delivery-zones'
const PAUSE_MS = 120

/** `idempotency_key` : le code de la tentative de commande (voir CreateOrderInput) ; la démonstration le garde pour ne pas créer deux fois la même commande. */
type StoredOrder = Order & { account_id: number; idempotency_key?: string }

const pause = () => new Promise<void>(resolve => setTimeout(resolve, PAUSE_MS))
const readOrders = () => readStored<StoredOrder>(ORDERS_KEY)

function writeJson(key: string, items: unknown[]) {
  if (!import.meta.client) return
  try {
    localStorage.setItem(key, JSON.stringify(items))
  } catch {
    throw new OrderApiError('Le navigateur n’a plus de place pour enregistrer vos modifications.', 507)
  }
}

const writeOrders = (items: StoredOrder[]) => writeJson(ORDERS_KEY, items)
/** Ce que voit le client : jamais la personne de l'équipe qui prépare la commande. */
const publicOrder = ({ account_id: _owner, idempotency_key: _key, ...order }: StoredOrder): Order => ({ ...order, staff_id: null, staff_name: null })

/**
 * Ce que voit l'équipe. Le gérant voit tout. L'employé ne voit aucun montant (comme pour les factures et les passages) :
 * seulement quoi préparer, pour qui et où. En vrai, c'est le serveur qui retire ces champs ; ici, la démonstration le fait.
 */
function staffView({ account_id: _owner, idempotency_key: _key, ...order }: StoredOrder, role: string | undefined): Order {
  const base: Order = { ...order, staff_id: order.staff_id ?? null, staff_name: order.staff_name ?? null }
  if (role === 'admin') return base
  return {
    ...base,
    lines: base.lines.map(line => ({ ...line, unit_price: 0 })),
    subtotal: 0,
    delivery_fee: 0,
    total: 0,
    payment_method: null,
    payment_url: null,
    invoice_id: null,
    paid_on: null
  }
}
const today = () => new Date().toISOString().slice(0, 10)

function fieldErrors(errors: Record<string, string>): never {
  const mapped: Record<string, string[]> = {}
  for (const [key, value] of Object.entries(errors)) mapped[key] = [value]
  throw new OrderApiError('Vérifiez les champs signalés.', 422, mapped)
}

function nextNumber(all: StoredOrder[]): { id: number; number: string } {
  const year = new Date().getFullYear()
  const id = all.reduce((max, item) => Math.max(max, item.id), 0) + 1
  const sameYear = all.filter(item => item.number.startsWith(`CO-${year}-`)).length + 1
  return { id, number: `CO-${year}-${String(sameYear).padStart(4, '0')}` }
}

function findMine(all: StoredOrder[], accountId: number, id: number): StoredOrder {
  const found = all.find(item => item.id === id && item.account_id === accountId)
  if (!found) throw new OrderApiError('Cette commande n’existe pas ou n’est pas la vôtre.', 404)
  return found
}

/* -------------------------------------------------------------------------- */
/* Client : « Mes commandes » et paiement                                      */
/* -------------------------------------------------------------------------- */

export type OrderApi = {
  /** GET /me/orders : les commandes du client, la plus récente d'abord. */
  list(): Promise<Order[]>
  /** GET /me/orders/{id} (404 si ce n'est pas la sienne). Sert aussi à suivre le paiement au retour de la page de l'agrégateur. */
  get(id: number): Promise<Order>
  /**
   * POST /orders { lines: [{ product_id, quantity }], reception: 'pickup' | 'delivery', zone_id, address_id, delivery_date, delivery_time,
   * payment_method: 'mixx' | 'moov' | 'xpress' | 'card', idempotency_key }.
   * Le serveur recalcule les prix, les frais de la zone et le stock, copie l'adresse du carnet (elle doit appartenir au client),
   * contrôle le jour et l'heure de livraison, crée la commande « En attente de paiement » et renvoie la commande avec `payment_url`
   * (page de paiement de l'agrégateur). Si `idempotency_key` a déjà servi pour ce client, il renvoie la commande déjà créée, sans en créer une seconde.
   * 422 si un produit manque, si la zone est inconnue ou si le jour/l'heure ne sont pas valables.
   */
  create(input: CreateOrderInput): Promise<Order>
  /** POST /me/orders/{id}/pay { payment_method } : nouveau lien de paiement pour une commande en attente ou échouée. */
  pay(id: number, method: OnlinePaymentMethod): Promise<Order>
  /** POST /me/orders/{id}/cancel : seulement tant que rien n'est payé. */
  cancel(id: number): Promise<Order>
  /**
   * POST /me/payments/verify { token, order_id? } (PROPOSITION à valider avec le back).
   * `token` = celui que l'agrégateur ajoute à l'adresse de retour. Le SERVEUR le vérifie auprès de l'agrégateur, compare le montant au total
   * et rattache le paiement à une commande DU CLIENT connecté (404 sinon). Il renvoie la commande telle qu'elle est maintenant (payée, échouée
   * ou toujours en attente) : le front ne marque jamais une commande « payée » de lui-même. `order_id` est donné quand l'adresse de retour
   * est celle d'une commande ; sans lui, le serveur retrouve la commande d'après le jeton. 422 si le jeton est inconnu, périmé ou ne correspond pas.
   */
  verifyPayment(input: { token: string; order_id?: number }): Promise<Order>
}

function orderFrom(payload: unknown): Order {
  const order = normalizeOrder(payload)
  if (!order) throw new OrderApiError('La réponse du serveur est illisible. Réessayez dans un instant.', 502)
  return order
}

export function useOrderApi(): OrderApi {
  const config = useRuntimeConfig()
  const { user } = useAuth()

  if (!config.public.adminMock) {
    const call = useCaller()

    return {
      async list() {
        return normalizeOrders(await call<unknown>('/me/orders', { method: 'GET' }))
      },
      async get(id) {
        return orderFrom(await call<unknown>(`/me/orders/${id}`, { method: 'GET' }))
      },
      async create(input) {
        return orderFrom(await call<unknown>('/orders', {
          method: 'POST',
          body: {
            lines: input.lines.map(line => ({ product_id: line.product_id, quantity: line.quantity })),
            reception: input.reception,
            zone_id: input.zone_id,
            address_id: input.address_id,
            delivery_date: input.delivery_date,
            delivery_time: input.delivery_time,
            payment_method: input.payment_method,
            idempotency_key: input.idempotency_key
          }
        }))
      },
      async pay(id, method) {
        return orderFrom(await call<unknown>(`/me/orders/${id}/pay`, { method: 'POST', body: { payment_method: method } }))
      },
      async cancel(id) {
        return orderFrom(await call<unknown>(`/me/orders/${id}/cancel`, { method: 'POST', body: {} }))
      },
      async verifyPayment(input) {
        return orderFrom(await call<unknown>('/me/payments/verify', {
          method: 'POST',
          body: { token: input.token, ...(input.order_id ? { order_id: input.order_id } : {}) }
        }))
      }
    }
  }

  function account() {
    const found = demoAccountSummary(user.value?.id)
    if (!found) throw new OrderApiError('Votre session a expiré. Reconnectez-vous.', 401)
    return found
  }

  return {
    async list() {
      await pause()
      const mine = account()
      return readOrders()
        .filter(item => item.account_id === mine.id)
        .sort((a, b) => b.id - a.id)
        .map(publicOrder)
    },

    async get(id) {
      await pause()
      return publicOrder(findMine(readOrders(), account().id, id))
    },

    async create(input) {
      await pause()
      const mine = account()

      // Même tentative envoyée deux fois (double clic, réponse perdue) : on renvoie la commande déjà créée.
      const already = input.idempotency_key ? readOrders().find(item => item.account_id === mine.id && item.idempotency_key === input.idempotency_key) : undefined
      if (already) return publicOrder(already)

      const errors: Record<string, string> = {}
      if (!input.lines.length) errors.lines = 'Votre panier est vide.'

      const zones = readStored<DeliveryZone>(MOCK_ZONES_KEY)
      const zone = input.zone_id ? zones.find(item => item.id === input.zone_id) ?? null : null
      let delivery: Order['delivery'] = null

      if (input.reception === 'delivery') {
        const address = input.address_id ? demoAddressOf(mine.id, input.address_id) : null
        if (!address) errors.address_id = 'Choisissez une adresse de livraison.'
        else delivery = { address: addressLine(address), recipient: address.recipient, phone: address.phone, date: input.delivery_date, time: input.delivery_time }
        if (zones.length && !zone) errors.zone_id = 'Choisissez votre zone de livraison.'
        const slot = validateDeliverySlot(input.delivery_date ?? '', input.delivery_time ?? '')
        if (slot.date) errors.delivery_date = slot.date
        if (slot.time) errors.delivery_time = slot.time
      }
      if (Object.keys(errors).length) fieldErrors(errors)

      const all = readOrders()
      const { id, number } = nextNumber(all)
      const subtotal = input.lines.reduce((sum, line) => sum + line.unit_price * line.quantity, 0)
      const fee = input.reception === 'delivery' ? zone?.fee ?? 0 : 0

      const order: StoredOrder = {
        id,
        number,
        account_id: mine.id,
        status: 'pending_payment',
        reception: input.reception,
        lines: input.lines.map(line => ({ product_id: line.product_id, name: line.name, quantity: line.quantity, unit_price: line.unit_price })),
        subtotal,
        delivery_fee: fee,
        total: subtotal + fee,
        zone_name: input.reception === 'delivery' ? zone?.name ?? null : null,
        delivery_delay: input.reception === 'delivery' ? zone?.delay || null : null,
        delivery,
        payment_method: input.payment_method,
        payment_url: `/paiement/${id}`,
        client_id: mine.client_id,
        client_name: mine.name,
        client_phone: mine.phone,
        invoice_id: null,
        staff_id: null,
        staff_name: null,
        paid_on: null,
        created_at: new Date().toISOString(),
        idempotency_key: input.idempotency_key
      }
      writeOrders([...all, order])
      return publicOrder(order)
    },

    async pay(id, method) {
      await pause()
      const all = readOrders()
      const order = findMine(all, account().id, id)
      if (order.status !== 'pending_payment' && order.status !== 'payment_failed') throw new OrderApiError('Cette commande ne peut plus être payée.', 422)
      const updated: StoredOrder = { ...order, status: 'pending_payment', payment_method: method, payment_url: `/paiement/${id}` }
      writeOrders(all.map(item => (item.id === id ? updated : item)))
      return publicOrder(updated)
    },

    async cancel(id) {
      await pause()
      const all = readOrders()
      const order = findMine(all, account().id, id)
      if (order.status !== 'pending_payment' && order.status !== 'payment_failed') throw new OrderApiError('Une commande payée ne s’annule pas ici : contactez le salon.', 422)
      const updated: StoredOrder = { ...order, status: 'cancelled', payment_url: null }
      writeOrders(all.map(item => (item.id === id ? updated : item)))
      return publicOrder(updated)
    },
    async verifyPayment({ token, order_id: orderId }) {
      await pause()
      // Démonstration : le jeton de la page de paiement simulée a la forme « demo_<commande>_<résultat>_<hasard> ».
      // Un jeton inventé à la main, ou d'une autre commande, est refusé comme le ferait le serveur.
      const match = DEMO_PAYMENT_TOKEN.exec(token)
      if (!match) throw new OrderApiError('Ce lien de paiement n’est pas valide ou a déjà servi.', 422)
      const id = Number(match[1])
      if (orderId !== undefined && orderId !== id) throw new OrderApiError('Ce lien de paiement ne correspond pas à cette commande.', 422)
      return publicOrder(findMine(readOrders(), account().id, id))
    }
  }
}

/** Jeton de la page de paiement simulée : « demo_<id de commande>_<success|failure>_<hasard> ». */
const DEMO_PAYMENT_TOKEN = /^demo_(\d+)_(?:success|failure)_[a-f0-9]{8}$/

/** Fabrique le jeton que la « page de l'agrégateur » simulée ajoute à l'adresse de retour. */
export function demoPaymentToken(orderId: number, outcome: 'success' | 'failure'): string {
  const random = Array.from(crypto.getRandomValues(new Uint8Array(4)), byte => byte.toString(16).padStart(2, '0')).join('')
  return `demo_${orderId}_${outcome}_${random}`
}

/* -------------------------------------------------------------------------- */
/* Page de paiement simulée (démonstration seulement)                          */
/* -------------------------------------------------------------------------- */

export type SimulatedPayment = {
  /** La commande à payer (404 si ce n'est pas la sienne). */
  get(id: number): Promise<Order>
  /** Réponse de la « page de l'agrégateur » : payé, échoué ou abandonné. En vrai, c'est le serveur qui l'apprend de l'agrégateur. */
  settle(id: number, outcome: 'success' | 'failure'): Promise<Order>
}

export function useSimulatedPayment(): SimulatedPayment {
  const config = useRuntimeConfig()
  const { user } = useAuth()

  function guard() {
    if (!config.public.adminMock) throw new OrderApiError('Cette page n’existe pas.', 404)
    const found = demoAccountSummary(user.value?.id)
    if (!found) throw new OrderApiError('Votre session a expiré. Reconnectez-vous.', 401)
    return found
  }

  return {
    async get(id) {
      await pause()
      return publicOrder(findMine(readOrders(), guard().id, id))
    },
    async settle(id, outcome) {
      await pause()
      const all = readOrders()
      const order = findMine(all, guard().id, id)
      if (order.status !== 'pending_payment') return publicOrder(order)
      const updated: StoredOrder = outcome === 'success'
        ? { ...order, status: 'paid', paid_on: today(), payment_url: null }
        : { ...order, status: 'payment_failed', payment_url: null }
      writeOrders(all.map(item => (item.id === id ? updated : item)))
      return publicOrder(updated)
    }
  }
}

/* -------------------------------------------------------------------------- */
/* Gérant : page « Commandes »                                                 */
/* -------------------------------------------------------------------------- */

export type AdminOrdersApi = {
  /**
   * GET /admin/orders?status=&search=&unassigned=&page=&per_page=. Recherche : numéro, nom, téléphone.
   * Le gérant reçoit toutes les commandes. L'employé reçoit SEULEMENT celles qui lui sont attribuées (le serveur filtre), sans aucun montant.
   */
  list(query?: OrderListQuery): Promise<Paginated<Order>>
  /** GET /admin/orders/{id}. Employé : 403 si la commande ne lui est pas attribuée ; aucun montant dans la réponse. */
  get(id: number): Promise<Order>
  /**
   * POST /admin/orders/{id}/status { status } : 'ready' (si payée), 'completed' (si prête), 'cancelled' (si en attente ou échouée ; gérant seulement).
   * L'employé ne peut faire avancer que les commandes qui lui sont attribuées (403 sinon). Le paiement n'est JAMAIS changé ici : il vient de l'agrégateur.
   * 422 si l'étape n'est pas permise.
   */
  setStatus(id: number, status: OrderStatus): Promise<Order>
  /**
   * PATCH /admin/orders/{id} { staff_id } : le gérant attribue la commande à un membre de l'équipe (ou la retire avec null).
   * Seulement pour une commande payée ou prête (422 sinon) ; `staff_id` doit être un compte de l'équipe (422 sinon).
   */
  assign(id: number, staffId: number | null): Promise<Order>
}

function paginate<T>(items: T[], page = 1, perPage = 15): Paginated<T> {
  const size = Math.max(1, perPage)
  const total = items.length
  const lastPage = Math.max(1, Math.ceil(total / size))
  const current = Math.min(Math.max(1, page), lastPage)
  return { data: items.slice((current - 1) * size, current * size), meta: { current_page: current, last_page: lastPage, per_page: size, total } }
}

export function useAdminOrdersApi(): AdminOrdersApi {
  const config = useRuntimeConfig()
  const { user } = useAuth()

  if (!config.public.adminMock) {
    const call = useCaller()

    return {
      async list(query = {}) {
        const params: Record<string, string | number> = {}
        if (query.status) params.status = query.status
        if (query.search?.trim()) params.search = query.search.trim()
        if (query.assignment === 'unassigned') params.unassigned = 1
        if (query.page) params.page = query.page
        if (query.per_page) params.per_page = query.per_page
        const response = await call<{ data?: unknown[]; meta?: Paginated<Order>['meta'] } | unknown[]>('/admin/orders', { method: 'GET', query: params })
        const data = normalizeOrders(response)
        const meta = !Array.isArray(response) && response.meta ? response.meta : { current_page: 1, last_page: 1, per_page: data.length || 1, total: data.length }
        return { data, meta }
      },
      async get(id) {
        return orderFrom(await call<unknown>(`/admin/orders/${id}`, { method: 'GET' }))
      },
      async setStatus(id, status) {
        return orderFrom(await call<unknown>(`/admin/orders/${id}/status`, { method: 'POST', body: { status } }))
      },
      async assign(id, staffId) {
        return orderFrom(await call<unknown>(`/admin/orders/${id}`, { method: 'PATCH', body: { staff_id: staffId } }))
      }
    }
  }

  const role = () => user.value?.role
  const myId = () => (user.value && user.value.id > 0 ? user.value.id : null)
  const requireStaff = () => {
    if (role() !== 'admin' && role() !== 'employee') throw new OrderApiError('Cette page est réservée à l’équipe.', 403)
  }
  const requireAdmin = () => {
    if (role() !== 'admin') throw new OrderApiError('Seul le gérant peut faire cela.', 403)
  }
  /** Un employé n'atteint que les commandes qui lui sont attribuées. */
  const mayAccess = (order: StoredOrder) => role() === 'admin' || (myId() !== null && order.staff_id === myId())

  return {
    async list(query = {}) {
      await pause()
      requireStaff()
      const search = (query.search ?? '').trim().toLowerCase()
      const rows = readOrders()
        .filter(mayAccess)
        .filter(item => !query.status || item.status === query.status)
        .filter(item => query.assignment !== 'unassigned' || (canAssign(item) && !item.staff_id))
        .filter(item => !search || [item.number, item.client_name, item.client_phone].some(value => value.toLowerCase().includes(search)))
        .sort((a, b) => b.id - a.id)
        .map(item => staffView(item, role()))
      return paginate(rows, query.page, query.per_page)
    },

    async get(id) {
      await pause()
      requireStaff()
      const found = readOrders().find(item => item.id === id)
      if (!found) throw new OrderApiError('Cette commande n’existe pas.', 404)
      if (!mayAccess(found)) throw new OrderApiError('Cette commande ne vous est pas attribuée.', 403)
      return staffView(found, role())
    },

    async setStatus(id, status) {
      await pause()
      requireStaff()
      const all = readOrders()
      const order = all.find(item => item.id === id)
      if (!order) throw new OrderApiError('Cette commande n’existe pas.', 404)
      if (!mayAccess(order)) throw new OrderApiError('Cette commande ne vous est pas attribuée.', 403)
      if (role() !== 'admin' && status === 'cancelled') throw new OrderApiError('Seul le gérant peut annuler une commande.', 403)

      const allowed: Partial<Record<OrderStatus, OrderStatus[]>> = {
        paid: ['ready'],
        ready: ['completed'],
        pending_payment: ['cancelled'],
        payment_failed: ['cancelled']
      }
      if (!allowed[order.status]?.includes(status)) throw new OrderApiError('Cette étape n’est pas possible pour cette commande.', 422)

      const updated: StoredOrder = { ...order, status, payment_url: status === 'cancelled' ? null : order.payment_url }
      writeOrders(all.map(item => (item.id === id ? updated : item)))
      return staffView(updated, role())
    },

    async assign(id, staffId) {
      await pause()
      requireAdmin()
      const all = readOrders()
      const order = all.find(item => item.id === id)
      if (!order) throw new OrderApiError('Cette commande n’existe pas.', 404)
      if (!canAssign(order)) throw new OrderApiError('On attribue une commande une fois payée, tant qu’elle n’est pas remise.', 422)
      const member = staffId === null ? null : demoStaffMember(staffId)
      if (staffId !== null && !member) fieldErrors({ staff_id: 'Cette personne n’existe plus dans l’équipe.' })

      const updated: StoredOrder = { ...order, staff_id: member?.id ?? null, staff_name: member?.name ?? null }
      writeOrders(all.map(item => (item.id === id ? updated : item)))
      return staffView(updated, role())
    }
  }
}

/** Lien entre une commande et la facture faite d'après elle (démonstration : la facture garde `order_id`). */
export function markDemoOrderInvoiced(orderId: number, invoiceId: number) {
  const all = readOrders()
  if (!all.some(item => item.id === orderId)) return
  writeOrders(all.map(item => (item.id === orderId ? { ...item, invoice_id: invoiceId } : item)))
}

/* -------------------------------------------------------------------------- */
/* Zones de livraison                                                          */
/* -------------------------------------------------------------------------- */

export type DeliveryZonesApi = {
  /** Réponse publique pour le panier : GET /public/delivery-zones. Liste vide = le salon n'a rien réglé. */
  list(): Promise<DeliveryZone[]>
}

export type AdminDeliveryZonesApi = {
  /** GET /admin/delivery-zones (gérant). */
  list(): Promise<DeliveryZone[]>
  /**
   * PUT /admin/delivery-zones { zones: [{ id?, name, fee, delay }] } : remplace toute la liste, renvoie la liste à jour.
   * Les commandes déjà passées gardent le nom, les frais et le délai de leur zone (copie faite à la commande).
   */
  save(rows: DeliveryZoneInput[]): Promise<DeliveryZone[]>
}

export function useDeliveryZones(): DeliveryZonesApi {
  const config = useRuntimeConfig()
  const { request } = useApi()

  if (!config.public.adminMock) {
    return {
      async list() {
        try {
          return normalizeZones(await request<unknown>('/public/delivery-zones', { method: 'GET' }))
        } catch (error) {
          throw toError(error)
        }
      }
    }
  }

  return {
    async list() {
      await pause()
      return readStored<DeliveryZone>(MOCK_ZONES_KEY)
    }
  }
}

export function useAdminDeliveryZones(): AdminDeliveryZonesApi {
  const config = useRuntimeConfig()
  const { user } = useAuth()

  if (!config.public.adminMock) {
    const call = useCaller()
    return {
      async list() {
        return normalizeZones(await call<unknown>('/admin/delivery-zones', { method: 'GET' }))
      },
      async save(rows) {
        const zones = rows.map(row => ({ id: row.id, name: row.name.trim(), fee: Number(row.fee.trim().replace(/\s/g, '').replace(',', '.')), delay: row.delay.trim() }))
        return normalizeZones(await call<unknown>('/admin/delivery-zones', { method: 'PUT', body: { zones } }))
      }
    }
  }

  const requireAdmin = () => {
    if (user.value?.role !== 'admin') throw new OrderApiError('Les zones de livraison sont réservées au gérant.', 403)
  }

  return {
    async list() {
      await pause()
      requireAdmin()
      return readStored<DeliveryZone>(MOCK_ZONES_KEY)
    },

    async save(rows) {
      await pause()
      requireAdmin()
      const errors = validateZones(rows)
      if (Object.keys(errors).length) {
        const mapped: Record<string, string[]> = {}
        for (const [index, rowErrors] of Object.entries(errors)) {
          for (const [field, message] of Object.entries(rowErrors ?? {})) mapped[`zones.${index}.${field}`] = [message as string]
        }
        throw new OrderApiError('Vérifiez les zones signalées.', 422, mapped)
      }

      const existing = readStored<DeliveryZone>(MOCK_ZONES_KEY)
      let nextId = existing.reduce((max, zone) => Math.max(max, zone.id), 0) + 1
      const saved: DeliveryZone[] = rows.map(row => ({
        id: row.id && existing.some(zone => zone.id === row.id) ? row.id : nextId++,
        name: row.name.trim(),
        fee: Number(row.fee.trim().replace(/\s/g, '').replace(',', '.')),
        delay: row.delay.trim()
      }))
      writeJson(MOCK_ZONES_KEY, saved)
      return saved
    }
  }
}


import type {
  AdminInvoice,
  AdminInvoiceInput,
  InvoiceDocKind,
  InvoiceFormErrors,
  InvoiceLine,
  InvoiceStatus,
  PaymentMethodId
} from '~/types/admin'
import { isValidIsoDate } from '~/utils/openingHours'

export const INVOICE_LIMITS = { label: 120, name: 80, address: 200, note: 300, reference: 60, lines: 30, minDuration: 5, maxDuration: 720 }

/** Durée proposée pour un soin libre, et pour un soin du catalogue qui n'en a pas. */
export const DEFAULT_SERVICE_MINUTES = 60

export const isServiceLine = (line: Pick<InvoiceLine, 'kind'>) => line.kind === 'service'
export const isProductLine = (line: Pick<InvoiceLine, 'kind'>) => line.kind !== 'service'

/** Durées proposées dans la liste : de 15 min à 6 h, de 15 en 15. La durée actuelle est ajoutée si elle n'y est pas (ex. 50 min). */
export function durationChoices(current?: number | null): number[] {
  const list: number[] = []
  for (let minutes = 15; minutes <= 360; minutes += 15) list.push(minutes)
  if (current && Number.isFinite(current) && current > 0 && !list.includes(current)) list.push(current)
  return list.sort((a, b) => a - b)
}

export const INVOICE_STATUSES: { id: InvoiceStatus; label: string; badge: 'ok' | 'warn' | 'off' | 'error' }[] = [
  { id: 'unpaid', label: 'À payer', badge: 'warn' },
  { id: 'paid', label: 'Payée', badge: 'ok' },
  { id: 'cancelled', label: 'Annulée', badge: 'error' }
]

export function invoiceStatusInfo(status: string) {
  return INVOICE_STATUSES.find(item => item.id === status) ?? { id: status, label: status || 'Statut inconnu', badge: 'off' as const }
}

export const DOC_LABELS: Record<InvoiceDocKind, { title: string; short: string; prefix: string }> = {
  facture: { title: 'Facture', short: 'Facture', prefix: 'FA' },
  recu: { title: 'Reçu de paiement', short: 'Reçu', prefix: 'RE' }
}

/** Le reçu reprend le chiffre de la facture : FA-2026-0007 → RE-2026-0007. */
export function documentNumber(invoice: Pick<AdminInvoice, 'number'>, kind: InvoiceDocKind): string {
  const suffix = invoice.number.replace(/^[A-Za-z]+-/, '')
  return `${DOC_LABELS[kind].prefix}-${suffix}`
}

/** Documents qu'on peut imprimer pour cette facturation : la facture toujours ; le reçu une fois payée. */
export function availableDocuments(invoice: AdminInvoice): InvoiceDocKind[] {
  if (invoice.status === 'cancelled') return ['facture']
  const docs: InvoiceDocKind[] = ['facture']
  if (invoice.status === 'paid') docs.push('recu')
  return docs
}

/** Ligne telle qu'elle part vers le serveur (ou la démo) : un soin n'a pas de quantité (toujours 1), un produit n'a pas de durée. */
export const invoiceLineForApi = (line: InvoiceLine): InvoiceLine => ({
  kind: line.kind === 'service' ? 'service' : 'product',
  label: line.label.trim(),
  quantity: line.kind === 'service' ? 1 : line.quantity,
  duration_minutes: line.kind === 'service' ? line.duration_minutes : null,
  unit_price: line.unit_price
})

export const lineTotal = (line: Pick<InvoiceLine, 'quantity' | 'unit_price'>) => Math.round(line.quantity * line.unit_price)

export const linesSubtotal = (lines: InvoiceLine[]) => lines.reduce((sum, line) => sum + lineTotal(line), 0)

/** Net à payer : jamais négatif. */
export const invoiceTotal = (lines: InvoiceLine[], discount: number) => Math.max(0, linesSubtotal(lines) - Math.max(0, discount))

export function validateInvoiceForm(input: AdminInvoiceInput): InvoiceFormErrors {
  const errors: InvoiceFormErrors = {}

  if (!input.client_name.trim()) errors.client_name = 'Indiquez le nom du client.'
  else if (input.client_name.trim().length > INVOICE_LIMITS.name) errors.client_name = `Le nom est trop long (${INVOICE_LIMITS.name} caractères au maximum).`

  const digits = input.client_phone.replace(/\D/g, '')
  if (input.client_phone.trim() && (digits.length < 8 || digits.length > 15)) errors.client_phone = 'Ce numéro semble incomplet. Exemple : +228 90 00 00 00.'

  if (!isValidIsoDate(input.issued_on)) errors.issued_on = 'Choisissez la date de la facture.'

  const filled = input.lines.filter(line => line.label.trim() || line.unit_price > 0)
  const products = filled.filter(isProductLine)
  const services = filled.filter(isServiceLine)
  if (filled.length === 0) errors.lines = 'Ajoutez au moins une ligne : un soin ou un produit.'
  else if (filled.some(line => !line.label.trim())) errors.lines = 'Chaque ligne a besoin d’un nom.'
  else if (filled.some(line => !Number.isFinite(line.unit_price) || line.unit_price < 0)) errors.lines = 'Vérifiez les prix : ce sont des nombres, par exemple 15 000.'
  else if (products.some(line => !Number.isFinite(line.quantity) || line.quantity <= 0)) errors.lines = 'Vérifiez les quantités : la quantité d’un produit est au moins 1.'
  else if (services.some(line => !Number.isInteger(line.duration_minutes) || (line.duration_minutes ?? 0) < INVOICE_LIMITS.minDuration || (line.duration_minutes ?? 0) > INVOICE_LIMITS.maxDuration)) errors.lines = 'Choisissez la durée de chaque soin.'
  else if (filled.some(line => line.label.trim().length > INVOICE_LIMITS.label)) errors.lines = `Un nom de ligne est trop long (${INVOICE_LIMITS.label} caractères au maximum).`
  else if (input.delivery && products.length === 0) errors.lines = 'Une livraison concerne des produits : ajoutez-en un, ou retirez la livraison.'

  if (!Number.isFinite(input.discount) || input.discount < 0) errors.discount = 'La réduction est un montant, par exemple 2 000.'
  else if (input.discount > linesSubtotal(filled)) errors.discount = 'La réduction ne peut pas dépasser le total des lignes.'

  if (input.delivery) {
    if (!input.delivery.address.trim()) errors.delivery_address = 'Indiquez l’adresse de livraison.'
    const phone = input.delivery.phone.replace(/\D/g, '')
    if (phone.length < 8 || phone.length > 15) errors.delivery_phone = 'Indiquez un numéro pour joindre le client à la livraison.'
  }

  if (input.note.length > INVOICE_LIMITS.note) errors.note = `La note est trop longue (${INVOICE_LIMITS.note} caractères au maximum).`

  return errors
}

/** Erreurs de l'API (clés du serveur) → clés du formulaire. */
export function mapInvoiceApiErrors(fieldErrors: Record<string, string[]>): InvoiceFormErrors {
  const map: Record<string, keyof InvoiceFormErrors> = {
    client_name: 'client_name',
    client_phone: 'client_phone',
    issued_on: 'issued_on',
    lines: 'lines',
    discount: 'discount',
    'delivery.address': 'delivery_address',
    'delivery.phone': 'delivery_phone',
    note: 'note'
  }
  const result: InvoiceFormErrors = {}
  for (const [key, messages] of Object.entries(fieldErrors)) {
    const target = map[key] ?? (key.startsWith('lines') ? 'lines' : undefined)
    if (target && messages[0]) result[target] = messages[0]
  }
  return result
}

const METHODS: PaymentMethodId[] = ['mixx', 'moov', 'xpress', 'card', 'cash']

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

function amount(value: unknown): number {
  const number = Number(value)
  return Number.isFinite(number) ? number : 0
}

/** Réponse du serveur → facturation sûre à afficher. Retourne null si elle est illisible. */
export function normalizeInvoice(raw: unknown): AdminInvoice | null {
  if (!raw || typeof raw !== 'object') return null
  const item = raw as Record<string, unknown>
  const id = Number(item.id)
  if (!Number.isInteger(id) || id < 1) return null

  // Une ligne sans `kind` (anciennes factures) est un produit. Un soin n'a jamais de quantité : toujours 1.
  const lines: InvoiceLine[] = (Array.isArray(item.lines) ? item.lines : []).map((entry) => {
    const line = (entry ?? {}) as Record<string, unknown>
    const service = line.kind === 'service'
    const minutes = Math.round(amount(line.duration_minutes))
    return {
      kind: service ? 'service' : 'product',
      label: text(line.label ?? line.name),
      quantity: service ? 1 : amount(line.quantity) || 1,
      duration_minutes: service ? (minutes > 0 ? minutes : DEFAULT_SERVICE_MINUTES) : null,
      unit_price: amount(line.unit_price)
    }
  })

  const delivery = item.delivery && typeof item.delivery === 'object' ? (item.delivery as Record<string, unknown>) : null
  const status = ['unpaid', 'paid', 'cancelled'].includes(String(item.status)) ? (item.status as InvoiceStatus) : 'unpaid'
  const method = METHODS.includes(item.payment_method as PaymentMethodId) ? (item.payment_method as PaymentMethodId) : null
  const discount = amount(item.discount)

  return {
    id,
    number: text(item.number) || `FA-${id}`,
    issued_on: text(item.issued_on),
    client_id: Number.isInteger(Number(item.client_id)) && Number(item.client_id) > 0 ? Number(item.client_id) : null,
    client_name: text(item.client_name),
    client_phone: text(item.client_phone),
    lines,
    discount,
    total: item.total !== undefined ? amount(item.total) : invoiceTotal(lines, discount),
    status,
    payment_method: method,
    payment_reference: text(item.payment_reference) || null,
    paid_on: text(item.paid_on) || null,
    delivery: delivery ? { address: text(delivery.address), phone: text(delivery.phone) } : null,
    note: text(item.note) || null,
    visit_id: Number.isInteger(Number(item.visit_id)) && Number(item.visit_id) > 0 ? Number(item.visit_id) : null,
    order_id: Number.isInteger(Number(item.order_id)) && Number(item.order_id) > 0 ? Number(item.order_id) : null,
    created_at: text(item.created_at) || null
  }
}

import type { AdminReport, AdminVisit, ReportDay, ReportPackage, ReportProduct, ReportService, ReportStaff } from '~/types/admin'
import { dateToIso, isoToDate, isoWeekday, isValidIsoDate } from '~/utils/openingHours'
import { addDays } from '~/utils/subscriptions'

/* -------------------------------------------------------------------------- */
/* Périodes                                                                    */
/* -------------------------------------------------------------------------- */

export type ReportPeriodKind = 'jour' | 'semaine' | 'mois' | 'trimestre' | 'annee' | 'libre'

export const REPORT_PERIODS: { id: ReportPeriodKind; label: string }[] = [
  { id: 'jour', label: 'Jour' },
  { id: 'semaine', label: 'Semaine' },
  { id: 'mois', label: 'Mois' },
  { id: 'trimestre', label: 'Trimestre' },
  { id: 'annee', label: 'Année' },
  { id: 'libre', label: 'Autre période' }
]

export type DateRange = { from: string; to: string }

const pad = (value: number) => String(value).padStart(2, '0')

/** Nombre de jours entre deux dates (to − from), 0 si c'est le même jour. */
export function daysBetween(from: string, to: string): number {
  return Math.round((isoToDate(to).getTime() - isoToDate(from).getTime()) / 86_400_000)
}

/** Nombre de jours d'une période, bornes comprises. */
export function spanDays(range: DateRange): number {
  return daysBetween(range.from, range.to) + 1
}

function monthEnd(year: number, month: number): string {
  // Le jour 0 du mois suivant est le dernier jour de ce mois.
  return dateToIso(new Date(year, month, 0, 12))
}

/** La période qui contient `anchor` (semaine du lundi au dimanche, trimestres civils). Pour « libre », renvoie `anchor` seul. */
export function periodRange(kind: ReportPeriodKind, anchor: string): DateRange {
  const year = Number(anchor.slice(0, 4))
  const month = Number(anchor.slice(5, 7))

  if (kind === 'semaine') {
    const monday = addDays(anchor, 1 - isoWeekday(anchor))
    return { from: monday, to: addDays(monday, 6) }
  }

  if (kind === 'mois') return { from: `${year}-${pad(month)}-01`, to: monthEnd(year, month) }

  if (kind === 'trimestre') {
    const first = Math.floor((month - 1) / 3) * 3 + 1
    return { from: `${year}-${pad(first)}-01`, to: monthEnd(year, first + 2) }
  }

  if (kind === 'annee') return { from: `${year}-01-01`, to: `${year}-12-31` }

  return { from: anchor, to: anchor }
}

/** La période d'avant (delta = -1) ou d'après (+1), de même nature. Pour « libre » : même durée. */
export function shiftRange(kind: ReportPeriodKind, range: DateRange, delta: number): DateRange {
  const year = Number(range.from.slice(0, 4))
  const month = Number(range.from.slice(5, 7))

  if (kind === 'jour') return periodRange('jour', addDays(range.from, delta))
  if (kind === 'semaine') return periodRange('semaine', addDays(range.from, 7 * delta))
  if (kind === 'mois') return periodRange('mois', dateToIso(new Date(year, month - 1 + delta, 1, 12)))
  if (kind === 'trimestre') return periodRange('trimestre', dateToIso(new Date(year, month - 1 + 3 * delta, 1, 12)))
  if (kind === 'annee') return periodRange('annee', `${year + delta}-01-01`)

  const length = spanDays(range)
  return { from: addDays(range.from, length * delta), to: addDays(range.to, length * delta) }
}

export type Comparison = {
  /** Ce qu'on interroge pour « maintenant » : la période, coupée à aujourd'hui si elle n'est pas finie. */
  current: DateRange
  /** La période d'avant, de même longueur que `current`. */
  previous: DateRange
  /** Vrai si la période n'est pas terminée : on la compare au même nombre de jours de la période d'avant. */
  partial: boolean
}

/**
 * Compare ce qui s'est passé avec la période d'avant, à durée égale :
 * pour un mois commencé depuis 18 jours, on compare avec les 18 premiers jours du mois précédent.
 */
export function comparisonRanges(kind: ReportPeriodKind, range: DateRange, today: string): Comparison {
  const full = shiftRange(kind, range, -1)

  if (today >= range.to || today < range.from) {
    return { current: range, previous: full, partial: false }
  }

  const elapsed = daysBetween(range.from, today)
  const end = addDays(full.from, elapsed)

  return {
    current: { from: range.from, to: today },
    previous: { from: full.from, to: end < full.to ? end : full.to },
    partial: true
  }
}

const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre']
const MONTHS_SHORT = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.']

const dayNumber = (iso: string) => Number(iso.slice(8, 10))
const monthIndex = (iso: string) => Number(iso.slice(5, 7)) - 1
const yearOf = (iso: string) => iso.slice(0, 4)

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

/** « 16 au 22 novembre 2026 », « 30 novembre au 6 décembre 2026 », « 28 décembre 2026 au 3 janvier 2027 ». */
export function formatRange(range: DateRange): string {
  const { from, to } = range
  if (from === to) return `${dayNumber(from)} ${MONTHS[monthIndex(from)]} ${yearOf(from)}`
  const first = dayNumber(from) === 1 ? '1er' : String(dayNumber(from))

  if (yearOf(from) !== yearOf(to)) return `${first} ${MONTHS[monthIndex(from)]} ${yearOf(from)} au ${dayNumber(to)} ${MONTHS[monthIndex(to)]} ${yearOf(to)}`
  if (monthIndex(from) !== monthIndex(to)) return `${first} ${MONTHS[monthIndex(from)]} au ${dayNumber(to)} ${MONTHS[monthIndex(to)]} ${yearOf(to)}`
  return `${first} au ${dayNumber(to)} ${MONTHS[monthIndex(to)]} ${yearOf(to)}`
}

/** Titre de la période affichée. */
export function periodTitle(kind: ReportPeriodKind, range: DateRange): string {
  if (kind === 'jour') {
    return capitalize(new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(isoToDate(range.from)))
  }
  if (kind === 'semaine') return `Semaine du ${formatRange(range)}`
  if (kind === 'mois') return `${capitalize(MONTHS[monthIndex(range.from)] ?? '')} ${yearOf(range.from)}`
  if (kind === 'trimestre') {
    const number = Math.floor(monthIndex(range.from) / 3) + 1
    return `${number === 1 ? '1er' : `${number}e`} trimestre ${yearOf(range.from)}`
  }
  if (kind === 'annee') return `Année ${yearOf(range.from)}`
  return `Du ${formatRange(range)}`
}

/** Seconde ligne du titre : les mois d'un trimestre, sinon rien. */
export function periodSubtitle(kind: ReportPeriodKind, range: DateRange): string {
  return kind === 'trimestre' ? `${MONTHS[monthIndex(range.from)]} à ${MONTHS[monthIndex(range.to)]}` : ''
}

/** Les deux dates sont réelles et dans l'ordre. */
export function isValidRange(from: string, to: string): boolean {
  return isValidIsoDate(from) && isValidIsoDate(to) && from <= to
}

/* -------------------------------------------------------------------------- */
/* Lecture tolérante de la réponse du serveur                                  */
/* -------------------------------------------------------------------------- */

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function count(value: unknown): number {
  const number = Number(value)
  return Number.isFinite(number) && number > 0 ? Math.round(number) : 0
}

/** Montant en FCFA : accepte un nombre ou un texte (« 15000 », « 15 000 »). */
function money(value: unknown): number {
  if (typeof value === 'number') return Number.isFinite(value) && value > 0 ? Math.round(value) : 0
  if (typeof value !== 'string') return 0
  const number = Number(value.replace(/[\s  ]/g, '').replace(',', '.'))
  return Number.isFinite(number) && number > 0 ? Math.round(number) : 0
}

function name(value: unknown, fallback: string): string {
  return typeof value === 'string' && value.trim() ? value.trim() : fallback
}

function idOf(value: unknown): number | null {
  const number = Number(value)
  return Number.isInteger(number) && number > 0 ? number : null
}

function list(value: unknown): unknown[] {
  return Array.isArray(value) ? value : []
}

function readServices(value: unknown): ReportService[] {
  return list(value)
    .filter(isRecord)
    .map(row => ({ service_id: idOf(row.service_id), name: name(row.name ?? row.service_name, 'Autre soin'), visits_count: count(row.visits_count), amount: money(row.amount) }))
}

/**
 * Lit la réponse de GET /admin/reports. Renvoie null si la réponse n'est pas un objet.
 * Les nombres manquants valent 0 et les lignes illisibles sont ignorées.
 */
export function normalizeReport(payload: unknown, range: DateRange): AdminReport | null {
  const root = isRecord(payload) && isRecord(payload.data) ? payload.data : payload
  if (!isRecord(root)) return null

  return {
    from: typeof root.from === 'string' && isValidIsoDate(root.from) ? root.from : range.from,
    to: typeof root.to === 'string' && isValidIsoDate(root.to) ? root.to : range.to,
    visits_count: count(root.visits_count),
    visits_amount: money(root.visits_amount),
    subscription_sessions_count: count(root.subscription_sessions_count),
    clients_count: count(root.clients_count),
    subscriptions_sold_count: count(root.subscriptions_sold_count),
    subscriptions_sold_amount: money(root.subscriptions_sold_amount),
    orders_count: count(root.orders_count),
    orders_amount: money(root.orders_amount),
    days: list(root.days)
      .filter(isRecord)
      .filter(row => typeof row.date === 'string' && isValidIsoDate(row.date))
      .map(row => ({
        date: String(row.date),
        visits_count: count(row.visits_count),
        visits_amount: money(row.visits_amount),
        subscriptions_count: count(row.subscriptions_count),
        subscriptions_amount: money(row.subscriptions_amount),
        orders_count: count(row.orders_count),
        orders_amount: money(row.orders_amount)
      })),
    services: readServices(root.services),
    staff: list(root.staff)
      .filter(isRecord)
      .map(row => ({
        staff_id: idOf(row.staff_id),
        name: name(row.name ?? row.staff_name, 'Sans employé'),
        visits_count: count(row.visits_count),
        amount: money(row.amount),
        clients_count: count(row.clients_count),
        days_count: count(row.days_count),
        services: readServices(row.services)
      })),
    packages: list(root.packages)
      .filter(isRecord)
      .map(row => ({ package_id: idOf(row.package_id), name: name(row.name ?? row.package_name, 'Forfait'), sold_count: count(row.sold_count), amount: money(row.amount) })),
    products: list(root.products)
      .filter(isRecord)
      .map(row => ({ product_id: idOf(row.product_id), name: name(row.name ?? row.product_name, 'Produit'), quantity: count(row.quantity), amount: money(row.amount) }))
  }
}

/* -------------------------------------------------------------------------- */
/* Calcul (utilisé par la démo ; le vrai serveur fait le même calcul)          */
/* -------------------------------------------------------------------------- */

export type SoldSubscription = { package_id: number | null; package_name: string; sold_on: string; amount: string | number | null }

/** Une commande de la boutique, telle que le calcul en a besoin. Seules les commandes payées (payée, prête, remise) comptent. */
export type PaidOrder = {
  status: string
  paid_on: string | null
  total: number
  lines: { product_id: number | null; name: string; quantity: number; unit_price: number }[]
}

const COUNTED_ORDER_STATUSES = ['paid', 'ready', 'completed']

function toAmount(value: string | number | null | undefined): number {
  return money(typeof value === 'string' ? value : value ?? 0)
}

function byCountThenAmount<T extends { name: string; amount: number }>(key: (item: T) => number) {
  return (a: T, b: T) => key(b) - key(a) || b.amount - a.amount || a.name.localeCompare(b.name, 'fr')
}

function groupServices(visits: AdminVisit[]): ReportService[] {
  const groups = new Map<string, ReportService>()

  for (const visit of visits) {
    const key = visit.service_id !== null ? `id:${visit.service_id}` : `name:${visit.service_name}`
    const group = groups.get(key) ?? { service_id: visit.service_id, name: visit.service_name.trim() || 'Autre soin', visits_count: 0, amount: 0 }
    group.visits_count += 1
    group.amount += toAmount(visit.amount)
    groups.set(key, group)
  }

  return [...groups.values()].sort(byCountThenAmount(item => item.visits_count))
}

/** Les chiffres d'une période, à partir des passages et des ventes d'abonnement. */
export function buildReport(range: DateRange, allVisits: AdminVisit[], allSales: SoldSubscription[], allOrders: PaidOrder[] = []): AdminReport {
  const visits = allVisits.filter(visit => visit.visited_on >= range.from && visit.visited_on <= range.to)
  const sales = allSales.filter(sale => sale.sold_on >= range.from && sale.sold_on <= range.to)
  const orders = allOrders.filter(order => COUNTED_ORDER_STATUSES.includes(order.status) && order.paid_on !== null && order.paid_on >= range.from && order.paid_on <= range.to)

  const days = new Map<string, ReportDay>()
  const day = (date: string): ReportDay => {
    const found = days.get(date) ?? { date, visits_count: 0, visits_amount: 0, subscriptions_count: 0, subscriptions_amount: 0, orders_count: 0, orders_amount: 0 }
    days.set(date, found)
    return found
  }
  for (const visit of visits) {
    const entry = day(visit.visited_on)
    entry.visits_count += 1
    entry.visits_amount += toAmount(visit.amount)
  }
  for (const sale of sales) {
    const entry = day(sale.sold_on)
    entry.subscriptions_count += 1
    entry.subscriptions_amount += toAmount(sale.amount)
  }
  for (const order of orders) {
    const entry = day(order.paid_on as string)
    entry.orders_count += 1
    entry.orders_amount += toAmount(order.total)
  }

  const staffGroups = new Map<string, AdminVisit[]>()
  for (const visit of visits) {
    const key = visit.staff_id !== null ? `id:${visit.staff_id}` : `name:${visit.staff_name}`
    staffGroups.set(key, [...(staffGroups.get(key) ?? []), visit])
  }
  const staff: ReportStaff[] = [...staffGroups.values()]
    .map((rows) => {
      const first = rows[0]!
      return {
        staff_id: first.staff_id,
        name: first.staff_name.trim() || 'Sans employé',
        visits_count: rows.length,
        amount: rows.reduce((total, row) => total + toAmount(row.amount), 0),
        clients_count: new Set(rows.map(row => row.client_id)).size,
        days_count: new Set(rows.map(row => row.visited_on)).size,
        services: groupServices(rows)
      }
    })
    .sort(byCountThenAmount(item => item.amount))

  const packageGroups = new Map<string, ReportPackage>()
  for (const sale of sales) {
    const key = sale.package_id !== null ? `id:${sale.package_id}` : `name:${sale.package_name}`
    const group = packageGroups.get(key) ?? { package_id: sale.package_id, name: sale.package_name.trim() || 'Forfait', sold_count: 0, amount: 0 }
    group.sold_count += 1
    group.amount += toAmount(sale.amount)
    packageGroups.set(key, group)
  }

  const productGroups = new Map<string, ReportProduct>()
  for (const order of orders) {
    for (const line of order.lines) {
      const key = line.product_id !== null ? `id:${line.product_id}` : `name:${line.name}`
      const group = productGroups.get(key) ?? { product_id: line.product_id, name: line.name.trim() || 'Produit', quantity: 0, amount: 0 }
      group.quantity += line.quantity
      group.amount += toAmount(line.quantity * line.unit_price)
      productGroups.set(key, group)
    }
  }

  return {
    from: range.from,
    to: range.to,
    visits_count: visits.length,
    visits_amount: visits.reduce((total, visit) => total + toAmount(visit.amount), 0),
    // Une venue = une séance : plusieurs soins le même jour pour un même abonnement comptent une fois.
    subscription_sessions_count: new Set(visits.filter(visit => visit.subscription_id !== null).map(visit => `${visit.subscription_id}|${visit.visited_on}`)).size,
    clients_count: new Set(visits.map(visit => visit.client_id)).size,
    subscriptions_sold_count: sales.length,
    subscriptions_sold_amount: sales.reduce((total, sale) => total + toAmount(sale.amount), 0),
    orders_count: orders.length,
    orders_amount: orders.reduce((total, order) => total + toAmount(order.total), 0),
    days: [...days.values()].sort((a, b) => a.date.localeCompare(b.date)),
    services: groupServices(visits),
    staff,
    packages: [...packageGroups.values()].sort(byCountThenAmount(item => item.sold_count)),
    products: [...productGroups.values()].sort(byCountThenAmount(item => item.quantity))
  }
}

/* -------------------------------------------------------------------------- */
/* Chiffres dérivés, comparaison, graphique                                    */
/* -------------------------------------------------------------------------- */

/** Chiffre d'affaires : l'argent encaissé aux passages + celui des abonnements vendus + celui des commandes de la boutique payées en ligne. */
export function reportRevenue(report: AdminReport): number {
  return report.visits_amount + report.subscriptions_sold_amount + report.orders_amount
}

/** Variation en pourcentage par rapport à la période d'avant. Null si la période d'avant vaut 0 (aucune base de comparaison). */
export function percentChange(current: number, previous: number): number | null {
  if (!(previous > 0)) return null
  return Math.round(((current - previous) / previous) * 100)
}

export type Trend = { direction: 'up' | 'down' | 'flat' | 'none'; text: string }

/** Phrase de comparaison : « En hausse de 12 % (avant : 120 000) ». Jamais un pourcentage sans base. */
export function describeChange(current: number, previous: number, format: (value: number) => string): Trend {
  if (previous <= 0 && current <= 0) return { direction: 'none', text: 'Rien sur la période d’avant non plus' }
  if (previous <= 0) return { direction: 'up', text: 'Rien sur la période d’avant' }

  const change = percentChange(current, previous) ?? 0
  const nbsp = ' '
  if (change === 0) return { direction: 'flat', text: `Stable (avant : ${format(previous)})` }
  if (change > 0) return { direction: 'up', text: `En hausse de ${change}${nbsp}% (avant : ${format(previous)})` }
  return { direction: 'down', text: `En baisse de ${Math.abs(change)}${nbsp}% (avant : ${format(previous)})` }
}

export type ChartUnit = 'day' | 'week' | 'month'

export type ChartBucket = {
  key: string
  /** Texte court sous la colonne. */
  label: string
  /** Texte complet pour la bulle et le lecteur d'écran. */
  title: string
  from: string
  to: string
  amount: number
  visits_amount: number
  subscriptions_amount: number
  orders_amount: number
  visits_count: number
  /** Vrai si cette colonne est dans le futur (rien à montrer encore). */
  future: boolean
}

/** Une colonne par jour jusqu'à 31 jours, par semaine jusqu'à 14 semaines, sinon par mois. */
export function chartUnit(range: DateRange): ChartUnit {
  const span = spanDays(range)
  if (span <= 31) return 'day'
  if (span <= 98) return 'week'
  return 'month'
}

export function chartBuckets(range: DateRange, days: ReportDay[], today: string): { unit: ChartUnit; buckets: ChartBucket[] } {
  const unit = chartUnit(range)
  const spans: DateRange[] = []

  if (unit === 'day') {
    for (let date = range.from; date <= range.to; date = addDays(date, 1)) spans.push({ from: date, to: date })
  } else if (unit === 'week') {
    for (let monday = addDays(range.from, 1 - isoWeekday(range.from)); monday <= range.to; monday = addDays(monday, 7)) {
      spans.push({ from: monday < range.from ? range.from : monday, to: addDays(monday, 6) > range.to ? range.to : addDays(monday, 6) })
    }
  } else {
    let first = periodRange('mois', range.from)
    while (first.from <= range.to) {
      spans.push({ from: first.from < range.from ? range.from : first.from, to: first.to > range.to ? range.to : first.to })
      first = shiftRange('mois', first, 1)
    }
  }

  const buckets = spans.map((span): ChartBucket => {
    const inside = days.filter(entry => entry.date >= span.from && entry.date <= span.to)
    const visitsAmount = inside.reduce((total, entry) => total + entry.visits_amount, 0)
    const subscriptionsAmount = inside.reduce((total, entry) => total + entry.subscriptions_amount, 0)
    const ordersAmount = inside.reduce((total, entry) => total + entry.orders_amount, 0)

    let label: string
    let title: string
    if (unit === 'day') {
      label = String(dayNumber(span.from))
      title = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }).format(isoToDate(span.from))
    } else if (unit === 'week') {
      label = `${dayNumber(span.from)} ${MONTHS_SHORT[monthIndex(span.from)]}`
      title = `Semaine du ${formatRange(span)}`
    } else {
      label = MONTHS_SHORT[monthIndex(span.from)] ?? ''
      title = `${capitalize(MONTHS[monthIndex(span.from)] ?? '')} ${yearOf(span.from)}`
    }

    return {
      key: span.from,
      label,
      title,
      from: span.from,
      to: span.to,
      amount: visitsAmount + subscriptionsAmount + ordersAmount,
      visits_amount: visitsAmount,
      subscriptions_amount: subscriptionsAmount,
      orders_amount: ordersAmount,
      visits_count: inside.reduce((total, entry) => total + entry.visits_count, 0),
      future: span.from > today
    }
  })

  return { unit, buckets }
}

/** Échelle de l'axe : une graduation tous les 1, 2, 2,5 ou 5 (× une puissance de 10), environ 4 graduations, plafond au-dessus du plus grand chiffre. */
export function niceScale(max: number): { top: number; ticks: number[] } {
  if (!(max > 0)) return { top: 4000, ticks: [0, 1000, 2000, 3000, 4000] }

  const rough = max / 4
  const power = 10 ** Math.floor(Math.log10(rough))
  const unit = rough / power
  const step = (unit <= 1 ? 1 : unit <= 2 ? 2 : unit <= 2.5 ? 2.5 : unit <= 5 ? 5 : 10) * power
  const top = Math.ceil(max / step) * step
  const ticks: number[] = []
  for (let value = 0; value <= top + step / 2; value += step) ticks.push(Math.round(value))

  return { top, ticks }
}

/** Graduation de l'axe : en entier sous le million (« 50 000 »), sinon en millions (« 1,5 M »). */
export function formatAxis(value: number): string {
  if (value >= 1_000_000) return `${new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 }).format(value / 1_000_000)} M`
  return new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(value).replace(/[  ]/g, ' ')
}

/* -------------------------------------------------------------------------- */
/* Tableau téléchargeable                                                      */
/* -------------------------------------------------------------------------- */

function cell(value: string | number): string {
  const text = String(value)
  return /[";\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

/** Le rapport en texte pour Excel / LibreOffice : colonnes séparées par « ; » (réglage français), montants en nombre entier. */
export function reportToCsv(report: AdminReport, title: string): string {
  const rows: Array<Array<string | number>> = []
  const blank = () => rows.push([])

  rows.push(['Le Masculin — rapport'])
  rows.push([title])
  rows.push(['Du', report.from, 'au', report.to])
  blank()

  rows.push(['Chiffres clés'])
  rows.push(['Chiffre d’affaires (F CFA)', reportRevenue(report)])
  rows.push(['Encaissé aux passages (F CFA)', report.visits_amount])
  rows.push(['Abonnements vendus', report.subscriptions_sold_count])
  rows.push(['Encaissé pour les abonnements (F CFA)', report.subscriptions_sold_amount])
  rows.push(['Commandes de la boutique payées en ligne', report.orders_count])
  rows.push(['Encaissé pour les commandes de la boutique (F CFA)', report.orders_amount])
  rows.push(['Passages', report.visits_count])
  rows.push(['Séances d’abonnement utilisées', report.subscription_sessions_count])
  rows.push(['Clients venues', report.clients_count])
  blank()

  rows.push(['Jour par jour'])
  rows.push(['Date', 'Passages', 'Encaissé aux passages (F CFA)', 'Abonnements vendus', 'Encaissé abonnements (F CFA)', 'Commandes de la boutique', 'Encaissé boutique (F CFA)', 'Total (F CFA)'])
  for (const entry of report.days) {
    rows.push([entry.date, entry.visits_count, entry.visits_amount, entry.subscriptions_count, entry.subscriptions_amount, entry.orders_count, entry.orders_amount, entry.visits_amount + entry.subscriptions_amount + entry.orders_amount])
  }
  blank()

  rows.push(['Par soin'])
  rows.push(['Soin', 'Passages', 'Montant (F CFA)'])
  for (const service of report.services) rows.push([service.name, service.visits_count, service.amount])
  blank()

  rows.push(['Par employé et par soin'])
  rows.push(['Employé', 'Soin', 'Passages', 'Montant (F CFA)'])
  for (const member of report.staff) {
    for (const service of member.services) rows.push([member.name, service.name, service.visits_count, service.amount])
    rows.push([member.name, 'Cumul', member.visits_count, member.amount])
  }
  blank()

  rows.push(['Abonnements vendus par forfait'])
  rows.push(['Forfait', 'Vendus', 'Montant (F CFA)'])
  for (const item of report.packages) rows.push([item.name, item.sold_count, item.amount])
  blank()

  rows.push(['Produits vendus par la boutique (commandes payées en ligne)'])
  rows.push(['Produit', 'Quantité', 'Montant (F CFA)'])
  for (const item of report.products) rows.push([item.name, item.quantity, item.amount])

  return rows.map(row => row.map(cell).join(';')).join('\r\n')
}

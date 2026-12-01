import type {
  AdminReferralTier,
  ClientReferee,
  ClientReferral,
  ClientReward,
  ReferralDiscountKind,
  ReferralTierErrors
} from '~/types/admin'
import { formatFcfa } from '~/utils/adminFormat'
import { MAX_AMOUNT } from '~/utils/visits'

/**
 * Règles du parrainage. Les paliers sont réglés par le gérant : aucun n'existe au départ, aucune valeur n'est inventée.
 *
 * - Un client peut être « parrainé par » un autre client.
 * - Un client parrainé compte dès qu'il a fait au moins un passage.
 * - Quand un client a parrainé assez de clients pour un palier, il a droit à la réduction de ce palier, UNE SEULE FOIS.
 * - La réduction s'applique à un passage payé (pas à une séance d'abonnement) ; le serveur fait le calcul.
 */

export const TIER_LIMITS = { referrals_max: 99, percent_max: 100 } as const

export const DISCOUNT_KINDS: { id: ReferralDiscountKind; label: string }[] = [
  { id: 'percent', label: 'Pourcentage' },
  { id: 'amount', label: 'Montant fixe' }
]

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : typeof value === 'number' ? String(value) : ''
}

function wholeNumber(value: unknown): number | null {
  const number = typeof value === 'string' && value.trim() !== '' ? Number(value.replace(/[\s  ]/g, '')) : value
  return typeof number === 'number' && Number.isInteger(number) ? number : null
}

/* ---------- Lecture tolérante de l'API ---------- */

function unwrap(payload: unknown): unknown {
  return payload && typeof payload === 'object' && !Array.isArray(payload) && 'data' in payload ? (payload as { data: unknown }).data : payload
}

export function normalizeTier(payload: unknown): AdminReferralTier | null {
  const raw = unwrap(payload)
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const row = raw as Record<string, unknown>

  const id = wholeNumber(row.id)
  const required = wholeNumber(row.referrals_required)
  const value = wholeNumber(row.value)
  const kind = row.kind === 'percent' || row.kind === 'amount' ? row.kind : null

  if (id === null || id < 1 || required === null || required < 1 || value === null || value < 1 || !kind) return null

  return { id, referrals_required: required, kind, value, created_at: text(row.created_at) || null }
}

export function normalizeTiers(payload: unknown): AdminReferralTier[] | null {
  const list = unwrap(payload)
  if (!Array.isArray(list)) return null

  return sortTiers(list.map(normalizeTier).filter((tier): tier is AdminReferralTier => tier !== null))
}

export function sortTiers(tiers: AdminReferralTier[]): AdminReferralTier[] {
  return [...tiers].sort((a, b) => a.referrals_required - b.referrals_required || a.id - b.id)
}

export function normalizeReferral(payload: unknown): ClientReferral | null {
  const raw = unwrap(payload)
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const row = raw as Record<string, unknown>

  const referrerRaw = row.referrer && typeof row.referrer === 'object' ? (row.referrer as Record<string, unknown>) : null
  const referrerId = referrerRaw ? wholeNumber(referrerRaw.id) : null
  const referrerName = referrerRaw ? text(referrerRaw.name) : ''

  const referees: ClientReferee[] = Array.isArray(row.referees)
    ? row.referees.flatMap((entry) => {
        const item = entry && typeof entry === 'object' ? (entry as Record<string, unknown>) : null
        const id = item ? wholeNumber(item.id) : null
        const name = item ? text(item.name) : ''
        const visits = item ? wholeNumber(item.visits_count) : null
        return id !== null && id >= 1 && name ? [{ id, name, visits_count: visits !== null && visits > 0 ? visits : 0 }] : []
      })
    : []

  const rewards: ClientReward[] = Array.isArray(row.rewards)
    ? row.rewards.flatMap((entry) => {
        const item = entry && typeof entry === 'object' ? (entry as Record<string, unknown>) : null
        if (!item) return []
        const tierId = wholeNumber(item.tier_id)
        const required = wholeNumber(item.referrals_required)
        const value = wholeNumber(item.value)
        const kind = item.kind === 'percent' || item.kind === 'amount' ? item.kind : null
        const status = item.status === 'locked' || item.status === 'available' || item.status === 'used' ? item.status : null
        if (tierId === null || required === null || value === null || !kind || !status) return []
        const usedOn = text(item.used_on)
        return [{ tier_id: tierId, referrals_required: required, kind, value, status, used_on: /^\d{4}-\d{2}-\d{2}/.test(usedOn) ? usedOn.slice(0, 10) : null }]
      })
    : []

  const counted = wholeNumber(row.counted)

  return {
    referrer: referrerId !== null && referrerId >= 1 && referrerName ? { id: referrerId, name: referrerName } : null,
    referees,
    counted: counted !== null && counted >= 0 ? counted : referees.filter(referee => referee.visits_count > 0).length,
    rewards: rewards.sort((a, b) => a.referrals_required - b.referrals_required),
    // Si le serveur ne le dit pas, on ne bloque pas : c'est lui qui refusera (403) si besoin.
    can_change_referrer: row.can_change_referrer !== false
  }
}

/* ---------- Texte ---------- */

export function discountLabel(tier: Pick<AdminReferralTier, 'kind' | 'value'>): string {
  return tier.kind === 'percent' ? `${tier.value} %` : formatFcfa(tier.value)
}

export function referralsLabel(count: number): string {
  return count > 1 ? `${count} clients parrainés` : `${count} client parrainé`
}

/** « À partir de 3 clients parrainés » */
export function tierThreshold(tier: Pick<AdminReferralTier, 'referrals_required'>): string {
  return `À partir de ${referralsLabel(tier.referrals_required)}`
}

export function rewardStatusText(reward: ClientReward, counted: number): string {
  if (reward.status === 'available') return 'Disponible : à utiliser lors d’un prochain passage'
  if (reward.status === 'used') return reward.used_on ? `Déjà utilisée le ${formatDayMonth(reward.used_on)}` : 'Déjà utilisée'

  const missing = Math.max(1, reward.referrals_required - counted)
  return `Encore ${missing} client${missing > 1 ? 's' : ''} parrainé${missing > 1 ? 's' : ''} à faire venir`
}

function formatDayMonth(iso: string): string {
  const [year, month, day] = iso.split('-').map(Number)
  if (!year || !month || !day) return iso
  return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(year, month - 1, day)))
}

/* ---------- Calcul ---------- */

/**
 * La réduction en FCFA pour un prix donné : pourcentage arrondi à l'entier, ou somme fixe.
 * Jamais plus que le prix du soin, jamais négative. Le serveur refait ce calcul (c'est lui qui fait foi).
 */
export function computeDiscount(price: number, tier: Pick<AdminReferralTier, 'kind' | 'value'>): number {
  if (!Number.isFinite(price) || price <= 0) return 0
  const raw = tier.kind === 'percent' ? Math.round((price * tier.value) / 100) : tier.value
  return Math.max(0, Math.min(raw, Math.round(price)))
}

/**
 * Les réductions d'un client d'après les paliers, le nombre de clients parrainés qui comptent,
 * et les paliers déjà utilisés (identifiant du palier → jour d'utilisation).
 */
export function buildRewards(tiers: AdminReferralTier[], counted: number, usedOn: Record<number, string>): ClientReward[] {
  return sortTiers(tiers).map((tier) => {
    const used = usedOn[tier.id]
    return {
      tier_id: tier.id,
      referrals_required: tier.referrals_required,
      kind: tier.kind,
      value: tier.value,
      status: used ? 'used' : counted >= tier.referrals_required ? 'available' : 'locked',
      used_on: used ?? null
    }
  })
}

/* ---------- Formulaire d'un palier ---------- */

export type TierFormValues = { referrals_required: string; kind: ReferralDiscountKind; value: string }

export function validateTierForm(values: TierFormValues, tiers: AdminReferralTier[], ignoreId = 0): ReferralTierErrors {
  const errors: ReferralTierErrors = {}

  const required = wholeNumber(values.referrals_required)
  if (required === null || required < 1 || required > TIER_LIMITS.referrals_max) {
    errors.referrals_required = `Indiquez un nombre entier de clients (de 1 à ${TIER_LIMITS.referrals_max}).`
  } else if (tiers.some(tier => tier.id !== ignoreId && tier.referrals_required === required)) {
    errors.referrals_required = `Un palier existe déjà pour ${referralsLabel(required)}. Modifiez-le plutôt.`
  }

  if (values.kind !== 'percent' && values.kind !== 'amount') {
    errors.kind = 'Choisissez un pourcentage ou un montant fixe.'
  }

  const value = wholeNumber(values.value)
  if (values.kind === 'percent') {
    if (value === null || value < 1 || value > TIER_LIMITS.percent_max) errors.value = `Indiquez un pourcentage entier (de 1 à ${TIER_LIMITS.percent_max}).`
  } else if (value === null || value < 1 || value > MAX_AMOUNT) {
    errors.value = 'Indiquez un montant en F CFA (nombre entier, plus grand que 0).'
  }

  return errors
}

export function mapTierApiErrors(fieldErrors: Record<string, string[]>): ReferralTierErrors {
  const errors: ReferralTierErrors = {}

  for (const [rawKey, messages] of Object.entries(fieldErrors)) {
    const message = Array.isArray(messages) ? messages[0] : undefined
    const key = rawKey.split('.')[0] ?? rawKey
    if (message && (key === 'referrals_required' || key === 'kind' || key === 'value')) errors[key] ??= message
  }

  return errors
}

import type { ClientBadgeSettings, ReferralDiscountKind } from '~/types/admin'
import { normalizeBadgeSettings } from '~/utils/clients'

/**
 * Le Club : ce que le site public dit du programme de fidélité, d'après les réglages du gérant.
 * Aucun chiffre n'est inventé : tant que les seuils des badges et les paliers de parrainage ne sont pas connus, la page décrit le principe sans nombre.
 */

/** Un palier de parrainage tel que le site public l'affiche. */
export type ClubTier = { referrals_required: number; kind: ReferralDiscountKind; value: number }

export type ClubProgram = {
  /** Seuils des badges Fidèle et VIP, ou null tant qu'ils ne sont pas connus. */
  badges: ClientBadgeSettings | null
  /** Paliers de parrainage, du plus bas au plus haut (liste vide = aucun palier réglé). */
  tiers: ClubTier[]
}

export const EMPTY_CLUB_PROGRAM: ClubProgram = { badges: null, tiers: [] }

function wholeNumber(value: unknown): number | null {
  const number = typeof value === 'string' && value.trim() !== '' ? Number(value) : value
  return typeof number === 'number' && Number.isInteger(number) ? number : null
}

export function normalizeClubTiers(payload: unknown): ClubTier[] {
  if (!Array.isArray(payload)) return []

  const tiers: ClubTier[] = []
  for (const entry of payload) {
    if (!entry || typeof entry !== 'object') continue
    const row = entry as Record<string, unknown>
    const required = wholeNumber(row.referrals_required)
    const value = wholeNumber(row.value)
    const kind = row.kind === 'percent' || row.kind === 'amount' ? row.kind : null
    if (required === null || required < 1 || value === null || value < 1 || !kind) continue
    tiers.push({ referrals_required: required, kind, value })
  }

  return tiers.sort((a, b) => a.referrals_required - b.referrals_required)
}

/**
 * Lecture tolérante de GET /public/club (route proposée) : `{ badges: { loyal_min_visits, vip_min_visits }, referral_tiers: [{ referrals_required, kind, value }] }`,
 * directe ou dans `{ data }`. Null = réponse illisible. Un morceau illisible est simplement absent : il ne vide pas le reste.
 */
export function normalizeClubProgram(payload: unknown): ClubProgram | null {
  const root = payload && typeof payload === 'object' && !Array.isArray(payload) && 'data' in payload ? (payload as { data: unknown }).data : payload
  if (!root || typeof root !== 'object' || Array.isArray(root)) return null

  const record = root as Record<string, unknown>
  return {
    badges: normalizeBadgeSettings(record.badges),
    tiers: normalizeClubTiers(record.referral_tiers ?? record.tiers)
  }
}

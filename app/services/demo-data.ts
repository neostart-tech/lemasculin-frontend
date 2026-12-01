import type { AdminClient, AdminSubscription, AdminVisit, ClientReferee } from '~/types/admin'

/**
 * Données du mode démonstration (NUXT_PUBLIC_ADMIN_MOCK=true), gardées dans le navigateur.
 * Partagées entre l'admin et « Mon espace » : clés, formes de stockage et petits calculs communs.
 */

export const MOCK_CLIENTS_KEY = 'masc-admin-mock-clients'
export const MOCK_VISITS_KEY = 'masc-admin-mock-visits'
export const MOCK_SUBSCRIPTIONS_KEY = 'masc-admin-mock-subscriptions'
export const MOCK_INVOICES_KEY = 'masc-admin-mock-invoices'
export const MOCK_REFERRAL_KEY = 'masc-admin-mock-referral-tiers'
export const MOCK_BADGES_KEY = 'masc-admin-mock-client-badges'
/** Produits de la boutique en démonstration : ceux que le gérant ajoute dans l'admin (page Produits). */
export const MOCK_PRODUCTS_KEY = 'masc-admin-mock-products'
/** Commandes de la boutique en démonstration (rangées par compte). */
export const DEMO_ORDERS_KEY = 'masc-demo-orders'

/** Un abonnement tel qu'il est gardé : les séances utilisées se calculent d'après les passages. */
export type StoredSubscription = Omit<AdminSubscription, 'sessions_used' | 'used_on' | 'amount'> & { amount: string }

export type MockClient = Pick<AdminClient, 'id' | 'name' | 'phone' | 'note' | 'created_at'> & {
  /** Le client qui l'a parrainé (parrainage). */
  referrer_id?: number | null
  /** Le coiffeur référent. */
  staff_id?: number | null
}

/** Lecture seule d'une liste gardée dans le navigateur (jamais d'exemple ajouté). */
export function readStored<T>(key: string): T[] {
  if (!import.meta.client) return []
  try {
    const parsed = JSON.parse(localStorage.getItem(key) ?? '[]') as unknown
    return Array.isArray(parsed) ? (parsed as T[]) : []
  } catch {
    return []
  }
}

/** Jours où une séance a été utilisée : une venue = une séance, même avec plusieurs soins le même jour. */
export function subscriptionUsage(subscriptionId: number, visits: AdminVisit[]): string[] {
  return [...new Set(visits.filter(visit => visit.subscription_id === subscriptionId).map(visit => visit.visited_on))].sort()
}

/** Les clients parrainés par ce client, avec leur nombre de passages. */
export function mockReferees(clientId: number, clients: MockClient[], visits: AdminVisit[]): ClientReferee[] {
  return clients
    .filter(client => client.referrer_id === clientId)
    .map(client => ({ id: client.id, name: client.name, visits_count: visits.filter(visit => visit.client_id === client.id).length }))
    .sort((a, b) => a.name.localeCompare(b.name, 'fr'))
}

/** Les paliers déjà utilisés par ce client : identifiant du palier → jour d'utilisation. */
export function mockUsedTiers(clientId: number, visits: AdminVisit[]): Record<number, string> {
  const used: Record<number, string> = {}
  for (const visit of visits) {
    if (visit.client_id === clientId && visit.referral_tier_id) used[visit.referral_tier_id] = visit.visited_on
  }
  return used
}

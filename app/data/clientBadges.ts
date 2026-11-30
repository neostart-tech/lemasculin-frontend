/**
 * Badges des clients : un titre affiché à côté du nom, d'après le nombre de passages.
 * Les seuils ci-dessous sont des EXEMPLES : c'est le salon qui fixera les vrais (à confirmer avec le client).
 * Du plus haut au plus bas : la première ligne dont le seuil est atteint gagne.
 */
export type ClientBadgeId = 'vip' | 'loyal'

export type ClientBadge = {
  id: ClientBadgeId
  label: string
  /** Libellé du filtre de la liste (« Fidèles »). */
  plural: string
  /** Nombre de passages à partir duquel le client a ce badge. */
  minVisits: number
}

export const CLIENT_BADGES: ClientBadge[] = [
  { id: 'vip', label: 'VIP', plural: 'VIP', minVisits: 12 },
  { id: 'loyal', label: 'Fidèle', plural: 'Fidèles', minVisits: 5 }
]

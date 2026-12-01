/**
 * Commandes de la boutique, paiement en ligne et zones de livraison.
 * Tous les contrats ci-dessous sont des PROPOSITIONS à valider avec l'API : le serveur reste maître
 * des prix, des frais, du stock et de l'état du paiement (le navigateur ne décide jamais qu'une commande est payée).
 */

import type { PaymentMethodId } from '~/types/admin'

/** Une zone où le salon livre. Le gérant les règle dans « Infos du site » ; aucune n'est écrite dans le code. */
export type DeliveryZone = {
  id: number
  /** Nom de la zone : un quartier, un secteur (ex. « Centre-ville »). */
  name: string
  /** Frais de livraison en FCFA (0 = livraison offerte). */
  fee: number
  /** Délai annoncé, en texte libre (ex. « Dans la journée », « 24 à 48 h »). */
  delay: string
}

export type DeliveryZoneInput = { id: number | null; name: string; fee: string; delay: string }
export type DeliveryZoneErrors = Record<number, Partial<Record<'name' | 'fee' | 'delay', string>>>

export type OrderStatus = 'pending_payment' | 'payment_failed' | 'paid' | 'ready' | 'completed' | 'cancelled'

export type OrderReception = 'pickup' | 'delivery'

/** Moyens de paiement en ligne (« Espèces » n'en fait pas partie). */
export type OnlinePaymentMethod = Extract<PaymentMethodId, 'mixx' | 'moov' | 'xpress' | 'card'>

export type OrderLine = {
  product_id: number | null
  name: string
  quantity: number
  /** FCFA. */
  unit_price: number
}

export type OrderDelivery = {
  address: string
  recipient: string
  phone: string
  /** Jour de livraison souhaité (AAAA-MM-JJ), choisi par le client. Un souhait : l'équipe le confirme. */
  date: string | null
  /** Heure de livraison souhaitée (HH:MM). */
  time: string | null
}

export type Order = {
  id: number
  /** Attribué par le serveur (ex. CO-2026-0001). */
  number: string
  status: OrderStatus
  reception: OrderReception
  lines: OrderLine[]
  subtotal: number
  delivery_fee: number
  total: number
  zone_name: string | null
  delivery_delay: string | null
  delivery: OrderDelivery | null
  payment_method: PaymentMethodId | null
  /**
   * Adresse de la page de paiement de l'agrégateur, donnée par le serveur à la création (ou à « Payer à nouveau »).
   * Le front y redirige le client ; il ne la garde pas.
   */
  payment_url: string | null
  client_id: number | null
  client_name: string
  client_phone: string
  /** Facture faite à partir de cette commande, s'il y en a une. */
  invoice_id: number | null
  /** Membre de l'équipe qui prépare la commande (choisi par le gérant), ou null tant qu'elle n'est attribuée à personne. Jamais montré au client. */
  staff_id: number | null
  staff_name: string | null
  paid_on: string | null
  created_at: string | null
}

/** Ce que le panier envoie. `name` et `unit_price` ne servent qu'à l'affichage : le serveur les recalcule d'après le stock. */
export type CreateOrderInput = {
  lines: { product_id: number; quantity: number; name: string; unit_price: number }[]
  reception: OrderReception
  zone_id: number | null
  address_id: number | null
  /** Livraison : jour (AAAA-MM-JJ) et heure (HH:MM) souhaités. Null au retrait. */
  delivery_date: string | null
  delivery_time: string | null
  payment_method: OnlinePaymentMethod
  /**
   * Un code unique par tentative de commande : si le client clique deux fois ou si la réponse se perd, le serveur doit renvoyer
   * la même commande au lieu d'en créer une seconde.
   */
  idempotency_key: string
}

/** `assignment: 'unassigned'` = les commandes que le gérant n'a encore attribuées à personne. */
export type OrderListQuery = { status?: OrderStatus; search?: string; assignment?: 'unassigned'; page?: number; per_page?: number }

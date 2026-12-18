import type { LocationQuery, LocationQueryRaw } from 'vue-router'

/**
 * Jeton de paiement ajouté par l'agrégateur à l'adresse de retour (…?token=…).
 * Règles : on le lit dans l'adresse, on le retire tout de suite de l'adresse (il ne reste ni dans l'historique, ni dans un lien copié),
 * et on le donne au SERVEUR, qui le vérifie auprès de l'agrégateur et compare le montant. Le navigateur ne décide jamais qu'un paiement est réussi,
 * et le jeton n'est ni affiché, ni gardé.
 */
export const PAYMENT_TOKEN_PARAM = 'token'

// Forme prudente : lettres, chiffres et . _ - : seulement, 8 à 128 caractères. Tout le reste est ignoré (jamais envoyé au serveur).
const PAYMENT_TOKEN = /^[A-Za-z0-9_.:-]{8,128}$/

export function isPaymentToken(value: unknown): value is string {
  return typeof value === 'string' && PAYMENT_TOKEN.test(value)
}

export type TakenPaymentToken = {
  /** Le jeton, s'il a une forme valable ; sinon null. */
  token: string | null
  /** Vrai si l'adresse portait un paramètre « token » (valable ou non) : il est à retirer de l'adresse. */
  present: boolean
  /** Les autres paramètres de l'adresse, sans le jeton. */
  rest: LocationQueryRaw
}

/** Sépare le jeton du reste des paramètres. Un paramètre répété (« token=a&token=b ») est refusé : on n'en choisit pas un au hasard. */
export function takePaymentToken(query: LocationQuery): TakenPaymentToken {
  const { [PAYMENT_TOKEN_PARAM]: raw, ...rest } = query
  const present = PAYMENT_TOKEN_PARAM in query

  return {
    token: !Array.isArray(raw) && isPaymentToken(raw) ? raw : null,
    present,
    rest
  }
}

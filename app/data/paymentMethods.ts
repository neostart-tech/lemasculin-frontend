import type { PaymentMethodId } from '~/types/admin'

export type PaymentMethod = {
  id: PaymentMethodId
  /** Nom affiché partout. */
  label: string
  /** Aide courte sous le champ « Référence ». Vide = pas de référence à noter. */
  referenceHint: string
  /** Vrai = on peut noter une référence de transaction. */
  hasReference: boolean
}

/**
 * Moyens de paiement du salon. Mixx by Yas, Moov Money, X-Press et la carte viennent de la demande du gérant ;
 * « Espèces » est ajouté car c'est le paiement le plus courant au salon (à confirmer avec le gérant).
 * Aucun logo ni lien de paiement : l'admin note seulement comment le client a payé.
 */
export const PAYMENT_METHODS: PaymentMethod[] = [
  { id: 'mixx', label: 'Mixx by Yas (T-Money)', hasReference: true, referenceHint: 'Numéro de la transaction reçu par SMS.' },
  { id: 'moov', label: 'Moov Money (Flooz)', hasReference: true, referenceHint: 'Numéro de la transaction reçu par SMS.' },
  { id: 'xpress', label: 'X-Press', hasReference: true, referenceHint: 'Numéro de la transaction reçu par SMS.' },
  { id: 'card', label: 'Carte bancaire ou prépayée', hasReference: true, referenceHint: 'Numéro d’autorisation du terminal. Ne notez jamais le numéro de la carte.' },
  { id: 'cash', label: 'Espèces', hasReference: false, referenceHint: '' }
]

export function paymentMethod(id: string | null | undefined): PaymentMethod | null {
  return PAYMENT_METHODS.find(method => method.id === id) ?? null
}

export function paymentLabel(id: string | null | undefined): string {
  return paymentMethod(id)?.label ?? 'Non précisé'
}

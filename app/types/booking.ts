export type BookingSlot = { time: string; unavailable: boolean }

export type BookingPayload = {
  /** Premier soin choisi (toujours envoyé : le contrat à un seul soin reste valable). */
  service_id: number
  /** Proposition à valider avec l'API : tous les soins choisis, envoyé seulement quand il y en a plusieurs. */
  service_ids?: number[]
  date: string
  time: string
  nom: string
  tel: string
  expert?: string
  /** Code promo ou de parrainage saisi par le client (champ déjà prévu dans le contrat des rendez-vous). */
  promo_code?: string
}

/**
 * État du SMS de confirmation, tel que le serveur le donne (proposition à valider avec le back) :
 * queued = en file d'envoi, sent = remis au fournisseur, failed = échec, skipped = pas envoyé (numéro non mobile, SMS coupé…).
 */
export type SmsStatus = 'queued' | 'sent' | 'failed' | 'skipped'

export type BookingResponse = {
  message: string
  /** Proposition à valider avec le back : le SMS « votre demande est enregistrée » part au moment de la réservation. */
  sms_status?: SmsStatus | null
  reservation: {
    id: number
    service_id: number
    scheduled_at: string
    total_price: string
    status: string
  }
}

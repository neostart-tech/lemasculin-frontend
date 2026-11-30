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

export type BookingResponse = {
  message: string
  reservation: {
    id: number
    service_id: number
    scheduled_at: string
    total_price: string
    status: string
  }
}

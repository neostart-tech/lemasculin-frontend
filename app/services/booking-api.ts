import type { BookingPayload, BookingResponse, BookingSlot } from '~/types/booking'

export function useBookingApi() {
  const { request } = useApi()
  const { token, isClient } = useAuth()

  /**
   * Créneaux libres d'un jour. Un seul soin : `service_id` comme avant.
   * Plusieurs soins (proposition à valider avec l'API) : `service_ids=1,2,3`, l'API additionne les durées.
   */
  const getSlots = (date: string, serviceIds: number[]) =>
    request<BookingSlot[]>('/public/slots', {
      method: 'GET',
      query: serviceIds.length > 1
        ? { date, service_id: serviceIds[0], service_ids: serviceIds.join(',') }
        : { date, service_id: serviceIds[0] }
    })

  const createReservation = (payload: BookingPayload) =>
    request<BookingResponse>('/public/reservations', {
      method: 'POST',
      body: payload,
      // Proposition à valider avec l'API : un client connecté envoie son jeton, le rendez-vous est alors relié à son compte.
      // On n'envoie jamais le jeton de l'équipe sur cette route publique.
      ...(isClient.value && token.value ? { headers: { Authorization: `Bearer ${token.value}` } } : {})
    })

  return { getSlots, createReservation }
}

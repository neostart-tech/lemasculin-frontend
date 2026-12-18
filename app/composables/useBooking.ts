import { useBookingApi } from '~/services/booking-api'
import type { BookingPayload, BookingSlot, SmsStatus } from '~/types/booking'
import type { Service } from '~/types/service'

/**
 * Message à montrer au visiteur : celui de l'API s'il en renvoie un, sinon un texte clair.
 * On n'affiche jamais le message technique d'une requête qui échoue (« [GET] "http://…": fetch failed ») :
 * il est illisible pour un client et il diffère entre serveur et navigateur (erreur d'hydratation).
 */
function visitorMessage(error: unknown, fallback: string): string {
  const message = (error as { data?: { message?: unknown } } | null)?.data?.message
  return typeof message === 'string' && message.trim() ? message : fallback
}

export function useBooking() {
  const api = useBookingApi()
  const config = useRuntimeConfig()
  const { user, isClient } = useAuth()
  const { rangesOn } = useOpeningHours()
  const apiSlots = ref<Record<string, BookingSlot[]>>({})

  // Mode démonstration (admin simulé, aucune API) : les créneaux sont calculés ici d'après les horaires réglés dans l'admin,
  // pour voir l'effet sur le calendrier. Avec la vraie API, ce sont toujours les créneaux de GET /public/slots.
  const demoQuery = ref<{ duration: number; dates: string[] } | null>(null)
  // Rendez-vous déjà enregistrés en démonstration (admin simulé) : les créneaux qu'ils occupent ne sont plus proposés.
  const demoTaken = ref<{ date: string; time: string; duration: number }[]>([])

  function isTakenInDemo(date: string, time: string, duration: number): boolean {
    const start = timeToMinutes(time)
    const end = start + Math.max(5, duration)
    return demoTaken.value.some((item) => {
      if (item.date !== date) return false
      const otherStart = timeToMinutes(item.time)
      return start < otherStart + Math.max(5, item.duration) && otherStart < end
    })
  }

  async function refreshDemoTaken() {
    const { readDemoReservations } = await import('~/services/demo-reservations')
    demoTaken.value = readDemoReservations()
      .filter(item => item.status === 'pending' || item.status === 'confirmed')
      .map(item => ({ date: item.scheduled_at.slice(0, 10), time: item.scheduled_at.slice(11, 16), duration: item.duration_minutes || 60 }))
  }

  const slotsByDate = computed<Record<string, BookingSlot[]>>(() => {
    const query = demoQuery.value
    if (!query) return apiSlots.value

    const now = new Date()
    const today = dateToIso(now)
    const nowMinutes = now.getHours() * 60 + now.getMinutes()

    return Object.fromEntries(query.dates.map(date => [
      date,
      generateSlots(rangesOn(date), query.duration).map(time => ({
        time,
        unavailable: date < today
          || (date === today && timeToMinutes(time) <= nowMinutes)
          || isTakenInDemo(date, time, query.duration)
      }))
    ]))
  })
  const loadingSlots = ref(false)
  const submitting = ref(false)
  const errorMessage = ref<string | null>(null)
  const successMessage = ref<string | null>(null)
  /**
   * Ce que le serveur dit du SMS de confirmation : `null` = il n'en dit rien (on ne prétend jamais qu'il est parti).
   * En démonstration, aucun SMS n'est envoyé : la page l'indique.
   */
  const smsStatus = ref<SmsStatus | null>(null)

  /** Identifiants des soins choisis ; vide si l'un d'eux n'en a pas (soins du code, avant le branchement à l'API). */
  function idsOf(services: Service[]): number[] {
    const ids = services.map(service => service.id).filter((id): id is number => typeof id === 'number')
    return ids.length === services.length ? ids : []
  }

  /** Les durées s'additionnent : plusieurs soins = un seul rendez-vous, un seul créneau assez long. */
  function totalDuration(services: Service[]): number {
    return services.reduce((sum, service) => sum + service.durationMinutes, 0)
  }

  /** Total en F CFA, ou null si l'un des soins n'a pas de tarif affiché (on n'invente aucun prix). */
  function totalPrice(services: Service[]): number | null {
    if (!services.length || services.some(service => !(service.price > 0))) return null
    return services.reduce((sum, service) => sum + service.price, 0)
  }

  async function loadWeek(services: Service[], dates: string[]) {
    apiSlots.value = {}
    demoQuery.value = null
    errorMessage.value = null
    const ids = idsOf(services)
    if (!services.length || !ids.length) return

    if (config.public.adminMock) {
      demoQuery.value = { duration: totalDuration(services), dates }
      if (import.meta.client) await refreshDemoTaken()
      return
    }

    loadingSlots.value = true

    // Les créneaux changent à chaque instant : on ne les charge que dans le navigateur. Le serveur affiche « Chargement… »,
    // exactement comme le premier rendu du navigateur (sinon le rendu serveur dépend de la vitesse de l'API → erreur d'hydratation).
    if (import.meta.server) return

    try {
      const responses = await Promise.all(dates.map(async date => [date, await api.getSlots(date, ids)] as const))
      apiSlots.value = Object.fromEntries(responses)
    } catch (error) {
      errorMessage.value = visitorMessage(error, 'Impossible de charger les disponibilités pour le moment. Réessayez dans un instant ou contactez directement le salon.')
    } finally { loadingSlots.value = false }
  }

  async function submit(services: Service[], payload: Omit<BookingPayload, 'service_id' | 'service_ids'>) {
    errorMessage.value = null; successMessage.value = null; smsStatus.value = null
    const ids = idsOf(services)
    if (!services.length || !ids.length) { errorMessage.value = 'La réservation en ligne est momentanément indisponible. Contactez directement le salon pour choisir votre rendez-vous.'; return false }
    submitting.value = true

    // Démonstration : pas d'API, la demande est enregistrée dans le navigateur et apparaît « En attente » dans l'admin.
    if (config.public.adminMock) {
      try {
        const { addDemoReservation } = await import('~/services/demo-reservations')
        const price = totalPrice(services)
        addDemoReservation({
          service_id: ids[0]!,
          service_name: services.map(service => service.name).join(' + '),
          duration_minutes: totalDuration(services),
          total_price: price ? String(price) : null,
          date: payload.date,
          time: payload.time,
          nom: payload.nom,
          tel: payload.tel,
          promo_code: payload.promo_code?.trim() || null,
          status: 'pending',
          // Client connecté : la demande est reliée à son compte (il la retrouve dans « Mon espace »).
          account_id: isClient.value ? user.value?.id ?? null : null
        })
        await refreshDemoTaken()
        successMessage.value = 'Votre demande de rendez-vous est bien enregistrée. Le salon vous confirmera le créneau très bientôt.'
        return true
      } catch {
        errorMessage.value = 'La réservation n’a pas pu être enregistrée. Réessayez dans un instant ou contactez directement le salon.'
        return false
      } finally { submitting.value = false }
    }

    try {
      const response = await api.createReservation({ ...payload, service_id: ids[0]!, ...(ids.length > 1 ? { service_ids: ids } : {}) })
      successMessage.value = response.message
      smsStatus.value = response.sms_status ?? null
      return true
    } catch (error) { errorMessage.value = visitorMessage(error, 'La réservation n’a pas pu être enregistrée. Réessayez dans un instant ou contactez directement le salon.'); return false }
    finally { submitting.value = false }
  }

  function reset() { successMessage.value = null; errorMessage.value = null; smsStatus.value = null }
  return { slotsByDate, loadingSlots, submitting, errorMessage, successMessage, smsStatus, loadWeek, submit, reset, totalDuration, totalPrice }
}

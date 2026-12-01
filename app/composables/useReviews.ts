import type { PublicReview, ReviewFormErrors, ReviewInput } from '~/types/admin'
import { addDemoReview, readDemoReviews } from '~/services/demo-reviews'
import { normalizePublicReviews, validateReviewForm } from '~/utils/reviews'

export type ReviewSubmitResult = {
  ok: boolean
  message: string
  errors?: ReviewFormErrors
}

/**
 * Avis de clients sur l'accueil : lecture et envoi. Les avis sont écrits par les visiteuses et s'affichent aussitôt ;
 * le gérant les relit (et les supprime) dans l'admin. Trois situations :
 *  1. mode démonstration (NUXT_PUBLIC_ADMIN_MOCK=true) : avis gardés dans ce navigateur, partagés avec l'admin de démonstration ;
 *  2. NUXT_PUBLIC_REVIEWS_FROM_API=true : GET /public/reviews (lecture) et POST /public/reviews (envoi) ;
 *  3. sinon, la fonction est coupée : `enabled` est faux et la section n'apparaît pas sur l'accueil.
 * Un avis n'est jamais inventé : sans avis, la section montre une invitation à écrire le premier.
 */
export function useReviews() {
  const config = useRuntimeConfig()
  const { request } = useApi()

  const enabled = Boolean(config.public.adminMock || config.public.reviewsFromApi)
  const remote = useState<PublicReview[]>('reviews-remote', () => [])
  // 'ok' une fois la liste lue ; 'failed' si l'API ne répond pas (on n'affiche alors pas « aucun avis », ce serait faux).
  const status = useState<'idle' | 'ok' | 'failed'>('reviews-status', () => 'idle')

  function readDemo() {
    remote.value = normalizePublicReviews(readDemoReviews()) ?? []
    status.value = 'ok'
  }

  async function readApi() {
    try {
      const list = normalizePublicReviews(await request<unknown>('/public/reviews', { method: 'GET' }))
      if (list) {
        remote.value = list
        status.value = 'ok'
      } else {
        status.value = 'failed'
      }
    } catch {
      // API injoignable : on garde ce qu'on avait, sans message pour la visiteuse.
      status.value = 'failed'
    }
  }

  if (config.public.adminMock) {
    onMounted(readDemo)
  } else if (config.public.reviewsFromApi) {
    useAsyncData('reviews', async () => {
      await readApi()
      return true
    })
  }

  async function submit(input: ReviewInput): Promise<ReviewSubmitResult> {
    const errors = validateReviewForm(input)
    if (Object.values(errors).some(Boolean)) return { ok: false, message: 'Vérifiez les champs signalés.', errors }

    const thanks = 'Merci pour votre avis !'

    if (config.public.adminMock) {
      try {
        addDemoReview(input)
        readDemo()
        return { ok: true, message: thanks }
      } catch {
        return { ok: false, message: 'Votre avis n’a pas pu être envoyé. Réessayez dans un instant.' }
      }
    }

    try {
      await request<unknown>('/public/reviews', {
        method: 'POST',
        body: { author: input.author.trim(), quote: input.quote.trim(), service: input.service.trim() || null }
      })
      await readApi()
      return { ok: true, message: thanks }
    } catch (error) {
      const failure = error as { statusCode?: number; status?: number; data?: { errors?: Record<string, string[]> } } | null
      const status = failure?.statusCode ?? failure?.status

      if (status === 422 && failure?.data?.errors) {
        const fieldErrors = mapReviewApiErrors(failure.data.errors)
        if (Object.keys(fieldErrors).length > 0) return { ok: false, message: 'Vérifiez les champs signalés.', errors: fieldErrors }
      }
      if (status === 429) return { ok: false, message: 'Vous avez envoyé trop d’avis. Réessayez un peu plus tard.' }

      return { ok: false, message: 'Votre avis n’a pas pu être envoyé. Réessayez dans un instant.' }
    }
  }

  const reviews = computed<PublicReview[]>(() => remote.value)

  return { enabled, reviews, status, submit }
}

import type {
  AdminReview,
  PublicReview,
  ReviewFormErrors,
  ReviewInput,
  ReviewStatus
} from '~/types/admin'

export const REVIEW_LIMITS = { author: 60, quote: 400, service: 60 } as const

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function unwrap(payload: unknown): unknown {
  if (isRecord(payload)) {
    for (const key of ['data', 'review']) {
      if (key in payload) return payload[key]
    }
  }
  return payload
}

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

function readDay(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const day = value.trim().slice(0, 10)
  return /^\d{4}-\d{2}-\d{2}$/.test(day) ? day : null
}

/** « 2026-11-13 » devient « 13 novembre 2026 ». Vide si la date est inconnue. */
export function formatReviewDate(value: string | null | undefined): string {
  const day = readDay(value)
  if (!day) return ''

  const [year, month, date] = day.split('-').map(Number) as [number, number, number]
  return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(year, month - 1, date))
}

/**
 * Lit un avis reçu du serveur. Null s'il est inutilisable (pas d'identifiant, pas d'auteur ou pas de texte).
 * `missingStatus` : état supposé quand le serveur n'en donne pas. Les avis arrivent publiés : « publié » par défaut.
 */
export function normalizeReview(payload: unknown, missingStatus: ReviewStatus = 'published'): AdminReview | null {
  const record = unwrap(payload)
  if (!isRecord(record)) return null

  const id = Number(record.id)
  const author = text(record.author)
  const quote = text(record.quote)
  if (!Number.isInteger(id) || id <= 0 || !author || !quote) return null

  return {
    id,
    author,
    quote,
    service: text(record.service),
    status: record.status === 'draft' ? 'draft' : record.status === 'published' ? 'published' : missingStatus,
    created_at: readDay(record.created_at)
  }
}

/** Liste d'avis (admin), dans l'ordre du serveur. Null si ce n'est pas une liste ou si aucun avis n'est lisible. */
export function normalizeReviewList(payload: unknown): AdminReview[] | null {
  const list = unwrap(payload)
  if (!Array.isArray(list)) return null

  const reviews = list
    .map(entry => normalizeReview(entry))
    .filter((review): review is AdminReview => review !== null)

  if (list.length > 0 && reviews.length === 0) return null
  return reviews
}

/** Lecture pour le site public : seuls les avis publiés. Null = réponse illisible. */
export function normalizePublicReviews(payload: unknown): PublicReview[] | null {
  const reviews = normalizeReviewList(payload)
  if (!reviews) return null

  return reviews
    .filter(review => review.status === 'published')
    .map(({ id, author, quote, service }) => ({ id, author, quote, service }))
}

export function validateReviewForm(values: ReviewInput): ReviewFormErrors {
  const errors: ReviewFormErrors = {}

  const author = values.author.trim()
  if (!author) errors.author = 'Indiquez votre prénom.'
  else if (author.length < 2) errors.author = 'Ce prénom est trop court.'
  else if (author.length > REVIEW_LIMITS.author) errors.author = `Ce prénom est trop long (${REVIEW_LIMITS.author} caractères au maximum).`

  const quote = values.quote.trim()
  if (!quote) errors.quote = 'Écrivez votre avis.'
  else if (quote.length < 10) errors.quote = 'Votre avis est trop court.'
  else if (quote.length > REVIEW_LIMITS.quote) errors.quote = `Votre avis est trop long (${REVIEW_LIMITS.quote} caractères au maximum).`

  if (values.service.trim().length > REVIEW_LIMITS.service) errors.service = `Ce nom est trop long (${REVIEW_LIMITS.service} caractères au maximum).`

  return errors
}

export function mapReviewApiErrors(fieldErrors: Record<string, string[]>): ReviewFormErrors {
  const errors: ReviewFormErrors = {}

  for (const [rawKey, messages] of Object.entries(fieldErrors)) {
    const message = Array.isArray(messages) ? messages[0] : undefined
    if (!message) continue

    const key = rawKey.split('.')[0] ?? rawKey
    if (key === 'author' || key === 'quote' || key === 'service') errors[key] ??= message
  }

  return errors
}

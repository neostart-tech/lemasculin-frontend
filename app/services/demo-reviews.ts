import type { AdminReview, ReviewInput } from '~/types/admin'

/**
 * Avis du mode démonstration (NUXT_PUBLIC_ADMIN_MOCK=true), gardés dans le navigateur.
 * Partagé entre le formulaire du site et la page Avis de l'admin : un avis écrit sur le site apparaît dans l'admin.
 * Départ vide : on n'invente aucun avis.
 */
export const MOCK_REVIEWS_KEY = 'masc-admin-mock-reviews'

function today(): string {
  const now = new Date()
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

export function readDemoReviews(): AdminReview[] {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(MOCK_REVIEWS_KEY) || '[]') as unknown
    return Array.isArray(parsed) ? (parsed as AdminReview[]) : []
  } catch {
    return []
  }
}

export function addDemoReview(input: ReviewInput): AdminReview {
  const items = readDemoReviews()
  const created: AdminReview = {
    id: items.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0) + 1,
    author: input.author.trim(),
    quote: input.quote.trim(),
    service: input.service.trim(),
    status: 'published',
    created_at: today()
  }

  window.localStorage.setItem(MOCK_REVIEWS_KEY, JSON.stringify([created, ...items]))
  return created
}

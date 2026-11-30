import { useAdminApi } from '~/services/admin-api'
import { readSeenReviewId } from '~/composables/useReviewsSeen'
import { daysUntil, EXPIRES_SOON_DAYS, subscriptionState } from '~/utils/subscriptions'

/**
 * Les alertes de la cloche : ce qui attend le gérant ou l'équipe.
 * Rien n'est inventé : chaque ligne vient d'un compte réel (demandes, abonnements, avis, stock).
 * L'équipe ne voit que ce qu'elle a le droit de voir (les demandes du jour, le stock).
 */
export type AdminAlert = {
  id: 'pending' | 'subscriptions' | 'reviews' | 'stock'
  count: number
  label: string
  to: string
  /** « urgent » = quelqu'un attend une réponse. */
  tone: 'urgent' | 'info'
}

const REFRESH_EVERY_MS = 60_000
const MIN_GAP_MS = 5_000

let timer: ReturnType<typeof setInterval> | undefined
let watchers = 0

function plural(count: number, one: string, many: string): string {
  return count > 1 ? many : one
}

export function useAdminAlerts() {
  const alerts = useState<AdminAlert[]>('ad-alerts', () => [])
  const checkedAt = useState<number>('ad-alerts-at', () => 0)
  const loading = useState<boolean>('ad-alerts-loading', () => false)
  const failed = useState<boolean>('ad-alerts-failed', () => false)
  const total = computed(() => alerts.value.reduce((sum, alert) => sum + alert.count, 0))

  async function refresh(force = false): Promise<void> {
    if (!import.meta.client || loading.value) return
    if (!force && Date.now() - checkedAt.value < MIN_GAP_MS) return

    const { user } = useAuth()
    const { products, reservations, reviews, subscriptions } = useAdminApi()
    const isAdmin = user.value?.role === 'admin'
    const today = todayIso()

    loading.value = true
    try {
      const jobs: Promise<AdminAlert | null>[] = [
        // Demandes de rendez-vous à confirmer (l'équipe : celles du jour seulement).
        reservations.list({ status: 'pending', per_page: 1, ...(isAdmin ? {} : { from: today, to: today }) }).then((page) => {
          const count = page.meta.total
          return count > 0
            ? { id: 'pending', count, tone: 'urgent', to: '/admin/rendez-vous?statut=pending&periode=all', label: `${plural(count, 'demande de rendez-vous', 'demandes de rendez-vous')} à confirmer${isAdmin ? '' : ' aujourd’hui'}` }
            : null
        }),
        // Produits affichés sur le site mais en rupture de stock.
        products.list({ per_page: 100 }).then((page) => {
          const count = page.data.filter(item => item.is_active && item.current_stock <= 0).length
          return count > 0
            ? { id: 'stock', count, tone: 'info', to: '/admin/produits?disponibilite=out', label: `${plural(count, 'produit', 'produits')} en rupture de stock` }
            : null
        })
      ]

      if (isAdmin) {
        // Abonnements en cours qui se terminent dans la semaine.
        jobs.push(subscriptions.list({ status: 'active', per_page: 100 }).then((page) => {
          const count = page.data.filter(item => subscriptionState(item, today) === 'active' && daysUntil(item.ends_on, today) <= EXPIRES_SOON_DAYS).length
          return count > 0
            ? { id: 'subscriptions', count, tone: 'info', to: '/admin/abonnements', label: `${plural(count, 'abonnement se termine', 'abonnements se terminent')} cette semaine` }
            : null
        }))

        // Avis que le gérant n'a pas encore vus.
        jobs.push(reviews.list().then((list) => {
          const seen = readSeenReviewId()
          const count = list.filter(review => review.id > seen).length
          return count > 0
            ? { id: 'reviews', count, tone: 'info', to: '/admin/avis', label: `${plural(count, 'nouvel avis', 'nouveaux avis')} à relire` }
            : null
        }))
      }

      const results = await Promise.allSettled(jobs)
      alerts.value = results.flatMap(result => (result.status === 'fulfilled' && result.value ? [result.value] : []))
      // Une source qui ne répond pas ne cache pas les autres : on le dit seulement.
      failed.value = results.some(result => result.status === 'rejected')
      checkedAt.value = Date.now()
    } finally {
      loading.value = false
    }
  }

  /** À appeler quand la cloche apparaît : une lecture tout de suite, puis une par minute. */
  function start() {
    if (!import.meta.client) return

    watchers += 1
    void refresh(true)
    if (!timer) {
      timer = setInterval(() => {
        if (document.visibilityState === 'visible') void refresh(true)
      }, REFRESH_EVERY_MS)
    }
  }

  function stop() {
    watchers = Math.max(0, watchers - 1)
    if (watchers === 0 && timer) {
      clearInterval(timer)
      timer = undefined
    }
  }

  return { alerts, total, checkedAt, loading, failed, refresh, start, stop }
}

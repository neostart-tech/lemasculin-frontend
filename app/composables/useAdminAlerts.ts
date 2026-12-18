import { useAdminApi } from '~/services/admin-api'
import { useAdminOrdersApi } from '~/services/order-api'
import { readSeenReviewId } from '~/composables/useReviewsSeen'
import { unreadMessageCount } from '~/utils/messages'
import { isOverdue, openTaskCount } from '~/utils/tasks'
import { daysUntil, EXPIRES_SOON_DAYS, subscriptionState } from '~/utils/subscriptions'

/**
 * Les alertes de la cloche : ce qui attend le gérant ou l'équipe.
 * Rien n'est inventé : chaque ligne vient d'un compte réel (demandes, abonnements, avis, messages, stock).
 * L'équipe ne voit que ce qu'elle a le droit de voir (les demandes du jour, ses commandes à préparer, le stock).
 * Chaque alerte demande la permission de sa partie (rôle) ; les tâches de la personne connectée sont toujours comptées.
 */
export type AdminAlert = {
  id: 'pending' | 'orders' | 'assign' | 'subscriptions' | 'reviews' | 'messages' | 'stock' | 'tasks'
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

    const { user, can, isSuspended, refreshAccess } = useAuth()
    const { products, reservations, reviews, messages, subscriptions, tasks } = useAdminApi()
    const { list: listOrders } = useAdminOrdersApi()

    loading.value = true
    try {
      // Un rôle a pu changer ou être désactivé depuis la dernière lecture : on relit les droits d'abord.
      await refreshAccess()
      if (isSuspended.value || !user.value) {
        alerts.value = []
        failed.value = false
        checkedAt.value = Date.now()
        return
      }

      const isAdmin = user.value.role === 'admin'
      const today = todayIso()

      const jobs: Promise<AdminAlert | null>[] = [
        // Tâches de la personne connectée, à faire ou en cours.
        tasks.list({ scope: 'mine' }).then((list) => {
          const count = openTaskCount(list)
          const late = list.filter(task => isOverdue(task, today)).length
          return count > 0
            ? { id: 'tasks', count, tone: late > 0 ? 'urgent' : 'info', to: adminPath('/taches'), label: `${plural(count, 'tâche à faire', 'tâches à faire')}${late > 0 ? ` dont ${late} en retard` : ''}` }
            : null
        })
      ]

      // Demandes de rendez-vous à confirmer (l'équipe : celles du jour seulement).
      if (can('appointments')) {
        jobs.push(reservations.list({ status: 'pending', per_page: 1, ...(isAdmin ? {} : { from: today, to: today }) }).then((page) => {
          const count = page.meta.total
          return count > 0
            ? { id: 'pending', count, tone: 'urgent', to: adminPath('/rendez-vous?statut=pending&periode=all'), label: `${plural(count, 'demande de rendez-vous', 'demandes de rendez-vous')} à confirmer${isAdmin ? '' : ' aujourd’hui'}` }
            : null
        }))
      }

      // Commandes payées par les clients, à préparer (l'employé : seulement celles qui lui sont attribuées, le serveur filtre).
      if (can('orders')) {
        jobs.push(listOrders({ status: 'paid', per_page: 1 }).then((page) => {
          const count = page.meta.total
          return count > 0
            ? { id: 'orders', count, tone: 'urgent', to: adminPath('/commandes?statut=paid'), label: `${plural(count, 'commande payée', 'commandes payées')} à préparer` }
            : null
        }))
      }

      // Produits affichés sur le site mais en rupture de stock.
      if (can('products')) {
        jobs.push(products.list({ per_page: 100 }).then((page) => {
          const count = page.data.filter(item => item.is_active && item.current_stock <= 0).length
          return count > 0
            ? { id: 'stock', count, tone: 'info', to: adminPath('/produits?disponibilite=out'), label: `${plural(count, 'produit', 'produits')} en rupture de stock` }
            : null
        }))
      }

      if (isAdmin) {
        // Commandes payées ou prêtes que personne n'a encore en charge : au gérant de les attribuer.
        if (can('orders')) {
          jobs.push(listOrders({ assignment: 'unassigned', per_page: 1 }).then((page) => {
            const count = page.meta.total
            return count > 0
              ? { id: 'assign', count, tone: 'urgent', to: adminPath('/commandes?attribution=a-attribuer'), label: `${plural(count, 'commande', 'commandes')} à attribuer à l’équipe` }
              : null
          }))
        }

        // Abonnements en cours qui se terminent dans la semaine.
        if (can('subscriptions')) {
          jobs.push(subscriptions.list({ status: 'active', per_page: 100 }).then((page) => {
            const count = page.data.filter(item => subscriptionState(item, today) === 'active' && daysUntil(item.ends_on, today) <= EXPIRES_SOON_DAYS).length
            return count > 0
              ? { id: 'subscriptions', count, tone: 'info', to: adminPath('/abonnements'), label: `${plural(count, 'abonnement se termine', 'abonnements se terminent')} cette semaine` }
              : null
          }))
        }

        // Messages du site (contact, lettre d'information) pas encore ouverts : quelqu'un attend une réponse.
        if (can('messages')) {
          jobs.push(messages.list().then((list) => {
            const count = unreadMessageCount(list)
            return count > 0
              ? { id: 'messages', count, tone: 'urgent', to: adminPath('/messages'), label: `${plural(count, 'nouveau message', 'nouveaux messages')} du site` }
              : null
          }))
        }

        // Avis que le gérant n'a pas encore vus.
        if (can('reviews')) {
          jobs.push(reviews.list().then((list) => {
            const seen = readSeenReviewId()
            const count = list.filter(review => review.id > seen).length
            return count > 0
              ? { id: 'reviews', count, tone: 'info', to: adminPath('/avis'), label: `${plural(count, 'nouvel avis', 'nouveaux avis')} à relire` }
              : null
          }))
        }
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

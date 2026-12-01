<script setup lang="ts">
import { paymentLabel } from '~/data/paymentMethods'
import { OrderApiError, useAdminOrdersApi } from '~/services/order-api'
import type { Paginated } from '~/types/admin'
import type { Order, OrderStatus } from '~/types/order'
import { deliverySlotLabel, ORDER_STATUSES, orderDay, orderStatusInfo } from '~/utils/orders'

definePageMeta({ layout: 'admin' })
useSeoMeta({ title: 'Commandes' })

const PER_PAGE = 15

const route = useRoute()
const router = useRouter()
const { user } = useAuth()
const { list } = useAdminOrdersApi()

// Le gérant voit toutes les commandes. L'employé voit seulement celles qui lui sont attribuées, sans aucun montant. La vraie protection reste côté API (403).
const isAdmin = computed(() => user.value?.role === 'admin')
const isStaff = computed(() => user.value?.role === 'admin' || user.value?.role === 'employee')

const flash = useState<string>('ad-flash', () => '')
const notice = ref(flash.value)
flash.value = ''

function queryValue(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

const search = ref(queryValue(route.query.q))
let pushedSearch = search.value
let searchTimer: ReturnType<typeof setTimeout> | undefined

// Un employé ne reçoit que des commandes payées : on ne lui propose pas les étapes d'avant (paiement) ni l'annulation.
const statusChoices = computed(() => (isAdmin.value ? ORDER_STATUSES : ORDER_STATUSES.filter(entry => ['paid', 'ready', 'completed'].includes(entry.id))))

const status = computed<OrderStatus | ''>(() => {
  const value = queryValue(route.query.statut)
  return statusChoices.value.some(entry => entry.id === value) ? (value as OrderStatus) : ''
})
// « À attribuer » : les commandes payées que le gérant n'a encore confiées à personne.
const unassignedOnly = computed(() => isAdmin.value && queryValue(route.query.attribution) === 'a-attribuer')
const page = computed(() => Math.max(1, Number(queryValue(route.query.page)) || 1))

const result = ref<Paginated<Order> | null>(null)
const loading = ref(true)
const errorMessage = ref('')

async function load() {
  if (!isStaff.value) {
    loading.value = false
    return
  }

  loading.value = true
  errorMessage.value = ''

  try {
    result.value = await list({
      status: status.value || undefined,
      search: queryValue(route.query.q).trim() || undefined,
      assignment: unassignedOnly.value ? 'unassigned' : undefined,
      page: page.value,
      per_page: PER_PAGE
    })
  } catch (error) {
    errorMessage.value = error instanceof OrderApiError ? error.message : 'Les commandes ne peuvent pas être chargées pour le moment.'
  } finally {
    loading.value = false
  }
}

function pushQuery(changes: Record<string, string>) {
  const query: Record<string, string> = {}
  for (const [key, value] of Object.entries({ ...route.query, ...changes })) {
    if (typeof value === 'string' && value) query[key] = value
  }
  router.replace({ query })
}

watch(search, (value) => {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(() => {
    pushedSearch = value.trim()
    pushQuery({ q: pushedSearch, page: '' })
  }, 300)
})

watch(
  () => route.query,
  () => {
    const fromUrl = queryValue(route.query.q)
    if (fromUrl !== pushedSearch) {
      pushedSearch = fromUrl
      search.value = fromUrl
    }
    load()
  },
  { immediate: true }
)

onBeforeUnmount(() => clearTimeout(searchTimer))

const hasFilter = computed(() => Boolean(search.value.trim()) || Boolean(status.value) || unassignedOnly.value)
</script>

<template>
  <div>
    <header class="ad-head">
      <div>
        <p class="ad-eyebrow">Au quotidien</p>
        <h1 class="ad-title" tabindex="-1">Les <em>commandes.</em></h1>
        <p v-if="isAdmin" class="ad-lead">Ce que vos clients commandent sur la boutique, du paiement en ligne à la remise. Le paiement vient de l’opérateur : vous ne le changez pas ici. Attribuez chaque commande payée à la personne qui la prépare.</p>
        <p v-else class="ad-lead">Les commandes de la boutique que le gérant vous a confiées : préparez-les, puis marquez-les prêtes et remises.</p>
      </div>
    </header>

    <div v-if="!isStaff" class="ad-card ad-empty">
      <h2>Réservé à l’équipe</h2>
      <p>Seule l’équipe suit les commandes de la boutique.</p>
      <NuxtLink :to="adminPath()" class="ad-btn ad-btn-secondary">Retour au tableau de bord</NuxtLink>
    </div>

    <template v-else>
      <p v-if="notice" class="ad-alert ad-alert-ok" role="status">{{ notice }}</p>
      <p v-if="errorMessage" class="ad-alert ad-alert-error" role="alert">{{ errorMessage }}</p>

      <section class="ad-card" aria-label="Liste des commandes">
        <div class="ad-filters">
          <div class="ad-chips" role="group" aria-label="Quelles commandes afficher">
            <button type="button" class="ad-chip" :class="{ 'is-active': status === '' && !unassignedOnly }" :aria-pressed="status === '' && !unassignedOnly" @click="pushQuery({ statut: '', attribution: '', page: '' })">Toutes</button>
            <button v-if="isAdmin" type="button" class="ad-chip" :class="{ 'is-active': unassignedOnly }" :aria-pressed="unassignedOnly" @click="pushQuery({ statut: '', attribution: 'a-attribuer', page: '' })">À attribuer</button>
            <button
              v-for="entry in statusChoices"
              :key="entry.id"
              type="button"
              class="ad-chip"
              :class="{ 'is-active': status === entry.id }"
              :aria-pressed="status === entry.id"
              @click="pushQuery({ statut: entry.id, attribution: '', page: '' })"
            >
              {{ entry.label }}
            </button>
          </div>

          <div class="ad-toolbar-row">
            <div class="ad-search">
              <AdminIcon name="search" :size="18" />
              <input v-model="search" type="search" class="ad-input" placeholder="Numéro, nom ou téléphone" aria-label="Rechercher une commande par numéro, nom ou téléphone">
            </div>
          </div>
        </div>

        <p v-if="loading && !result" class="ad-loading">Chargement des commandes…</p>

        <div v-else-if="result && result.data.length === 0" class="ad-empty">
          <h2>{{ hasFilter ? 'Aucun résultat.' : isAdmin ? 'Aucune commande pour le moment.' : 'Aucune commande ne vous est attribuée.' }}</h2>
          <p>{{ hasFilter ? 'Essayez d’autres mots ou retirez le filtre.' : isAdmin ? 'Les commandes passées depuis la boutique apparaîtront ici.' : 'Quand le gérant vous confie une commande, elle apparaît ici.' }}</p>
        </div>

        <template v-else-if="result">
          <p class="ad-hint ad-count" role="status">{{ result.meta.total }} commande{{ result.meta.total > 1 ? 's' : '' }}</p>

          <div class="ad-table-wrap">
            <table class="ad-table">
              <thead>
                <tr>
                  <th scope="col">Commande</th>
                  <th scope="col">Client</th>
                  <th scope="col">Réception</th>
                  <th v-if="isAdmin" scope="col" class="ad-money">Total</th>
                  <th scope="col">Statut</th>
                  <th v-if="isAdmin" scope="col">Préparée par</th>
                  <th scope="col" class="ad-right">Actions</th>
                </tr>
              </thead>

              <tbody>
                <tr v-for="item in result.data" :key="item.id">
                  <td data-label="Commande" class="ad-two">
                    <strong>{{ item.number }}</strong>
                    <small>{{ formatShortDate(orderDay(item)) }}</small>
                  </td>
                  <td data-label="Client" class="ad-two">
                    <strong>{{ item.client_name }}</strong>
                    <small>{{ item.client_phone || '—' }}</small>
                  </td>
                  <td data-label="Réception" class="ad-two">
                    <strong>{{ item.reception === 'delivery' ? 'Livraison' : 'Retrait' }}</strong>
                    <small v-if="item.zone_name">{{ item.zone_name }}</small>
                    <small v-if="item.delivery?.date">{{ deliverySlotLabel(item.delivery) }}</small>
                  </td>
                  <td v-if="isAdmin" data-label="Total" class="ad-money">{{ formatFcfa(item.total) }}</td>
                  <td data-label="Statut" class="ad-two">
                    <span class="ad-badge" :class="`ad-badge-${orderStatusInfo(item.status, item.reception).badge}`">{{ orderStatusInfo(item.status, item.reception).label }}</span>
                    <small v-if="isAdmin && item.payment_method">{{ paymentLabel(item.payment_method) }}</small>
                  </td>
                  <td v-if="isAdmin" data-label="Préparée par">{{ item.staff_name || (['paid', 'ready'].includes(item.status) ? 'À attribuer' : '—') }}</td>
                  <td class="ad-cell-full ad-right">
                    <div class="ad-actions ad-actions-wrap">
                      <NuxtLink :to="adminPath(`/commandes/${item.id}`)" class="ad-btn ad-btn-secondary ad-btn-sm" :aria-label="`Ouvrir la commande ${item.number}`">Ouvrir</NuxtLink>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div class="ad-pager">
            <span>Page {{ result.meta.current_page }} sur {{ result.meta.last_page }}</span>

            <div class="ad-pager-buttons">
              <button type="button" class="ad-btn ad-btn-secondary ad-btn-sm" :disabled="result.meta.current_page <= 1" @click="pushQuery({ page: result.meta.current_page > 2 ? String(result.meta.current_page - 1) : '' })">
                Précédent
              </button>
              <button type="button" class="ad-btn ad-btn-secondary ad-btn-sm" :disabled="result.meta.current_page >= result.meta.last_page" @click="pushQuery({ page: String(result.meta.current_page + 1) })">
                Suivant
              </button>
            </div>
          </div>
        </template>
      </section>
    </template>
  </div>
</template>

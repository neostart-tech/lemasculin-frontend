<script setup lang="ts">
import { useAdminApi } from '~/services/admin-api'
import type { AdminSubscription, SubscriptionListQuery, SubscriptionPage } from '~/types/admin'
import { daysUntil, EXPIRES_SOON_DAYS, sessionsCountLabel, sessionsLeft, subscriptionState, SUBSCRIPTION_STATES } from '~/utils/subscriptions'

definePageMeta({ layout: 'admin' })
useSeoMeta({ title: 'Abonnements' })

const PER_PAGE = 15

type Status = 'active' | 'ended' | 'all'

const FILTERS: { id: Status; label: string; param: string }[] = [
  { id: 'active', label: 'En cours', param: '' },
  { id: 'ended', label: 'Terminés', param: 'termines' },
  { id: 'all', label: 'Tous', param: 'tous' }
]

const route = useRoute()
const router = useRouter()
const { user } = useAuth()
const { subscriptions, clients } = useAdminApi()
const today = todayIso()

// Les abonnements (montants compris) sont réservés au gérant. La vraie protection reste côté API (403).
const isAdmin = computed(() => user.value?.role === 'admin')

const flash = useState<string>('ad-flash', () => '')
const notice = ref(flash.value)
flash.value = ''

function queryValue(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

function positive(value: unknown): number {
  const number = Number(queryValue(value))
  return Number.isInteger(number) && number > 0 ? number : 0
}

const search = ref(queryValue(route.query.q))
let pushedSearch = search.value
let searchTimer: ReturnType<typeof setTimeout> | undefined

const status = computed<Status>(() => FILTERS.find(entry => entry.param && entry.param === queryValue(route.query.etat))?.id ?? 'active')
const clientFilter = computed(() => positive(route.query.client))
const page = computed(() => Math.max(1, Number(queryValue(route.query.page)) || 1))

const result = ref<SubscriptionPage | null>(null)
const loading = ref(true)
const errorMessage = ref('')
const clientName = ref('')

async function load() {
  if (!isAdmin.value) {
    loading.value = false
    return
  }

  loading.value = true
  errorMessage.value = ''

  const text = queryValue(route.query.q).trim()
  const query: SubscriptionListQuery = { search: text || undefined, page: page.value, per_page: PER_PAGE }
  if (status.value !== 'all') query.status = status.value
  if (clientFilter.value) query.client_id = clientFilter.value

  try {
    result.value = await subscriptions.list(query)
  } catch (error) {
    errorMessage.value = errorText(error, 'Les abonnements ne peuvent pas être chargés pour le moment.')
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

function setStatus(entry: { param: string }) {
  pushQuery({ etat: entry.param, page: '' })
}

function clearClient() {
  pushQuery({ client: '', page: '' })
}

function goToPage(value: number) {
  pushQuery({ page: value > 1 ? String(value) : '' })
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

watch(
  clientFilter,
  async (id) => {
    clientName.value = ''
    if (!id || !isAdmin.value) return

    try {
      clientName.value = (await clients.get(id)).name
    } catch {
      clientName.value = 'ce client'
    }
  },
  { immediate: true }
)

onBeforeUnmount(() => clearTimeout(searchTimer))

const hasFilter = computed(() => Boolean(search.value.trim()) || status.value !== 'active' || Boolean(clientFilter.value))

const summary = computed(() => {
  if (!result.value) return { count: '…', total: '…', unit: false }
  const total = result.value.meta.total_amount
  return {
    count: String(result.value.meta.total),
    total: total === null ? '—' : formatFcfa(total).replace(/\s?F CFA$/, '').replace(/ /g, ' '),
    unit: total !== null
  }
})

const statusLabel = computed(() => FILTERS.find(entry => entry.id === status.value)?.label ?? '')

function expiresSoon(item: AdminSubscription): boolean {
  if (subscriptionState(item, today) !== 'active') return false
  return daysUntil(item.ends_on, today) <= EXPIRES_SOON_DAYS
}

const emptyText = computed(() => {
  if (hasFilter.value) return 'Aucun abonnement ne correspond. Essayez d’autres mots ou changez de filtre.'
  return 'Quand vous vendrez un abonnement à un client, il apparaîtra ici avec ses séances restantes.'
})
</script>

<template>
  <div>
    <header class="ad-head">
      <div>
        <p class="ad-eyebrow">Au quotidien</p>
        <h1 id="ad-sub-title" class="ad-title" tabindex="-1">Les <em>abonnements.</em></h1>
        <p class="ad-lead">Les forfaits vendus à vos clients : séances restantes, dates et montants.</p>
      </div>

      <NuxtLink v-if="isAdmin" :to="adminPath('/abonnements/nouveau')" class="ad-btn ad-btn-primary">
        <AdminIcon name="plus" :size="18" />
        Vendre un abonnement
      </NuxtLink>
    </header>

    <div v-if="!isAdmin" class="ad-card ad-empty">
      <h2>Réservé au gérant</h2>
      <p>Seul le gérant vend et suit les abonnements. Pour un client abonnée, la séance se choisit en enregistrant son passage.</p>
      <NuxtLink :to="adminPath()" class="ad-btn ad-btn-secondary">Retour au tableau de bord</NuxtLink>
    </div>

    <template v-else>
      <p v-if="notice" class="ad-alert ad-alert-ok" role="status">{{ notice }}</p>
      <p v-if="errorMessage" class="ad-alert ad-alert-error" role="alert">{{ errorMessage }}</p>

      <section class="ad-stats ad-stats-pair" aria-label="Chiffres de la liste">
        <div class="ad-card ad-stat">
          <span class="ad-stat-label">Abonnements</span>
          <span class="ad-stat-value">{{ summary.count }}</span>
          <span class="ad-stat-note">{{ statusLabel }}</span>
        </div>

        <div class="ad-card ad-stat">
          <span class="ad-stat-label">Montant vendu</span>
          <span class="ad-stat-value">{{ summary.total }}<small v-if="summary.unit"> F CFA</small></span>
          <span class="ad-stat-note">Total de cette liste</span>
        </div>
      </section>

      <section class="ad-card" aria-label="Liste des abonnements">
        <div class="ad-filters">
          <div class="ad-chips" role="group" aria-label="Quels abonnements afficher">
            <button
              v-for="entry in FILTERS"
              :key="entry.id"
              type="button"
              class="ad-chip"
              :class="{ 'is-active': status === entry.id }"
              :aria-pressed="status === entry.id"
              @click="setStatus(entry)"
            >
              {{ entry.label }}
            </button>
          </div>

          <div class="ad-toolbar-row">
            <div class="ad-search">
              <AdminIcon name="search" :size="18" />
              <input v-model="search" type="search" class="ad-input" placeholder="Client, téléphone ou forfait" aria-label="Rechercher un abonnement par client, téléphone ou forfait">
            </div>

            <div v-if="clientFilter" class="ad-chips">
              <button type="button" class="ad-chip is-active" :aria-label="`Retirer le filtre : ${clientName}`" @click="clearClient">
                Client : {{ clientName || '…' }} ×
              </button>
            </div>
          </div>
        </div>

        <p v-if="loading && !result" class="ad-loading">Chargement des abonnements…</p>

        <div v-else-if="result && result.data.length === 0" class="ad-empty">
          <h2>{{ hasFilter ? 'Aucun résultat.' : 'Aucun abonnement pour le moment.' }}</h2>
          <p>{{ emptyText }}</p>
          <NuxtLink v-if="!hasFilter" :to="adminPath('/abonnements/nouveau')" class="ad-btn ad-btn-primary">
            <AdminIcon name="plus" :size="18" />
            Vendre un premier abonnement
          </NuxtLink>
        </div>

        <template v-else-if="result">
          <div class="ad-table-wrap">
            <table class="ad-table">
              <thead>
                <tr>
                  <th scope="col">Client</th>
                  <th scope="col">Forfait</th>
                  <th scope="col">Séances</th>
                  <th scope="col">Valable jusqu’au</th>
                  <th scope="col" class="ad-money">Montant</th>
                  <th scope="col">État</th>
                  <th scope="col" class="ad-right">Actions</th>
                </tr>
              </thead>

              <tbody>
                <tr v-for="item in result.data" :key="item.id">
                  <td class="ad-cell-full ad-two">
                    <strong><NuxtLink :to="adminPath(`/clients/${item.client_id}`)">{{ item.client_name }}</NuxtLink></strong>
                    <small>{{ item.client_phone || '—' }}</small>
                  </td>

                  <td data-label="Forfait">{{ item.package_name }}</td>

                  <td data-label="Séances" class="ad-two">
                    <strong>{{ item.sessions_used }} sur {{ item.sessions_total }}</strong>
                    <small>{{ sessionsLeft(item) > 0 ? `${sessionsCountLabel(sessionsLeft(item))} à faire` : 'Toutes utilisées' }}</small>
                  </td>

                  <td data-label="Valable jusqu’au" class="ad-two">
                    <strong>{{ formatShortDate(item.ends_on) }}</strong>
                    <small v-if="expiresSoon(item)" class="ad-hint-warn">Se termine bientôt</small>
                  </td>

                  <td data-label="Montant" class="ad-money">{{ item.amount === null ? '—' : Number(item.amount) === 0 ? 'Offert' : formatFcfa(item.amount) }}</td>

                  <td data-label="État">
                    <span class="ad-badge" :class="`ad-badge-${SUBSCRIPTION_STATES[subscriptionState(item, today)].badge}`">
                      {{ SUBSCRIPTION_STATES[subscriptionState(item, today)].label }}
                    </span>
                  </td>

                  <td class="ad-cell-full ad-right">
                    <NuxtLink :to="adminPath(`/abonnements/${item.id}`)" class="ad-btn ad-btn-secondary ad-btn-sm" :aria-label="`Ouvrir l’abonnement de ${item.client_name}`">
                      Ouvrir
                    </NuxtLink>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div class="ad-pager">
            <span>Page {{ result.meta.current_page }} sur {{ result.meta.last_page }} · {{ result.meta.total }} abonnement{{ result.meta.total > 1 ? 's' : '' }}</span>

            <div class="ad-pager-buttons">
              <button type="button" class="ad-btn ad-btn-secondary ad-btn-sm" :disabled="result.meta.current_page <= 1" @click="goToPage(result.meta.current_page - 1)">
                Précédent
              </button>
              <button type="button" class="ad-btn ad-btn-secondary ad-btn-sm" :disabled="result.meta.current_page >= result.meta.last_page" @click="goToPage(result.meta.current_page + 1)">
                Suivant
              </button>
            </div>
          </div>
        </template>
      </section>
    </template>
  </div>
</template>

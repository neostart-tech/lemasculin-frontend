<script setup lang="ts">
import { useAdminApi } from '~/services/admin-api'
import type { ClientBadgeId } from '~/data/clientBadges'
import type { AdminClient, AdminUser, ClientListQuery, ClientSort, Paginated } from '~/types/admin'
import { badgeRange, CLIENT_SORTS, visitsLabel } from '~/utils/clients'

definePageMeta({ layout: 'admin' })
useSeoMeta({ title: 'Clients' })

const PER_PAGE = 15

const route = useRoute()
const router = useRouter()
const { user } = useAuth()
const { clients, users } = useAdminApi()
const { badges: clientBadges, load: loadBadges } = useClientBadges()

// Seul le gérant voit les passages, les montants et peut classer. La vraie protection reste côté API.
const isAdmin = computed(() => user.value?.role === 'admin')

// Message laissé par une autre page (par exemple « Client ajoutée »), affiché une seule fois.
const flash = useState<string>('ad-flash', () => '')
const notice = ref(flash.value)
flash.value = ''

function queryValue(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

const search = ref(queryValue(route.query.q))
let pushedSearch = search.value
let searchTimer: ReturnType<typeof setTimeout> | undefined

const BADGE_CHIPS = computed(() => [...clientBadges.value].sort((a, b) => a.minVisits - b.minVisits))

const badge = computed<ClientBadgeId | ''>(() => {
  const value = queryValue(route.query.badge)
  return BADGE_CHIPS.value.some(entry => entry.id === value) ? (value as ClientBadgeId) : ''
})
const sort = computed<ClientSort>(() => {
  const value = queryValue(route.query.tri)
  return isAdmin.value && CLIENT_SORTS.some(entry => entry.id === value) ? (value as ClientSort) : 'name'
})
const page = computed(() => Math.max(1, Number(queryValue(route.query.page)) || 1))

// Filtre par coiffeur référent (gérant) : « combien de clients suit chacune ? »
const staffList = ref<AdminUser[]>([])
const staffFilter = computed(() => {
  const value = Number(queryValue(route.query.esth))
  return isAdmin.value && Number.isInteger(value) && value > 0 ? value : 0
})
onMounted(async () => {
  if (!isAdmin.value) return
  try { staffList.value = sortUsers(await users.list()) } catch { staffList.value = [] }
})
function setStaff(event: Event) {
  pushQuery({ esth: (event.target as HTMLSelectElement).value, page: '' })
}
const sorts = computed(() => CLIENT_SORTS.filter(entry => isAdmin.value || !entry.adminOnly))

const result = ref<Paginated<AdminClient> | null>(null)
const loading = ref(true)
const errorMessage = ref('')

function buildQuery(): ClientListQuery {
  const text = queryValue(route.query.q).trim()
  const query: ClientListQuery = { search: text || undefined, sort: sort.value, page: page.value, per_page: PER_PAGE }

  if (staffFilter.value) query.staff_id = staffFilter.value

  const range = badge.value ? badgeRange(badge.value, clientBadges.value) : null
  if (range) {
    query.visits_min = range.visits_min
    if (range.visits_max !== undefined) query.visits_max = range.visits_max
  }

  return query
}

async function load() {
  loading.value = true
  errorMessage.value = ''

  try {
    // Les seuils des badges d'abord : le filtre « Fidèles / VIP » en dépend.
    await loadBadges()
    result.value = await clients.list(buildQuery())
  } catch (error) {
    errorMessage.value = errorText(error, 'Les clients ne peuvent pas être chargés pour le moment.')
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

function setBadge(value: ClientBadgeId | '') {
  pushQuery({ badge: value, page: '' })
}

function setSort(event: Event) {
  const value = (event.target as HTMLSelectElement).value
  pushQuery({ tri: value === 'name' ? '' : value, page: '' })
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

onBeforeUnmount(() => clearTimeout(searchTimer))

const hasFilter = computed(() => Boolean(search.value.trim()) || Boolean(badge.value) || staffFilter.value > 0)

const emptyText = computed(() => {
  if (hasFilter.value) return 'Aucun client ne correspond. Essayez d’autres mots ou retirez le filtre.'
  return 'Les clients apparaissent ici dès que vous créez une fiche ou enregistrez un premier passage.'
})
</script>

<template>
  <div>
    <header class="ad-head">
      <div>
        <p class="ad-eyebrow">Au quotidien</p>
        <h1 id="ad-cli-title" class="ad-title" tabindex="-1">Vos <em>clients.</em></h1>
        <p class="ad-lead">Une fiche par client, avec son badge{{ isAdmin ? ', ses passages et ses montants' : '' }}.</p>
      </div>

      <div class="ad-head-actions">
        <NuxtLink v-if="isAdmin" :to="adminPath('/clients/badges')" class="ad-btn ad-btn-secondary">
          <AdminIcon name="star" :size="18" />
          Régler les badges
        </NuxtLink>
        <NuxtLink :to="adminPath('/clients/nouveau')" class="ad-btn ad-btn-primary">
          <AdminIcon name="plus" :size="18" />
          Nouveau client
        </NuxtLink>
      </div>
    </header>

    <p v-if="notice" class="ad-alert ad-alert-ok" role="status">{{ notice }}</p>
    <p v-if="errorMessage" class="ad-alert ad-alert-error" role="alert">{{ errorMessage }}</p>

    <section class="ad-card" aria-label="Liste des clients">
      <div class="ad-filters">
        <div class="ad-chips" role="group" aria-label="Quelles clients afficher">
          <button type="button" class="ad-chip" :class="{ 'is-active': badge === '' }" :aria-pressed="badge === ''" @click="setBadge('')">
            Toutes
          </button>
          <button
            v-for="entry in BADGE_CHIPS"
            :key="entry.id"
            type="button"
            class="ad-chip"
            :class="{ 'is-active': badge === entry.id }"
            :aria-pressed="badge === entry.id"
            @click="setBadge(entry.id)"
          >
            {{ entry.plural }}
          </button>
        </div>

        <div class="ad-toolbar-row">
          <div class="ad-search">
            <AdminIcon name="search" :size="18" />
            <input v-model="search" type="search" class="ad-input" placeholder="Nom ou téléphone" aria-label="Rechercher un client par nom ou téléphone">
          </div>

          <label v-if="isAdmin && staffList.length" class="ad-sort">
            Suivie par
            <select class="ad-select" :value="String(staffFilter || '')" @change="setStaff">
              <option value="">Toutes</option>
              <option v-for="member in staffList" :key="member.id" :value="String(member.id)">{{ member.name }}</option>
            </select>
          </label>

          <label v-if="isAdmin" class="ad-sort">
            Classer par
            <select class="ad-select" :value="sort" @change="setSort">
              <option v-for="entry in sorts" :key="entry.id" :value="entry.id">{{ entry.label }}</option>
            </select>
          </label>
        </div>
      </div>

      <p v-if="loading && !result" class="ad-loading">Chargement des clients…</p>

      <div v-else-if="result && result.data.length === 0" class="ad-empty">
        <h2>{{ hasFilter ? 'Aucun résultat.' : 'Aucun client pour le moment.' }}</h2>
        <p>{{ emptyText }}</p>
        <NuxtLink v-if="!hasFilter" :to="adminPath('/clients/nouveau')" class="ad-btn ad-btn-primary">
          <AdminIcon name="plus" :size="18" />
          Créer la première fiche
        </NuxtLink>
      </div>

      <template v-else-if="result">
        <p class="ad-hint ad-count" role="status">{{ result.meta.total }} client{{ result.meta.total > 1 ? 's' : '' }}</p>

        <div class="ad-table-wrap">
          <table class="ad-table">
            <thead>
              <tr>
                <th scope="col">Client</th>
                <th v-if="isAdmin" scope="col">Passages</th>
                <th v-if="isAdmin" scope="col" class="ad-money">Montant</th>
                <th scope="col" class="ad-right">Actions</th>
              </tr>
            </thead>

            <tbody>
              <tr v-for="item in result.data" :key="item.id">
                <td class="ad-cell-full">
                  <div class="ad-user-cell">
                    <strong>
                      {{ item.name }}
                      <AdminClientBadge :visits="item.visits_count" />
                    </strong>
                    <small>
                      <a v-if="callLink(item.phone)" :href="callLink(item.phone)" :aria-label="`Appeler ${item.name}`">{{ item.phone }}</a>
                      <template v-else>{{ item.phone || '—' }}</template>
                    </small>
                  </div>
                </td>

                <td v-if="isAdmin" data-label="Passages" class="ad-two">
                  <strong>{{ visitsLabel(item.visits_count) }}</strong>
                  <small v-if="item.last_visit_on">Dernier : {{ formatShortDate(item.last_visit_on) }}</small>
                </td>

                <td v-if="isAdmin" data-label="Montant" class="ad-money">
                  {{ item.total_spent !== null && Number(item.total_spent) > 0 ? formatFcfa(item.total_spent) : '—' }}
                </td>

                <td class="ad-cell-full ad-right">
                  <div class="ad-actions ad-actions-wrap">
                    <NuxtLink
                      :to="adminPath(`/passages/nouveau?client=${item.id}`)"
                      class="ad-btn ad-btn-primary ad-btn-sm"
                      :aria-label="`Enregistrer un passage pour ${item.name}`"
                    >
                      <AdminIcon name="plus" :size="16" />
                      Passage
                    </NuxtLink>
                    <NuxtLink :to="adminPath(`/clients/${item.id}`)" class="ad-btn ad-btn-secondary ad-btn-sm" :aria-label="`Ouvrir la fiche de ${item.name}`">
                      Fiche
                    </NuxtLink>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="ad-pager">
          <span>Page {{ result.meta.current_page }} sur {{ result.meta.last_page }}</span>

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
  </div>
</template>

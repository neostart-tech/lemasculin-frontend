<script setup lang="ts">
import { AdminApiError, useAdminApi } from '~/services/admin-api'
import type { AdminPackage, PackageListQuery, Paginated } from '~/types/admin'
import { servicesLabel, sessionsCountLabel, validityLabel } from '~/utils/subscriptions'

definePageMeta({ layout: 'admin' })
useSeoMeta({ title: 'Forfaits' })

const PER_PAGE = 10

type Availability = 'all' | 'visible' | 'hidden'

const FILTERS: { id: Availability; label: string }[] = [
  { id: 'all', label: 'Tous' },
  { id: 'visible', label: 'En vente' },
  { id: 'hidden', label: 'Retirés de la vente' }
]

const route = useRoute()
const router = useRouter()
const { user } = useAuth()
const { packages } = useAdminApi()

// Les forfaits sont réservés au gérant. La vraie protection reste côté API (403).
const isAdmin = computed(() => user.value?.role === 'admin')

const flash = useState<string>('ad-flash', () => '')
const notice = ref(flash.value)
flash.value = ''

function queryValue(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

const search = ref(queryValue(route.query.q))
let pushedSearch = search.value
let searchTimer: ReturnType<typeof setTimeout> | undefined

const availability = computed<Availability>(() => {
  const value = queryValue(route.query.etat)
  return FILTERS.some(filter => filter.id === value) ? (value as Availability) : 'all'
})
const page = computed(() => Math.max(1, Number(queryValue(route.query.page)) || 1))

const result = ref<Paginated<AdminPackage> | null>(null)
const loading = ref(true)
const errorMessage = ref('')
const busyId = ref<number | null>(null)

function pushQuery(changes: Record<string, string>) {
  const query: Record<string, string> = {}

  for (const [key, value] of Object.entries({ ...route.query, ...changes })) {
    if (typeof value === 'string' && value) query[key] = value
  }

  router.replace({ query })
}

async function load() {
  if (!isAdmin.value) {
    loading.value = false
    return
  }

  loading.value = true
  errorMessage.value = ''

  const text = queryValue(route.query.q).trim()
  const query: PackageListQuery = { search: text || undefined, page: page.value, per_page: PER_PAGE }
  if (availability.value !== 'all') query.availability = availability.value

  try {
    result.value = await packages.list(query)
  } catch (error) {
    errorMessage.value = errorText(error, 'Les forfaits ne peuvent pas être chargés pour le moment.')
  } finally {
    loading.value = false
  }
}

function setAvailability(value: Availability) {
  pushQuery({ etat: value === 'all' ? '' : value, page: '' })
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

const hasFilter = computed(() => Boolean(search.value.trim()) || availability.value !== 'all')

async function toggleSite(item: AdminPackage) {
  busyId.value = item.id
  errorMessage.value = ''
  notice.value = ''

  try {
    const updated = await packages.update(item.id, { show_on_site: !item.show_on_site })

    if (result.value) {
      result.value = { ...result.value, data: result.value.data.map(row => (row.id === updated.id ? updated : row)) }
    }

    notice.value = updated.show_on_site
      ? `« ${updated.name} » est maintenant affiché sur le site.`
      : `« ${updated.name} » n’est plus affiché sur le site.`
  } catch (error) {
    // Le serveur peut refuser (ex. forfait retiré de la vente) : on montre son message précis.
    errorMessage.value = error instanceof AdminApiError && error.fieldErrors.show_on_site?.[0]
      ? error.fieldErrors.show_on_site[0]
      : errorText(error)
  } finally {
    busyId.value = null
  }
}

async function toggleActive(item: AdminPackage) {
  busyId.value = item.id
  errorMessage.value = ''
  notice.value = ''

  try {
    const updated = await packages.update(item.id, { is_active: !item.is_active })

    if (result.value) {
      result.value = { ...result.value, data: result.value.data.map(row => (row.id === updated.id ? updated : row)) }
    }

    notice.value = updated.is_active
      ? `« ${updated.name} » est de nouveau en vente.`
      : `« ${updated.name} » est retiré de la vente (et du site s’il y était). Les abonnements déjà vendus ne changent pas.`
  } catch (error) {
    errorMessage.value = errorText(error)
  } finally {
    busyId.value = null
  }
}
</script>

<template>
  <div>
    <header class="ad-head">
      <div>
        <p class="ad-eyebrow">Catalogue</p>
        <h1 class="ad-title">Vos <em>forfaits.</em></h1>
        <p class="ad-lead">Un forfait = des séances à un prix, pendant une durée. Il sert à vendre un abonnement à un client. Vous choisissez lesquels sont affichés sur le site, autant que vous voulez.</p>
      </div>

      <NuxtLink v-if="isAdmin" to="/admin/forfaits/nouveau" class="ad-btn ad-btn-primary">
        <AdminIcon name="plus" :size="18" />
        Nouveau forfait
      </NuxtLink>
    </header>

    <div v-if="!isAdmin" class="ad-card ad-empty">
      <h2>Réservé au gérant</h2>
      <p>Seul le gérant peut créer et modifier les forfaits.</p>
      <NuxtLink to="/admin" class="ad-btn ad-btn-secondary">Retour au tableau de bord</NuxtLink>
    </div>

    <template v-else>
      <p v-if="notice" class="ad-alert ad-alert-ok" role="status">{{ notice }}</p>
      <p v-if="errorMessage" class="ad-alert ad-alert-error" role="alert">{{ errorMessage }}</p>

      <section class="ad-card" aria-label="Liste des forfaits">
        <div class="ad-toolbar">
          <div class="ad-search">
            <AdminIcon name="search" :size="18" />
            <input v-model="search" type="search" class="ad-input" placeholder="Rechercher un forfait" aria-label="Rechercher un forfait">
          </div>

          <div class="ad-chips" role="group" aria-label="Filtrer par état">
            <button
              v-for="filter in FILTERS"
              :key="filter.id"
              type="button"
              class="ad-chip"
              :class="{ 'is-active': availability === filter.id }"
              :aria-pressed="availability === filter.id"
              @click="setAvailability(filter.id)"
            >
              {{ filter.label }}
            </button>
          </div>
        </div>

        <p v-if="loading && !result" class="ad-loading">Chargement des forfaits…</p>

        <div v-else-if="result && result.data.length === 0" class="ad-empty">
          <h2>{{ hasFilter ? 'Aucun résultat.' : 'Aucun forfait pour le moment.' }}</h2>
          <p v-if="hasFilter">Aucun forfait ne correspond. Essayez d’autres mots ou retirez le filtre.</p>
          <p v-else>Créez un forfait avec les soins, le nombre de séances et la durée. Les prix sont à vous de les indiquer : rien n’est inventé.</p>
          <NuxtLink v-if="!hasFilter" to="/admin/forfaits/nouveau" class="ad-btn ad-btn-primary">
            <AdminIcon name="plus" :size="18" />
            Créer le premier forfait
          </NuxtLink>
        </div>

        <template v-else-if="result">
          <div class="ad-table-wrap">
            <table class="ad-table">
              <thead>
                <tr>
                  <th scope="col">Forfait</th>
                  <th scope="col">Séances</th>
                  <th scope="col" class="ad-money">Prix</th>
                  <th scope="col">État</th>
                  <th scope="col" class="ad-right">Actions</th>
                </tr>
              </thead>

              <tbody>
                <tr v-for="item in result.data" :key="item.id">
                  <td class="ad-cell-full">
                    <div class="ad-user-cell">
                      <strong>{{ item.name }}</strong>
                      <small>{{ servicesLabel(item.services) || '—' }}</small>
                    </div>
                  </td>

                  <td data-label="Séances" class="ad-two">
                    <strong>{{ sessionsCountLabel(item.sessions) }}</strong>
                    <small>sur {{ validityLabel(item.validity_days) }}</small>
                  </td>

                  <td data-label="Prix" class="ad-money">{{ item.price ? formatFcfa(item.price) : 'À indiquer' }}</td>

                  <td data-label="État">
                    <span class="ad-badge" :class="item.is_active ? 'ad-badge-ok' : 'ad-badge-off'">
                      {{ item.is_active ? 'En vente' : 'Retiré' }}
                    </span>
                    <span v-if="item.show_on_site" class="ad-tag ad-tag-inline">Affiché sur le site</span>
                  </td>

                  <td class="ad-cell-full ad-right">
                    <div class="ad-actions ad-actions-wrap">
                      <NuxtLink :to="`/admin/forfaits/${item.id}`" class="ad-btn ad-btn-secondary ad-btn-sm" :aria-label="`Modifier ${item.name}`">
                        <AdminIcon name="edit" :size="16" />
                        Modifier
                      </NuxtLink>
                      <button
                        v-if="item.is_active"
                        type="button"
                        class="ad-btn ad-btn-secondary ad-btn-sm"
                        :disabled="busyId === item.id"
                        :aria-label="`${item.show_on_site ? 'Masquer du site' : 'Afficher sur le site'} : ${item.name}`"
                        @click="toggleSite(item)"
                      >
                        <AdminIcon name="eye" :size="16" />
                        {{ item.show_on_site ? 'Masquer du site' : 'Afficher sur le site' }}
                      </button>
                      <button
                        type="button"
                        class="ad-btn ad-btn-secondary ad-btn-sm"
                        :disabled="busyId === item.id"
                        :aria-label="`${item.is_active ? 'Retirer de la vente' : 'Remettre en vente'} : ${item.name}`"
                        @click="toggleActive(item)"
                      >
                        <AdminIcon name="tag" :size="16" />
                        {{ item.is_active ? 'Retirer de la vente' : 'Remettre en vente' }}
                      </button>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div class="ad-pager">
            <span>
              Page {{ result.meta.current_page }} sur {{ result.meta.last_page }}
              · {{ result.meta.total }} forfait{{ result.meta.total > 1 ? 's' : '' }}
            </span>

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

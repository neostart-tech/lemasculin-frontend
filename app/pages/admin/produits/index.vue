<script setup lang="ts">
import { useAdminApi } from '~/services/admin-api'
import { productState } from '~/types/admin'
import type { AdminProduct, Paginated, ProductAvailabilityFilter } from '~/types/admin'

definePageMeta({ layout: 'admin' })
useSeoMeta({ title: 'Produits' })

const FALLBACK_IMAGE = '/images/boutique/flacon.svg'
const PER_PAGE = 10

const FILTERS: { id: ProductAvailabilityFilter; label: string }[] = [
  { id: 'all', label: 'Tous' },
  { id: 'visible', label: 'Affichés' },
  { id: 'out', label: 'En rupture' },
  { id: 'hidden', label: 'Masqués' }
]

const STATE_LABELS = {
  available: { label: 'Disponible', class: 'ad-badge-ok' },
  out: { label: 'En rupture', class: 'ad-badge-warn' },
  hidden: { label: 'Masqué', class: 'ad-badge-off' }
} as const

const route = useRoute()
const router = useRouter()
const { user } = useAuth()
const { products } = useAdminApi()

// Message laissé par le formulaire après un enregistrement (affiché une seule fois).
const flash = useState<string>('ad-flash', () => '')
const notice = ref(flash.value)
flash.value = ''

const canEdit = computed(() => user.value?.role === 'admin')

function queryValue(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

const search = ref(queryValue(route.query.q))
let pushedSearch = search.value
let searchTimer: ReturnType<typeof setTimeout> | undefined

const availability = computed<ProductAvailabilityFilter>(() => {
  const value = queryValue(route.query.disponibilite)
  return FILTERS.some(filter => filter.id === value) ? (value as ProductAvailabilityFilter) : 'all'
})
const page = computed(() => Math.max(1, Number(queryValue(route.query.page)) || 1))

const result = ref<Paginated<AdminProduct> | null>(null)
const loading = ref(true)
const errorMessage = ref('')
const busyId = ref<number | null>(null)

function pushQuery(changes: Record<string, string>) {
  const query: Record<string, string> = {}

  for (const [key, value] of Object.entries({ ...route.query, ...changes })) {
    if (typeof value === 'string' && value) {
      query[key] = value
    }
  }

  router.replace({ query })
}

async function load() {
  loading.value = true
  errorMessage.value = ''

  try {
    result.value = await products.list({
      search: queryValue(route.query.q),
      availability: availability.value,
      page: page.value,
      per_page: PER_PAGE
    })
  } catch (error) {
    errorMessage.value = errorText(error)
  } finally {
    loading.value = false
  }
}

function setAvailability(value: ProductAvailabilityFilter) {
  pushQuery({ disponibilite: value === 'all' ? '' : value, page: '' })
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

function replaceItem(updated: AdminProduct) {
  if (!result.value) return
  result.value = {
    ...result.value,
    data: result.value.data.map(item => (item.id === updated.id ? updated : item))
  }
}

async function saveStock(product: AdminProduct, event: Event) {
  const field = event.target as HTMLInputElement
  const value = Number(field.value)

  if (field.value.trim() === '' || !Number.isInteger(value) || value < 0) {
    field.value = String(product.current_stock)
    errorMessage.value = 'Le stock doit être un nombre entier égal ou supérieur à 0.'
    return
  }

  if (value === product.current_stock) return

  busyId.value = product.id
  errorMessage.value = ''

  try {
    const updated = await products.updateStock(product.id, value)
    replaceItem(updated)
    notice.value = `Stock de « ${updated.name} » mis à jour : ${updated.current_stock}.`
  } catch (error) {
    field.value = String(product.current_stock)
    errorMessage.value = errorText(error)
  } finally {
    busyId.value = null
  }
}

async function toggleVisibility(product: AdminProduct) {
  busyId.value = product.id
  errorMessage.value = ''

  try {
    const updated = await products.update(product.id, { is_active: !product.is_active })
    replaceItem(updated)
    notice.value = updated.is_active
      ? `« ${updated.name} » est de nouveau affiché sur le site.`
      : `« ${updated.name} » est masqué : il n’apparaît plus sur le site.`
  } catch (error) {
    errorMessage.value = errorText(error)
  } finally {
    busyId.value = null
  }
}

function stateOf(product: AdminProduct) {
  return STATE_LABELS[productState(product)]
}
</script>

<template>
  <div>
    <header class="ad-head">
      <div>
        <p class="ad-eyebrow">Catalogue</p>
        <h1 class="ad-title">Vos <em>produits.</em></h1>
        <p class="ad-lead">Ajoutez vos produits, suivez le stock, masquez ce qui n’est pas disponible.</p>
      </div>

      <NuxtLink v-if="canEdit" :to="adminPath('/produits/nouveau')" class="ad-btn ad-btn-primary">
        <AdminIcon name="plus" :size="18" />
        Nouveau produit
      </NuxtLink>
    </header>

    <p v-if="notice" class="ad-alert ad-alert-ok" role="status">{{ notice }}</p>
    <p v-if="errorMessage" class="ad-alert ad-alert-error" role="alert">{{ errorMessage }}</p>

    <section class="ad-card" aria-label="Liste des produits">
      <div class="ad-toolbar">
        <div class="ad-search">
          <AdminIcon name="search" :size="18" />
          <input
            v-model="search"
            type="search"
            class="ad-input"
            placeholder="Rechercher un produit"
            aria-label="Rechercher un produit"
          >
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

      <p v-if="loading && !result" class="ad-loading">Chargement des produits…</p>

      <div v-else-if="result && result.data.length === 0" class="ad-empty">
        <h2>Aucun produit à afficher.</h2>
        <p v-if="search || availability !== 'all'">
          Aucun produit ne correspond à cette recherche. Essayez d’autres mots ou retirez un filtre.
        </p>
        <p v-else>La boutique est vide pour le moment.</p>
        <NuxtLink v-if="canEdit && !search && availability === 'all'" :to="adminPath('/produits/nouveau')" class="ad-btn ad-btn-primary">
          <AdminIcon name="plus" :size="18" />
          Ajouter le premier produit
        </NuxtLink>
      </div>

      <template v-else-if="result">
        <div class="ad-table-wrap">
          <table class="ad-table">
            <thead>
              <tr>
                <th scope="col">Produit</th>
                <th scope="col">Prix</th>
                <th scope="col">Stock</th>
                <th scope="col">État</th>
                <th v-if="canEdit" scope="col" class="ad-right">Actions</th>
              </tr>
            </thead>

            <tbody>
              <tr v-for="product in result.data" :key="product.id">
                <td class="ad-cell-full">
                  <div class="ad-prod">
                    <img class="ad-thumb" :src="product.image || FALLBACK_IMAGE" alt="" width="52" height="52" loading="lazy">
                    <div>
                      <strong>{{ product.name }}</strong>
                      <small>{{ product.category || 'Sans catégorie' }} · {{ product.sku }}</small>
                    </div>
                  </div>
                </td>

                <td data-label="Prix">{{ formatFcfa(product.unit_price) }}</td>

                <td data-label="Stock">
                  <span class="ad-stock">
                    <input
                      class="ad-input"
                      type="number"
                      min="0"
                      step="1"
                      inputmode="numeric"
                      :value="product.current_stock"
                      :disabled="busyId === product.id"
                      :aria-label="`Stock de ${product.name}`"
                      @change="saveStock(product, $event)"
                      @keydown.enter="($event.target as HTMLInputElement).blur()"
                    >
                  </span>
                </td>

                <td data-label="État">
                  <span class="ad-badge" :class="stateOf(product).class">{{ stateOf(product).label }}</span>
                </td>

                <td v-if="canEdit" class="ad-cell-full ad-right">
                  <div class="ad-actions">
                    <NuxtLink :to="adminPath(`/produits/${product.id}`)" class="ad-btn ad-btn-secondary ad-btn-sm">
                      <AdminIcon name="edit" :size="16" />
                      Modifier
                    </NuxtLink>
                    <button
                      type="button"
                      class="ad-btn ad-btn-secondary ad-btn-sm"
                      :disabled="busyId === product.id"
                      @click="toggleVisibility(product)"
                    >
                      <AdminIcon :name="product.is_active ? 'eyeoff' : 'eye'" :size="16" />
                      {{ product.is_active ? 'Masquer' : 'Afficher' }}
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
            · {{ result.meta.total }} produit{{ result.meta.total > 1 ? 's' : '' }}
          </span>

          <div class="ad-pager-buttons">
            <button
              type="button"
              class="ad-btn ad-btn-secondary ad-btn-sm"
              :disabled="result.meta.current_page <= 1"
              @click="goToPage(result.meta.current_page - 1)"
            >
              Précédent
            </button>
            <button
              type="button"
              class="ad-btn ad-btn-secondary ad-btn-sm"
              :disabled="result.meta.current_page >= result.meta.last_page"
              @click="goToPage(result.meta.current_page + 1)"
            >
              Suivant
            </button>
          </div>
        </div>
      </template>
    </section>
  </div>
</template>

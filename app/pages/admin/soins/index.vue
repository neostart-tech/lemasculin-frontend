<script setup lang="ts">
import { useAdminApi } from '~/services/admin-api'
import { serviceCategoryLabel } from '~/types/admin'
import type { AdminService, Paginated, ServiceAvailabilityFilter } from '~/types/admin'

definePageMeta({ layout: 'admin' })
useSeoMeta({ title: 'Soins' })

const PER_PAGE = 10

const FILTERS: { id: ServiceAvailabilityFilter; label: string }[] = [
  { id: 'all', label: 'Tous' },
  { id: 'visible', label: 'Affichés' },
  { id: 'hidden', label: 'Masqués' }
]

const route = useRoute()
const router = useRouter()
const { user } = useAuth()
const { services } = useAdminApi()

// Message laissé par le formulaire après un enregistrement (affiché une seule fois).
const flash = useState<string>('ad-flash', () => '')
const notice = ref(flash.value)
flash.value = ''

// Gérant : tout. Équipe : lecture seule (voir le contrat d'API, tableau des rôles).
const canEdit = computed(() => user.value?.role === 'admin')

function queryValue(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

const search = ref(queryValue(route.query.q))
let pushedSearch = search.value
let searchTimer: ReturnType<typeof setTimeout> | undefined

const availability = computed<ServiceAvailabilityFilter>(() => {
  const value = queryValue(route.query.etat)
  return FILTERS.some(filter => filter.id === value) ? (value as ServiceAvailabilityFilter) : 'all'
})
const page = computed(() => Math.max(1, Number(queryValue(route.query.page)) || 1))

const result = ref<Paginated<AdminService> | null>(null)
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
    result.value = await services.list({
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

function setAvailability(value: ServiceAvailabilityFilter) {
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

async function toggleVisibility(service: AdminService) {
  busyId.value = service.id
  errorMessage.value = ''

  try {
    const updated = await services.update(service.id, { is_active: !service.is_active })

    if (result.value) {
      result.value = {
        ...result.value,
        data: result.value.data.map(item => (item.id === updated.id ? updated : item))
      }
    }

    notice.value = updated.is_active
      ? `« ${updated.name} » est de nouveau affiché sur le site et réservable.`
      : `« ${updated.name} » est masqué : il n’apparaît plus sur le site.`
  } catch (error) {
    errorMessage.value = errorText(error)
  } finally {
    busyId.value = null
  }
}

const hasFilter = computed(() => Boolean(search.value || availability.value !== 'all'))

/* ---------- Ordre d'affichage (boutons monter / descendre) ---------- */

// L'ordre n'a de sens que sur la liste complète : on le propose sans recherche ni filtre.
const canReorder = computed(() => canEdit.value && !hasFilter.value)

function isFirst(index: number) {
  return (result.value?.meta.current_page ?? 1) <= 1 && index === 0
}

function isLast(index: number) {
  const current = result.value
  return !current || (current.meta.current_page >= current.meta.last_page && index === current.data.length - 1)
}

async function move(service: AdminService, direction: -1 | 1) {
  busyId.value = service.id
  errorMessage.value = ''

  try {
    // On part de la liste complète, dans l'ordre d'affichage, même si elle est sur plusieurs pages.
    const ordered = (await services.list({ per_page: 100 })).data
    const index = ordered.findIndex(item => item.id === service.id)
    const neighbour = ordered[index + direction]

    if (index === -1 || !neighbour) return

    const next = [...ordered]
    next[index] = neighbour
    next[index + direction] = ordered[index] as AdminService

    // Numérotation propre 1, 2, 3… : on n'envoie que les soins dont la position change.
    const changes = next
      .map((item, position) => ({ item, position: position + 1 }))
      .filter(({ item, position }) => item.position !== position)

    await Promise.all(changes.map(({ item, position }) => services.update(item.id, { position })))
    await load()

    notice.value = direction < 0
      ? `« ${service.name} » passe avant « ${neighbour.name} ».`
      : `« ${service.name} » passe après « ${neighbour.name} ».`

    // Le clavier reste sur le même soin : on réactive les boutons, puis on remet le focus sur sa flèche.
    busyId.value = null
    await nextTick()
    const arrow = document.querySelector<HTMLButtonElement>(`[data-move="${service.id}-${direction}"]:not(:disabled)`)
      ?? document.querySelector<HTMLButtonElement>(`[data-move="${service.id}-${-direction}"]:not(:disabled)`)
    arrow?.focus()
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
        <h1 class="ad-title">Vos <em>soins.</em></h1>
        <p v-if="canEdit" class="ad-lead">Ajoutez vos soins, choisissez ce qui s’affiche et dans quel ordre.</p>
        <p v-else class="ad-lead">Les soins du salon. Seul le gérant peut les modifier.</p>
      </div>

      <NuxtLink v-if="canEdit" :to="adminPath('/soins/nouveau')" class="ad-btn ad-btn-primary">
        <AdminIcon name="plus" :size="18" />
        Nouveau soin
      </NuxtLink>
    </header>

    <p v-if="notice" class="ad-alert ad-alert-ok" role="status">{{ notice }}</p>
    <p v-if="errorMessage" class="ad-alert ad-alert-error" role="alert">{{ errorMessage }}</p>

    <section class="ad-card" aria-label="Liste des soins">
      <div class="ad-toolbar">
        <div class="ad-search">
          <AdminIcon name="search" :size="18" />
          <input
            v-model="search"
            type="search"
            class="ad-input"
            placeholder="Rechercher un soin"
            aria-label="Rechercher un soin"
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

      <p v-if="loading && !result" class="ad-loading">Chargement des soins…</p>

      <div v-else-if="result && result.data.length === 0" class="ad-empty">
        <h2>Aucun soin à afficher.</h2>
        <p v-if="hasFilter">Aucun soin ne correspond à cette recherche. Essayez d’autres mots ou retirez un filtre.</p>
        <p v-else>Aucun soin n’a encore été créé.</p>
        <NuxtLink v-if="canEdit && !hasFilter" :to="adminPath('/soins/nouveau')" class="ad-btn ad-btn-primary">
          <AdminIcon name="plus" :size="18" />
          Créer le premier soin
        </NuxtLink>
      </div>

      <template v-else-if="result">
        <div class="ad-table-wrap">
          <table class="ad-table">
            <thead>
              <tr>
                <th scope="col">Soin</th>
                <th scope="col">Prix</th>
                <th scope="col">Durée</th>
                <th scope="col">État</th>
                <th v-if="canEdit" scope="col" class="ad-right">Actions</th>
              </tr>
            </thead>

            <tbody>
              <tr v-for="(service, rowIndex) in result.data" :key="service.id">
                <td class="ad-cell-full">
                  <div class="ad-prod">
                    <img
                      v-if="service.image"
                      class="ad-thumb"
                      :src="service.image"
                      alt=""
                      width="52"
                      height="52"
                      loading="lazy"
                      :style="{ objectPosition: service.image_position || '50% 50%' }"
                    >
                    <span v-else class="ad-thumb ad-thumb-empty" aria-hidden="true">
                      <AdminIcon name="sparkle" :size="22" />
                    </span>
                    <div>
                      <strong>{{ service.name }}</strong>
                      <small>{{ serviceCategoryLabel(service.category) }}</small>
                    </div>
                  </div>
                </td>

                <td data-label="Prix">{{ formatServicePrice(service.price) }}</td>

                <td data-label="Durée">{{ formatDuration(service.duration_minutes) }}</td>

                <td data-label="État">
                  <span class="ad-state">
                    <span class="ad-badge" :class="service.is_active ? 'ad-badge-ok' : 'ad-badge-off'">
                      {{ service.is_active ? 'Affiché' : 'Masqué' }}
                    </span>
                    <span v-if="service.featured" class="ad-tag">À l’accueil</span>
                  </span>
                </td>

                <td v-if="canEdit" class="ad-cell-full ad-right">
                  <div class="ad-actions">
                    <span v-if="canReorder" class="ad-order">
                      <button
                        type="button"
                        class="ad-btn ad-btn-secondary ad-btn-sm ad-btn-icon"
                        :data-move="`${service.id}--1`"
                        :disabled="busyId !== null || isFirst(rowIndex)"
                        :aria-label="`Monter « ${service.name} »`"
                        :title="`Monter « ${service.name} »`"
                        @click="move(service, -1)"
                      >
                        <AdminIcon name="chevron-up" :size="16" />
                      </button>
                      <button
                        type="button"
                        class="ad-btn ad-btn-secondary ad-btn-sm ad-btn-icon"
                        :data-move="`${service.id}-1`"
                        :disabled="busyId !== null || isLast(rowIndex)"
                        :aria-label="`Descendre « ${service.name} »`"
                        :title="`Descendre « ${service.name} »`"
                        @click="move(service, 1)"
                      >
                        <AdminIcon name="chevron-down" :size="16" />
                      </button>
                    </span>
                    <NuxtLink :to="adminPath(`/soins/${service.id}`)" class="ad-btn ad-btn-secondary ad-btn-sm">
                      <AdminIcon name="edit" :size="16" />
                      Modifier
                    </NuxtLink>
                    <button
                      type="button"
                      class="ad-btn ad-btn-secondary ad-btn-sm"
                      :disabled="busyId === service.id"
                      @click="toggleVisibility(service)"
                    >
                      <AdminIcon :name="service.is_active ? 'eyeoff' : 'eye'" :size="16" />
                      {{ service.is_active ? 'Masquer' : 'Afficher' }}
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
            · {{ result.meta.total }} soin{{ result.meta.total > 1 ? 's' : '' }}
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

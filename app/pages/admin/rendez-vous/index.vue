<script setup lang="ts">
import { useAdminApi } from '~/services/admin-api'
import type { AdminReservation, Paginated, ReservationListQuery, ReservationPeriod, ReservationStatus } from '~/types/admin'

definePageMeta({ layout: 'admin' })
useSeoMeta({ title: 'Rendez-vous' })

const PER_PAGE = 15

// Quatre choix simples. « À confirmer » = les demandes en attente, quelle que soit leur date.
type View = 'today' | 'upcoming' | 'pending' | 'past'

const ALL_VIEWS: { id: View; label: string }[] = [
  { id: 'today', label: 'Aujourd’hui' },
  { id: 'upcoming', label: 'À venir' },
  { id: 'pending', label: 'À confirmer' },
  { id: 'past', label: 'Passés' }
]

const route = useRoute()
const router = useRouter()
const { user } = useAuth()
const { reservations } = useAdminApi()

// L'équipe ne voit que la journée en cours : ni « À venir », ni « Passés ». La vraie protection reste côté API.
const isAdmin = computed(() => user.value?.role === 'admin')
const views = computed(() => (isAdmin.value ? ALL_VIEWS : ALL_VIEWS.filter(item => item.id === 'today' || item.id === 'pending')))

// Message laissé par une autre page (par exemple « Rendez-vous ajouté »), affiché une seule fois.
const flash = useState<string>('ad-flash', () => '')
const notice = ref(flash.value)
flash.value = ''

function queryValue(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

const search = ref(queryValue(route.query.q))
let pushedSearch = search.value
let searchTimer: ReturnType<typeof setTimeout> | undefined

const period = computed<ReservationPeriod>(() => {
  const value = queryValue(route.query.periode)
  return value === 'today' || value === 'past' || value === 'all' ? (value as ReservationPeriod) : 'upcoming'
})
const status = computed<ReservationStatus | ''>(() => {
  const value = queryValue(route.query.statut)
  return isKnownStatus(value) ? value : ''
})
// Ce qui est affiché : les anciens liens (?statut=pending&periode=all, ?periode=today…) continuent de fonctionner.
const view = computed<View>(() => {
  if (status.value === 'pending') return 'pending'
  if (!isAdmin.value) return 'today'
  if (period.value === 'today') return 'today'
  if (period.value === 'past') return 'past'
  return 'upcoming'
})
// Quand on tape une recherche, elle porte sur tous les rendez-vous (toutes dates, tous statuts).
const searching = computed(() => Boolean(queryValue(route.query.q).trim()))
const page = computed(() => Math.max(1, Number(queryValue(route.query.page)) || 1))

const result = ref<Paginated<AdminReservation> | null>(null)
const pendingCount = ref(0)
const loading = ref(true)
const errorMessage = ref('')
const busyId = ref<number | null>(null)

function previousDay(iso: string): string {
  const date = isoToDate(iso)
  date.setDate(date.getDate() - 1)
  return dateToIso(date)
}

function buildQuery(): ReservationListQuery {
  const today = todayIso()
  const text = queryValue(route.query.q).trim()
  const query: ReservationListQuery = {
    search: text || undefined,
    page: page.value,
    per_page: PER_PAGE
  }

  if (text) {
    query.order = 'desc'
  } else if (view.value === 'today') {
    query.from = today
    query.to = today
    query.order = 'asc'
  } else if (view.value === 'upcoming') {
    query.from = today
    query.order = 'asc'
  } else if (view.value === 'past') {
    query.to = previousDay(today)
    query.order = 'desc'
  } else {
    // À confirmer : les demandes en attente, les plus proches d'abord.
    query.status = 'pending'
    query.order = 'asc'
  }

  // Équipe : toujours le jour en cours, même avec une recherche.
  if (!isAdmin.value) {
    query.from = today
    query.to = today
  }

  return query
}

async function load() {
  loading.value = true
  errorMessage.value = ''

  try {
    result.value = await reservations.list(buildQuery())
  } catch (error) {
    errorMessage.value = errorText(error)
  } finally {
    loading.value = false
  }
}

async function loadPending() {
  try {
    const today = todayIso()
    pendingCount.value = (await reservations.list({
      status: 'pending',
      per_page: 1,
      ...(isAdmin.value ? {} : { from: today, to: today })
    })).meta.total
  } catch {
    // Le compteur est un confort : s'il échoue, la liste reste utilisable.
    pendingCount.value = 0
  }
}

function pushQuery(changes: Record<string, string>) {
  const query: Record<string, string> = {}

  for (const [key, value] of Object.entries({ ...route.query, ...changes })) {
    if (typeof value === 'string' && value) query[key] = value
  }

  router.replace({ query })
}

function setView(value: View) {
  pushQuery({
    periode: value === 'today' || value === 'past' ? value : '',
    statut: value === 'pending' ? 'pending' : '',
    q: '',
    page: ''
  })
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

onMounted(() => {
  loadPending()
})

const hasFilter = computed(() => Boolean(search.value.trim()))

/* ---------- Affichage ---------- */

function whenOf(item: AdminReservation) {
  return splitScheduledAt(item.scheduled_at) ?? { date: '', time: '' }
}

function dayLabel(date: string): string {
  const today = todayIso()
  if (date === today) return 'Aujourd’hui'

  const tomorrow = isoToDate(today)
  tomorrow.setDate(tomorrow.getDate() + 1)
  if (date === dateToIso(tomorrow)) return 'Demain'

  return formatShortDate(date)
}

const emptyText = computed(() => {
  if (hasFilter.value) {
    return isAdmin.value
      ? 'Aucun rendez-vous ne correspond à cette recherche. Essayez d’autres mots.'
      : 'Aucun rendez-vous d’aujourd’hui ne correspond à cette recherche. Essayez d’autres mots.'
  }
  if (view.value === 'today') return 'Aucun rendez-vous n’est prévu aujourd’hui.'
  if (view.value === 'pending') return isAdmin.value ? 'Aucune demande à confirmer. Tout est à jour.' : 'Aucune demande à confirmer aujourd’hui. Tout est à jour.'
  if (view.value === 'past') return 'Aucun rendez-vous passé.'
  return 'Aucun rendez-vous à venir pour le moment.'
})

/* ---------- Actions rapides ---------- */

function focusRow(id: number) {
  const target = document.querySelector<HTMLElement>(`[data-open="${id}"]`)
    ?? document.querySelector<HTMLElement>('.ad-table [data-open]')
    ?? document.getElementById('ad-res-title')
  target?.focus()
}

async function changeStatus(item: AdminReservation, next: ReservationStatus, message: string) {
  busyId.value = item.id
  errorMessage.value = ''

  try {
    await reservations.update(item.id, { status: next })
    notice.value = message
    await Promise.all([load(), loadPending()])
    busyId.value = null
    await nextTick()
    focusRow(item.id)
  } catch (error) {
    errorMessage.value = errorText(error)
  } finally {
    busyId.value = null
  }
}

const confirmTarget = ref<AdminReservation | null>(null)
const keepButton = ref<HTMLButtonElement | null>(null)
let lastTrigger: HTMLElement | null = null

async function askCancel(item: AdminReservation, event: Event) {
  lastTrigger = event.currentTarget as HTMLElement
  confirmTarget.value = item
  await nextTick()
  keepButton.value?.focus()
}

function closeCancel() {
  confirmTarget.value = null
  lastTrigger?.focus()
}

async function confirmCancel() {
  const item = confirmTarget.value
  if (!item) return

  confirmTarget.value = null
  await changeStatus(item, 'cancelled', `Le rendez-vous de ${item.nom} est annulé.`)
}

function closeOnEscape(event: KeyboardEvent) {
  if (event.key === 'Escape' && confirmTarget.value) closeCancel()
}

onMounted(() => window.addEventListener('keydown', closeOnEscape))
onBeforeUnmount(() => {
  window.removeEventListener('keydown', closeOnEscape)
  clearTimeout(searchTimer)
})
</script>

<template>
  <div>
    <header class="ad-head">
      <div>
        <p class="ad-eyebrow">Au quotidien</p>
        <h1 id="ad-res-title" class="ad-title" tabindex="-1">Vos <em>rendez-vous.</em></h1>
        <p class="ad-lead">Confirmez les demandes du site et suivez la journée. Un client appelle ? Utilisez « Ajouter un rendez-vous ».</p>
      </div>

      <NuxtLink :to="adminPath('/rendez-vous/nouveau')" class="ad-btn ad-btn-primary" title="Pour un client qui appelle, écrit sur WhatsApp ou passe au salon">
        <AdminIcon name="plus" :size="18" />
        Ajouter un rendez-vous
      </NuxtLink>
    </header>

    <p v-if="notice" class="ad-alert ad-alert-ok" role="status">{{ notice }}</p>
    <p v-if="errorMessage" class="ad-alert ad-alert-error" role="alert">{{ errorMessage }}</p>

    <section class="ad-card" aria-label="Liste des rendez-vous">
      <div class="ad-filters">
        <div class="ad-chips" role="group" aria-label="Quels rendez-vous afficher">
          <button
            v-for="item in views"
            :key="item.id"
            type="button"
            class="ad-chip"
            :class="{ 'is-active': !searching && view === item.id }"
            :aria-pressed="!searching && view === item.id"
            @click="setView(item.id)"
          >
            {{ item.label }}<template v-if="item.id === 'pending' && pendingCount > 0"> ({{ pendingCount }})</template>
          </button>
        </div>

        <div class="ad-toolbar">
          <div class="ad-search">
            <AdminIcon name="search" :size="18" />
            <input
              v-model="search"
              type="search"
              class="ad-input"
              placeholder="Nom, téléphone ou soin"
              aria-label="Rechercher un nom, un numéro ou un soin"
            >
          </div>
        </div>

        <p v-if="searching && isAdmin" class="ad-hint" role="status">Recherche dans tous les rendez-vous.</p>
        <p v-else-if="!isAdmin" class="ad-hint">{{ STAFF_TODAY_ONLY_MESSAGE }}</p>
      </div>

      <p v-if="loading && !result" class="ad-loading">Chargement des rendez-vous…</p>

      <div v-else-if="result && result.data.length === 0" class="ad-empty">
        <h2>Aucun rendez-vous à afficher.</h2>
        <p>{{ emptyText }}</p>
        <NuxtLink v-if="!hasFilter" :to="adminPath('/rendez-vous/nouveau')" class="ad-btn ad-btn-primary">
          <AdminIcon name="plus" :size="18" />
          Ajouter un rendez-vous
        </NuxtLink>
      </div>

      <template v-else-if="result">
        <div class="ad-table-wrap">
          <table class="ad-table">
            <thead>
              <tr>
                <th scope="col">Date et heure</th>
                <th scope="col">Client</th>
                <th scope="col">Soin</th>
                <th scope="col">Statut</th>
                <th scope="col" class="ad-right">Actions</th>
              </tr>
            </thead>

            <tbody>
              <tr v-for="item in result.data" :key="item.id" :class="{ 'ad-row-past': isPastReservation(item.scheduled_at) }">
                <td data-label="Date et heure" class="ad-when ad-two">
                  <strong>{{ formatClock(whenOf(item).time) }}</strong>
                  <small>{{ dayLabel(whenOf(item).date) }}</small>
                </td>

                <td data-label="Client" class="ad-cell-full ad-two">
                  <strong>{{ item.nom }}</strong>
                  <small>
                    <a v-if="callLink(item.tel)" :href="callLink(item.tel)" :aria-label="`Appeler ${item.nom}`">{{ item.tel }}</a>
                    <template v-else>{{ item.tel || '—' }}</template>
                  </small>
                </td>

                <td data-label="Soin" class="ad-two">
                  <strong>{{ item.service_name }}</strong>
                  <small v-if="hasPrice(item.total_price)">{{ formatReservationPrice(item.total_price) }}</small>
                  <small v-if="item.staff_name">{{ item.staff_name }}</small>
                </td>

                <td data-label="Statut">
                  <span class="ad-badge" :class="`ad-badge-${reservationStatusInfo(item.status).badge}`">
                    {{ reservationStatusInfo(item.status).label }}
                  </span>
                </td>

                <td class="ad-cell-full ad-right">
                  <div class="ad-actions ad-actions-wrap">
                    <template v-if="item.status === 'pending'">
                      <button
                        type="button"
                        class="ad-btn ad-btn-primary ad-btn-sm"
                        :disabled="busyId !== null"
                        :aria-label="`Confirmer le rendez-vous de ${item.nom}`"
                        @click="changeStatus(item, 'confirmed', `Le rendez-vous de ${item.nom} est confirmé.`)"
                      >
                        <AdminIcon name="check" :size="16" />
                        Confirmer
                      </button>
                      <button
                        type="button"
                        class="ad-btn ad-btn-secondary ad-btn-sm"
                        :disabled="busyId !== null"
                        :aria-label="`Refuser le rendez-vous de ${item.nom}`"
                        @click="askCancel(item, $event)"
                      >
                        Refuser
                      </button>
                    </template>

                    <template v-else-if="item.status === 'confirmed' && isPastReservation(item.scheduled_at)">
                      <button
                        type="button"
                        class="ad-btn ad-btn-secondary ad-btn-sm"
                        :disabled="busyId !== null"
                        :aria-label="`Marquer le rendez-vous de ${item.nom} comme terminé`"
                        @click="changeStatus(item, 'completed', `Le rendez-vous de ${item.nom} est marqué terminé.`)"
                      >
                        <AdminIcon name="check" :size="16" />
                        Terminé
                      </button>
                      <button
                        type="button"
                        class="ad-btn ad-btn-secondary ad-btn-sm"
                        :disabled="busyId !== null"
                        :aria-label="`Marquer ${item.nom} comme absente`"
                        @click="changeStatus(item, 'no_show', `${item.nom} est marquée absente.`)"
                      >
                        Absence
                      </button>
                    </template>

                    <NuxtLink
                      :to="adminPath(`/rendez-vous/${item.id}`)"
                      class="ad-btn ad-btn-secondary ad-btn-sm"
                      :data-open="item.id"
                      :aria-label="`Ouvrir le rendez-vous de ${item.nom}`"
                    >
                      Ouvrir
                    </NuxtLink>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="ad-pager">
          <span>
            Page {{ result.meta.current_page }} sur {{ result.meta.last_page }}
            · {{ result.meta.total }} rendez-vous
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

    <div v-if="confirmTarget" class="ad-modal-back" @click.self="closeCancel">
      <div class="ad-modal" role="dialog" aria-modal="true" aria-labelledby="ad-cancel-title">
        <h2 id="ad-cancel-title">Refuser ce rendez-vous ?</h2>
        <p>
          Le rendez-vous de {{ confirmTarget.nom }} ({{ dayLabel(whenOf(confirmTarget).date).toLowerCase() }} à
          {{ formatClock(whenOf(confirmTarget).time) }}, {{ confirmTarget.service_name }}) sera marqué « Annulé ».
          Pensez à prévenir le client par téléphone ou WhatsApp.
        </p>
        <div class="ad-modal-actions">
          <button ref="keepButton" type="button" class="ad-btn ad-btn-secondary" @click="closeCancel">Garder le rendez-vous</button>
          <button type="button" class="ad-btn ad-btn-danger" @click="confirmCancel">Refuser la demande</button>
        </div>
      </div>
    </div>
  </div>
</template>

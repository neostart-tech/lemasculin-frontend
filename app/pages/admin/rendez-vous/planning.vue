<script setup lang="ts">
import { useAdminApi } from '~/services/admin-api'
import type { AdminReservation, AdminUser, OpeningDay } from '~/types/admin'
import { shiftDays, blockStyle, gridHours, HOUR_HEIGHT, blockSize, mondayOf, occupiesTime, packLanes, toPlanEvent } from '~/utils/planning'
import type { PlacedEvent, PlanEvent } from '~/utils/planning'
import { minutesToTime } from '~/utils/openingHours'

definePageMeta({ layout: 'admin' })
useSeoMeta({ title: 'Planning' })

type Mode = 'week' | 'day'

const route = useRoute()
const router = useRouter()
const { user } = useAuth()
const { reservations, users, availability } = useAdminApi()
const { services: catalog } = useServiceCatalog()

// L'équipe ne voit que la journée en cours : ni autre jour, ni semaine. La vraie protection reste côté API.
const isAdmin = computed(() => user.value?.role === 'admin')

function queryValue(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

const today = todayIso()
const mode = computed<Mode>(() => (isAdmin.value && queryValue(route.query.vue) !== 'jour' ? 'week' : 'day'))
const anchor = computed(() => {
  const value = queryValue(route.query.date)
  return isAdmin.value && isValidIsoDate(value) ? value : today
})

function go(next: { vue?: Mode; date?: string }) {
  router.replace({
    query: {
      ...route.query,
      vue: (next.vue ?? mode.value) === 'day' ? 'jour' : undefined,
      date: (next.date ?? anchor.value) === today ? undefined : (next.date ?? anchor.value)
    }
  })
}

/* ---------- Jours affichés ---------- */

const range = computed(() => {
  if (mode.value === 'day') return { from: anchor.value, to: anchor.value, days: [anchor.value] }
  const monday = mondayOf(anchor.value)
  return { from: monday, to: shiftDays(monday, 6), days: Array.from({ length: 7 }, (_, index) => shiftDays(monday, index)) }
})

const rangeLabel = computed(() => {
  const long = (iso: string, withYear = false) => new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', ...(withYear ? { year: 'numeric' } : {}) }).format(isoToDate(iso))
  if (mode.value === 'day') return new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(isoToDate(anchor.value))
  return `${long(range.value.from)} – ${long(range.value.to, true)}`
})

function step(direction: -1 | 1) {
  go({ date: shiftDays(anchor.value, direction * (mode.value === 'week' ? 7 : 1)) })
}

/* ---------- Données ---------- */

const loading = ref(true)
const errorMessage = ref('')
const items = ref<AdminReservation[]>([])
const staffList = ref<AdminUser[]>([])
const week = ref<OpeningDay[]>([])
const showCancelled = ref(false)

const durationOf = (serviceId: number | null) => catalog.value.find(service => service.id === serviceId)?.durationMinutes ?? null

async function load() {
  loading.value = true
  errorMessage.value = ''
  try {
    // L'API pagine : on lit jusqu'à 5 pages de 100, largement assez pour une semaine.
    const all: AdminReservation[] = []
    for (let page = 1; page <= 5; page += 1) {
      const result = await reservations.list({ from: range.value.from, to: range.value.to, order: 'asc', page, per_page: 100 })
      all.push(...result.data)
      if (result.meta.current_page >= result.meta.last_page) break
    }
    items.value = all
  } catch (error) {
    errorMessage.value = errorText(error)
    items.value = []
  } finally {
    loading.value = false
  }
}

onMounted(async () => {
  // La liste de l'équipe sert à montrer une colonne par coiffeur, même sans rendez-vous. Elle est réservée au gérant.
  if (isAdmin.value) {
    try { staffList.value = sortUsers(await users.list()) } catch { staffList.value = [] }
  }
  try { week.value = await availability.getOpeningHours() } catch { week.value = [] }
})

watch(() => [range.value.from, range.value.to], load, { immediate: true })

/* ---------- Blocs du planning ---------- */

const events = computed<PlanEvent[]>(() => items.value
  .map(item => toPlanEvent(item, durationOf))
  .filter((event): event is PlanEvent => event !== null)
  .filter(event => showCancelled.value || occupiesTime(event.status)))

const hiddenCount = computed(() => items.value.length - items.value.filter(item => occupiesTime(item.status)).length)

// Heures de la grille : celles d'ouverture du salon si on les connaît, élargies pour ne jamais couper un rendez-vous.
const openingSpan = computed(() => {
  const ranges = week.value.filter(day => day.is_open).flatMap(day => day.ranges)
  if (!ranges.length) return { from: 8 * 60, to: 19 * 60 }
  return {
    from: Math.min(...ranges.map(item => timeToMinutes(item.start))),
    to: Math.max(...ranges.map(item => timeToMinutes(item.end)))
  }
})
const hours = computed(() => gridHours(events.value, openingSpan.value.from, openingSpan.value.to))
const hourLabels = computed(() => {
  const labels: number[] = []
  for (let minute = hours.value.start; minute < hours.value.end; minute += 60) labels.push(minute)
  return labels
})
const gridHeight = computed(() => `${((hours.value.end - hours.value.start) / 60) * HOUR_HEIGHT}px`)

type Column = { key: string; label: string; sub: string; date: string; staffId: number | null | undefined; today: boolean; closed: boolean; placed: PlacedEvent[] }

const isClosed = (iso: string) => {
  if (!week.value.length) return false
  const weekday = isoToDate(iso).getDay()
  const day = week.value.find(item => item.day_of_week === weekday)
  return Boolean(day && !day.is_open)
}

// Semaine : une colonne par jour. Jour : une colonne par coiffeur (+ « Non affecté » s'il y a des rendez-vous sans personne).
const columns = computed<Column[]>(() => {
  if (mode.value === 'week') {
    return range.value.days.map((iso) => {
      const date = isoToDate(iso)
      return {
        key: iso,
        label: new Intl.DateTimeFormat('fr-FR', { weekday: 'short' }).format(date),
        sub: new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' }).format(date),
        date: iso,
        staffId: undefined,
        today: iso === today,
        closed: isClosed(iso),
        placed: packLanes(events.value.filter(event => event.date === iso))
      }
    })
  }

  const people = new Map<number, string>()
  for (const member of staffList.value) people.set(member.id, member.name)
  for (const event of events.value) if (event.staffId && !people.has(event.staffId)) people.set(event.staffId, event.staffName || 'Coiffeur')

  const result: Column[] = [...people.entries()].map(([id, name]) => ({
    key: `staff-${id}`,
    label: name,
    sub: `${events.value.filter(event => event.staffId === id).length} rendez-vous`,
    date: anchor.value,
    staffId: id,
    today: anchor.value === today,
    closed: isClosed(anchor.value),
    placed: packLanes(events.value.filter(event => event.staffId === id))
  }))

  const loose = events.value.filter(event => !event.staffId)
  if (loose.length || result.length === 0) {
    result.push({
      key: 'staff-none',
      label: 'Non affecté',
      sub: `${loose.length} rendez-vous`,
      date: anchor.value,
      staffId: null,
      today: anchor.value === today,
      closed: isClosed(anchor.value),
      placed: packLanes(loose)
    })
  }
  return result
})

const totals = computed(() => {
  const active = items.value.filter(item => occupiesTime(item.status))
  return { count: active.length, pending: active.filter(item => item.status === 'pending').length }
})

/* ---------- Ligne « maintenant » ---------- */

const nowMinutes = ref(0)
let clock: ReturnType<typeof setInterval> | undefined
function tick() {
  const now = new Date()
  nowMinutes.value = now.getHours() * 60 + now.getMinutes()
}
onMounted(() => { tick(); clock = setInterval(tick, 60_000) })
onBeforeUnmount(() => clearInterval(clock))
const nowTop = computed(() => {
  if (nowMinutes.value < hours.value.start || nowMinutes.value > hours.value.end) return null
  return `${((nowMinutes.value - hours.value.start) / 60) * HOUR_HEIGHT}px`
})

/* ---------- Affichage téléphone : liste du jour ---------- */

const listDay = ref(today)
watch(range, (value) => { if (!value.days.includes(listDay.value)) listDay.value = value.days.includes(today) ? today : value.days[0]! }, { immediate: true })
const listEvents = computed(() => events.value.filter(event => event.date === listDay.value).sort((a, b) => a.start - b.start))
const dayChip = (iso: string) => ({
  weekday: new Intl.DateTimeFormat('fr-FR', { weekday: 'short' }).format(isoToDate(iso)),
  day: new Intl.DateTimeFormat('fr-FR', { day: 'numeric' }).format(isoToDate(iso)),
  count: events.value.filter(event => event.date === iso).length
})

/* ---------- Libellés ---------- */

function statusLabel(status: string): string {
  return RESERVATION_STATUSES.find(item => item.id === status)?.label ?? status
}
const timeRange = (event: PlanEvent) => `${minutesToTime(event.start)} – ${minutesToTime(event.end)}`
function newLink(column: Column, minute: number) {
  return { path: adminPath('/rendez-vous/nouveau'), query: { date: column.date, heure: minutesToTime(minute), ...(column.staffId ? { staff: String(column.staffId) } : {}) } }
}
</script>

<template>
  <div>
    <header class="ad-head">
      <div>
        <p class="ad-eyebrow">Au quotidien</p>
        <h1 class="ad-title" tabindex="-1">Votre <em>planning.</em></h1>
        <p class="ad-lead">Les rendez-vous {{ mode === 'week' ? 'de la semaine' : 'du jour' }}. Un client appelle ? Cliquez une case vide pour l’ajouter.</p>
      </div>

      <NuxtLink :to="adminPath('/rendez-vous/nouveau')" class="ad-btn ad-btn-primary" title="Pour un client qui appelle, écrit sur WhatsApp ou passe au salon">
        <AdminIcon name="plus" :size="18" />
        Ajouter un rendez-vous
      </NuxtLink>
    </header>

    <p v-if="errorMessage" class="ad-alert ad-alert-error" role="alert">{{ errorMessage }}</p>

    <section class="ad-card ad-card-pad pl-card" aria-label="Planning des rendez-vous">
      <div class="pl-bar">
        <div v-if="isAdmin" class="ad-chips" role="group" aria-label="Affichage">
          <button type="button" class="ad-chip" :class="{ 'is-active': mode === 'week' }" :aria-pressed="mode === 'week'" @click="go({ vue: 'week' })">Semaine</button>
          <button type="button" class="ad-chip" :class="{ 'is-active': mode === 'day' }" :aria-pressed="mode === 'day'" @click="go({ vue: 'day' })">Jour</button>
        </div>

        <div v-if="isAdmin" class="pl-nav">
          <button type="button" class="ad-btn ad-btn-secondary pl-arrow" aria-label="Période précédente" @click="step(-1)">←</button>
          <button type="button" class="ad-btn ad-btn-secondary" :disabled="anchor === today && mode === 'day'" @click="go({ date: today })">Aujourd’hui</button>
          <button type="button" class="ad-btn ad-btn-secondary pl-arrow" aria-label="Période suivante" @click="step(1)">→</button>
        </div>

        <p class="pl-range" aria-live="polite">{{ rangeLabel }}</p>
        <p class="pl-total">
          {{ totals.count }} rendez-vous<template v-if="totals.pending > 0"> · {{ totals.pending }} à confirmer</template>
        </p>
      </div>

      <div class="pl-legend" aria-label="Légende">
        <span class="pl-key is-pending">En attente</span>
        <span class="pl-key is-confirmed">Confirmé</span>
        <span class="pl-key is-completed">Terminé</span>
        <label v-if="hiddenCount > 0" class="pl-toggle">
          <input v-model="showCancelled" type="checkbox"> Afficher aussi les annulés ({{ hiddenCount }})
        </label>
      </div>

      <p v-if="!isAdmin" class="ad-hint">{{ STAFF_TODAY_ONLY_MESSAGE }}</p>
      <p v-if="loading" class="ad-hint" role="status">Chargement du planning…</p>

      <!-- Grande largeur : la grille -->
      <div v-else class="pl-scroll">
        <div class="pl-grid" :style="{ '--cols': columns.length, '--grid-h': gridHeight, '--hour-h': `${HOUR_HEIGHT}px` }">
          <div class="pl-corner" aria-hidden="true" />
          <div v-for="column in columns" :key="column.key" class="pl-colhead" :class="{ 'is-today': column.today && mode === 'week', 'is-closed': column.closed, 'is-weekday': mode === 'week' }">
            <strong>{{ column.label }}</strong>
            <span>{{ column.closed ? 'Fermé' : column.sub }}</span>
          </div>

          <div class="pl-times" :style="{ height: gridHeight }" aria-hidden="true">
            <span v-for="minute in hourLabels" :key="minute">{{ minutesToTime(minute) }}</span>
          </div>

          <div
            v-for="column in columns"
            :key="column.key"
            class="pl-col"
            :class="{ 'is-closed': column.closed, 'is-today': column.today }"
            :style="{ height: gridHeight }"
            role="list"
            :aria-label="`${column.label}, ${column.sub}`"
          >
            <NuxtLink
              v-for="minute in hourLabels"
              :key="minute"
              :to="newLink(column, minute)"
              class="pl-cell"
              :style="{ top: `${((minute - hours.start) / 60) * HOUR_HEIGHT}px` }"
              :aria-label="`Ajouter un rendez-vous, ${column.label}, ${minutesToTime(minute)}`"
              tabindex="-1"
            />

            <NuxtLink
              v-for="event in column.placed"
              :key="event.id"
              :to="adminPath(`/rendez-vous/${event.id}`)"
              class="pl-ev"
              :class="[`is-${event.status}`, `is-${blockSize(event)}`]"
              :style="blockStyle(event, hours.start)"
              role="listitem"
              :title="`${timeRange(event)} · ${event.nom} · ${event.service}${event.staffName ? ' · ' + event.staffName : ''} · ${statusLabel(event.status)}`"
            >
              <strong class="pl-ev-name">{{ event.nom }}</strong>
              <span class="pl-ev-sub"><span class="pl-ev-time">{{ minutesToTime(event.start) }}</span><span class="pl-ev-service">&nbsp;·&nbsp;{{ event.service }}</span></span>
              <span v-if="mode === 'week' && event.staffName" class="pl-ev-staff">{{ event.staffName }}</span>
              <span class="pl-ev-status">{{ statusLabel(event.status) }}</span>
            </NuxtLink>

            <span v-if="column.today && nowTop" class="pl-now" :style="{ top: nowTop }" aria-hidden="true" />
          </div>
        </div>

        <p v-if="!events.length" class="pl-empty">Aucun rendez-vous sur cette période.</p>
      </div>

      <!-- Petite largeur (téléphone) : le jour choisi, sous forme de liste -->
      <div class="pl-list">
        <div v-if="mode === 'week'" class="pl-days" role="group" aria-label="Choisir un jour">
          <button
            v-for="iso in range.days"
            :key="iso"
            type="button"
            :class="{ active: listDay === iso, today: iso === today }"
            :aria-pressed="listDay === iso"
            @click="listDay = iso"
          >
            <span>{{ dayChip(iso).weekday }}</span>
            <strong>{{ dayChip(iso).day }}</strong>
            <small>{{ dayChip(iso).count }}</small>
          </button>
        </div>

        <ul v-if="listEvents.length" class="pl-items">
          <li v-for="event in listEvents" :key="event.id">
            <NuxtLink :to="adminPath(`/rendez-vous/${event.id}`)" class="pl-item" :class="`is-${event.status}`">
              <span class="pl-item-time">{{ minutesToTime(event.start) }}<small>{{ minutesToTime(event.end) }}</small></span>
              <span class="pl-item-main">
                <strong>{{ event.nom }}</strong>
                <span>{{ event.service }}<template v-if="event.staffName"> · {{ event.staffName }}</template></span>
              </span>
              <span class="pl-item-status">{{ statusLabel(event.status) }}</span>
            </NuxtLink>
          </li>
        </ul>
        <p v-else class="pl-empty">Aucun rendez-vous ce jour-là.</p>
      </div>
    </section>
  </div>
</template>

<style scoped>
.pl-card { container-type: inline-size; display: grid; gap: 16px; }

/* Barre du haut */
.pl-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 12px 18px; }
.pl-nav { display: flex; gap: 8px; }
.pl-arrow { min-width: 44px; padding: 0; }
.pl-range { margin: 0; font-family: var(--font-display); font-size: 1.3rem; }
.pl-range::first-letter { text-transform: uppercase; }
.pl-total { margin: 0 0 0 auto; color: var(--ad-muted); font-size: .95rem; }

.pl-legend { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 16px; font-size: .9rem; }
.pl-key { display: inline-flex; align-items: center; gap: 8px; color: var(--ad-muted); }
.pl-key::before { width: 14px; height: 14px; border-radius: 4px; content: ''; }
.pl-key.is-pending::before { border: 1.5px dashed var(--ad-warn-text); background: var(--ad-warn-bg); }
.pl-key.is-confirmed::before { border-left: 4px solid var(--ad-ok-text); background: var(--ad-ok-bg); }
.pl-key.is-completed::before { background: var(--ad-off-bg); }
.pl-toggle { display: inline-flex; align-items: center; gap: 8px; margin-left: auto; cursor: pointer; color: var(--ad-muted); }
.pl-toggle input { width: 18px; height: 18px; accent-color: var(--ad-primary); }

/* Grille : une colonne d'heures + une colonne par jour (ou par coiffeur) */
.pl-scroll { overflow-x: auto; border: 1px solid var(--ad-line); border-radius: 16px; background: var(--ad-surface); }
.pl-grid {
  display: grid;
  min-width: calc(56px + var(--cols) * 112px);
  grid-template-columns: 56px repeat(var(--cols), minmax(0, 1fr));
}
.pl-corner, .pl-colhead { border-bottom: 1px solid var(--ad-line); background: var(--ad-surface-2); }
.pl-colhead { display: grid; gap: 2px; justify-items: center; padding: 10px 6px; border-left: 1px solid var(--ad-line); text-align: center; }
.pl-colhead strong { overflow: hidden; max-width: 100%; font-size: .95rem; text-overflow: ellipsis; white-space: nowrap; }
.pl-colhead.is-weekday strong { text-transform: capitalize; }
.pl-colhead span { color: var(--ad-muted); font-size: .82rem; }
.pl-colhead.is-today { background: var(--ad-primary); color: var(--ad-on-primary); }
.pl-colhead.is-today span { color: inherit; opacity: .9; }
.pl-colhead.is-closed span { font-style: italic; }

.pl-times { position: relative; display: grid; grid-auto-rows: var(--hour-h); }
.pl-times span { padding: 0 8px 0 0; color: var(--ad-muted); font-size: .8rem; text-align: right; transform: translateY(-.6em); }
.pl-times span:first-child { transform: none; }

.pl-col {
  position: relative;
  border-left: 1px solid var(--ad-line);
  background-image: repeating-linear-gradient(to bottom, transparent 0, transparent calc(var(--hour-h) - 1px), var(--ad-line) calc(var(--hour-h) - 1px), var(--ad-line) var(--hour-h));
}
.pl-col.is-closed { background-color: var(--ad-surface-2); }
.pl-col.is-today { background-color: rgba(194, 140, 101, .06); }

/* Case vide cliquable : crée un rendez-vous à cette heure */
.pl-cell { position: absolute; right: 0; left: 0; height: var(--hour-h); }
.pl-cell:hover { background: var(--ad-hover-row); }

.pl-ev {
  position: absolute;
  z-index: 1;
  display: grid;
  align-content: start;
  gap: 0;
  overflow: hidden;
  border-radius: 8px;
  padding: 4px 8px;
  color: var(--ad-text);
  font-size: .8rem;
  line-height: 1.3;
  text-decoration: none;
}
.pl-ev:focus-visible { outline: 3px solid var(--ad-focus); outline-offset: 1px; }
.pl-ev-sub { display: flex; min-width: 0; }
.pl-ev-time { flex: none; color: var(--ad-muted); font-size: .76rem; font-weight: 600; }
.pl-ev-name { overflow: hidden; font-size: .88rem; text-overflow: ellipsis; white-space: nowrap; }
.pl-ev.is-compact { padding-block: 3px; }
.pl-ev.is-compact .pl-ev-service, .pl-ev.is-compact .pl-ev-staff, .pl-ev.is-compact .pl-ev-status { display: none; }
.pl-ev.is-short .pl-ev-staff { display: none; }
.pl-ev-service, .pl-ev-staff { overflow: hidden; color: var(--ad-muted); text-overflow: ellipsis; white-space: nowrap; }
.pl-ev-status { overflow: hidden; margin-top: 2px; font-size: .72rem; font-weight: 700; letter-spacing: .04em; text-transform: uppercase; }

.pl-ev.is-pending { border: 1.5px dashed var(--ad-warn-text); background: var(--ad-warn-bg); color: var(--ad-warn-text); }
.pl-ev.is-pending .pl-ev-time, .pl-ev.is-pending .pl-ev-service, .pl-ev.is-pending .pl-ev-staff { color: inherit; }
.pl-ev.is-confirmed { border-left: 4px solid var(--ad-ok-text); background: var(--ad-ok-bg); color: var(--ad-ok-text); }
.pl-ev.is-confirmed .pl-ev-time, .pl-ev.is-confirmed .pl-ev-service, .pl-ev.is-confirmed .pl-ev-staff { color: inherit; }
.pl-ev.is-completed { background: var(--ad-off-bg); color: var(--ad-off-text); }
.pl-ev.is-completed .pl-ev-time, .pl-ev.is-completed .pl-ev-service, .pl-ev.is-completed .pl-ev-staff { color: inherit; }
.pl-ev.is-cancelled, .pl-ev.is-no_show { border: 1px solid var(--ad-error-text); background: var(--ad-error-bg); color: var(--ad-error-text); text-decoration: line-through; opacity: .85; }
.pl-ev.is-cancelled .pl-ev-time, .pl-ev.is-no_show .pl-ev-time { color: inherit; }
.pl-ev:hover { box-shadow: 0 6px 18px rgba(26, 18, 8, .18); }

.pl-now { position: absolute; z-index: 2; right: 0; left: 0; height: 2px; background: var(--ad-primary); pointer-events: none; }
.pl-now::before { position: absolute; top: -4px; left: -4px; width: 10px; height: 10px; border-radius: 50%; background: var(--ad-primary); content: ''; }

.pl-empty { margin: 0; padding: 18px; color: var(--ad-muted); text-align: center; }

/* Téléphone : la grille laisse la place à la liste du jour */
.pl-list { display: none; }
@container (max-width: 759px) {
  .pl-scroll { display: none; }
  .pl-list { display: grid; gap: 14px; }
  .pl-total { margin-left: 0; }
  .pl-toggle { margin-left: 0; }
}
.pl-days { display: grid; gap: 6px; grid-template-columns: repeat(7, minmax(0, 1fr)); }
.pl-days button {
  display: grid;
  min-width: 0;
  min-height: 64px;
  justify-items: center;
  gap: 0;
  border: 1px solid var(--ad-line-strong);
  border-radius: 12px;
  background: var(--ad-surface);
  color: var(--ad-text);
  cursor: pointer;
  font: inherit;
  padding: 6px 2px;
}
.pl-days button span { font-size: .7rem; text-transform: capitalize; }
.pl-days button strong { font-family: var(--font-display); font-size: 1.15rem; }
.pl-days button small { color: var(--ad-muted); font-size: .7rem; }
.pl-days button.today { border-color: var(--ad-primary); }
.pl-days button.active { border-color: var(--ad-chip-on-bg); background: var(--ad-chip-on-bg); color: var(--ad-chip-on-text); }
.pl-days button.active small { color: inherit; }
.pl-days button:focus-visible { outline: 3px solid var(--ad-focus); outline-offset: 2px; }

.pl-items { display: grid; gap: 8px; margin: 0; padding: 0; list-style: none; }
.pl-item {
  display: grid;
  align-items: center;
  gap: 4px 14px;
  grid-template-columns: 64px minmax(0, 1fr) auto;
  border-radius: 14px;
  background: var(--ad-surface-2);
  padding: 12px 14px;
  color: var(--ad-text);
  text-decoration: none;
}
.pl-item.is-pending { border: 1.5px dashed var(--ad-warn-text); background: var(--ad-warn-bg); }
.pl-item.is-confirmed { border-left: 4px solid var(--ad-ok-text); background: var(--ad-ok-bg); }
.pl-item:focus-visible { outline: 3px solid var(--ad-focus); outline-offset: 2px; }
.pl-item-time { display: grid; font-family: var(--font-display); font-size: 1.1rem; }
.pl-item-time small { color: var(--ad-muted); font-family: var(--font-ui); font-size: .78rem; }
.pl-item-main { display: grid; min-width: 0; }
.pl-item-main span { overflow: hidden; color: var(--ad-muted); font-size: .88rem; text-overflow: ellipsis; white-space: nowrap; }
.pl-item-status { font-size: .74rem; font-weight: 700; letter-spacing: .04em; text-transform: uppercase; }
</style>

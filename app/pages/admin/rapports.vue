<script setup lang="ts">
import { useAdminApi } from '~/services/admin-api'
import type { AdminReport, ReportStaff } from '~/types/admin'
import type { ChartBucket, ReportPeriodKind, Trend } from '~/utils/reports'

definePageMeta({ layout: 'admin' })
useSeoMeta({ title: 'Rapports' })

const route = useRoute()
const router = useRouter()
const { user } = useAuth()
const { reports, clients, users } = useAdminApi()

// Les chiffres du salon sont réservés au gérant. La vraie protection est côté serveur (403).
const isAdmin = computed(() => user.value?.role === 'admin')

const today = todayIso()

function queryValue(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

/* ---------- Période choisie (dans l'adresse de la page, pour pouvoir la partager et revenir en arrière) ---------- */

const kind = computed<ReportPeriodKind>(() => {
  const value = queryValue(route.query.periode)
  return REPORT_PERIODS.some(entry => entry.id === value) ? (value as ReportPeriodKind) : 'mois'
})

const customFrom = computed(() => queryValue(route.query.du))
const customTo = computed(() => queryValue(route.query.au))
const customError = computed(() => {
  if (kind.value !== 'libre') return ''
  if (!isValidIsoDate(customFrom.value) || !isValidIsoDate(customTo.value)) return 'Choisissez deux dates.'
  if (customFrom.value > customTo.value) return 'La date de fin doit venir après la date de début.'
  return ''
})

const range = computed(() => {
  if (kind.value === 'libre') {
    return customError.value ? { from: `${today.slice(0, 8)}01`, to: today } : { from: customFrom.value, to: customTo.value }
  }

  const anchor = queryValue(route.query.date)
  return periodRange(kind.value, isValidIsoDate(anchor) ? anchor : today)
})

const comparison = computed(() => comparisonRanges(kind.value, range.value, today))
const title = computed(() => periodTitle(kind.value, range.value))
const subtitle = computed(() => periodSubtitle(kind.value, range.value))
const isCurrent = computed(() => range.value.from <= today && today <= range.value.to)
const canGoNext = computed(() => shiftRange(kind.value, range.value, 1).from <= today)

function pushQuery(changes: Record<string, string>) {
  const query: Record<string, string> = {}

  for (const [key, value] of Object.entries({ ...route.query, ...changes })) {
    if (typeof value === 'string' && value) query[key] = value
  }

  router.replace({ query })
}

function setKind(next: ReportPeriodKind) {
  if (next === 'libre') {
    // On part de la période affichée, qu'on peut ensuite ajuster.
    pushQuery({ periode: 'libre', du: range.value.from, au: range.value.to < today ? range.value.to : today, date: '' })
    return
  }

  // On garde le même moment : aujourd'hui si la période affichée le contient, sinon son premier jour.
  pushQuery({ periode: next === 'mois' ? '' : next, date: isCurrent.value ? '' : range.value.from, du: '', au: '' })
}

function move(delta: number) {
  const next = shiftRange(kind.value, range.value, delta)

  if (kind.value === 'libre') pushQuery({ du: next.from, au: next.to })
  else pushQuery({ date: next.from })
}

function goToday() {
  // Pour « Autre période », revenir à aujourd'hui veut dire repartir du mois en cours.
  pushQuery({ date: '', du: '', au: '', ...(kind.value === 'libre' ? { periode: '' } : {}) })
}

function setCustom(field: 'du' | 'au', event: Event) {
  pushQuery({ [field]: (event.target as HTMLInputElement).value })
}

/* ---------- Chargement : la période, et celle d'avant pour comparer ---------- */

const report = ref<AdminReport | null>(null)
const previous = ref<AdminReport | null>(null)
const loadedFor = ref<{ kind: ReportPeriodKind; from: string; to: string; partial: boolean; previous: { from: string; to: string } } | null>(null)
const loading = ref(true)
const errorMessage = ref('')
let requestId = 0

async function load() {
  if (!isAdmin.value || customError.value) {
    loading.value = false
    return
  }

  const id = ++requestId
  loading.value = true
  errorMessage.value = ''
  const compare = comparison.value
  const shown = range.value
  const snapshotKind = kind.value

  try {
    const [current, before] = await Promise.all([reports.get(compare.current), reports.get(compare.previous)])
    if (id !== requestId) return
    report.value = current
    previous.value = before
    loadedFor.value = { kind: snapshotKind, from: shown.from, to: shown.to, partial: compare.partial, previous: compare.previous }
  } catch (error) {
    if (id !== requestId) return
    errorMessage.value = errorText(error, 'Les chiffres ne peuvent pas être chargés pour le moment.')
  } finally {
    if (id === requestId) loading.value = false
  }
}

watch(() => route.query, load, { immediate: true })

/* ---------- Clients suivis par coiffeur (état d'aujourd'hui : ne dépend pas de la période) ---------- */

type FollowedRow = { id: number; name: string; count: number }

const followed = ref<FollowedRow[]>([])
const followedTotal = ref(0)
const followedLoaded = ref(false)
const followedError = ref('')

// Une demande par coiffeur (on ne lit que le total, une seule fiche par page), plus une pour le total des clients.
async function loadFollowed() {
  if (!isAdmin.value) return
  followedError.value = ''

  try {
    const team = sortUsers(await users.list())
    const [everyone, ...parts] = await Promise.all([
      clients.list({ per_page: 1 }),
      ...team.map(member => clients.list({ staff_id: member.id, per_page: 1 }))
    ])

    followedTotal.value = everyone.meta.total
    followed.value = team
      .map((member, index) => ({ id: member.id, name: member.name, count: parts[index]?.meta.total ?? 0 }))
      .filter(row => row.count > 0)
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'fr'))
    followedLoaded.value = true
  } catch (error) {
    followedError.value = errorText(error, 'Les clients suivis ne peuvent pas être chargés pour le moment.')
  }
}

onMounted(loadFollowed)

const followedSum = computed(() => followed.value.reduce((sum, row) => sum + row.count, 0))
const followedNone = computed(() => Math.max(0, followedTotal.value - followedSum.value))

/* ---------- Chiffres affichés ---------- */

const revenue = computed(() => (report.value ? reportRevenue(report.value) : 0))
const previousRevenue = computed(() => (previous.value ? reportRevenue(previous.value) : 0))

const count = (value: number) => String(value)

type Tile = { id: string; label: string; value: string; note: string; trend: Trend | null; wide?: boolean }

const tiles = computed<Tile[]>(() => {
  const current = report.value
  const before = previous.value
  if (!current || !before) return []

  const topService = current.services[0]

  return [
    {
      id: 'revenue',
      label: 'Chiffre d’affaires',
      value: formatFcfa(revenue.value),
      note: `Passages ${formatFcfa(current.visits_amount)} + abonnements ${formatFcfa(current.subscriptions_sold_amount)} + boutique ${formatFcfa(current.orders_amount)}`,
      trend: describeChange(revenue.value, previousRevenue.value, formatFcfa),
      wide: true
    },
    { id: 'visits', label: 'Passages', value: String(current.visits_count), note: 'Soins faits', trend: describeChange(current.visits_count, before.visits_count, count) },
    { id: 'clients', label: 'Clients venues', value: String(current.clients_count), note: 'Clients différentes', trend: describeChange(current.clients_count, before.clients_count, count) },
    {
      id: 'sold',
      label: 'Abonnements vendus',
      value: String(current.subscriptions_sold_count),
      note: current.subscriptions_sold_count > 0 ? formatFcfa(current.subscriptions_sold_amount) : 'Aucun vendu',
      trend: describeChange(current.subscriptions_sold_count, before.subscriptions_sold_count, count)
    },
    {
      id: 'shop',
      label: 'Ventes de la boutique',
      value: formatFcfa(current.orders_amount),
      note: current.orders_count > 0 ? `${current.orders_count} commande${current.orders_count > 1 ? 's' : ''} payée${current.orders_count > 1 ? 's' : ''} en ligne` : 'Aucune commande payée',
      trend: describeChange(current.orders_amount, before.orders_amount, formatFcfa)
    },
    {
      id: 'sessions',
      label: 'Séances d’abonnement',
      value: String(current.subscription_sessions_count),
      note: 'Utilisées par les clients',
      trend: describeChange(current.subscription_sessions_count, before.subscription_sessions_count, count)
    },
    {
      id: 'top',
      label: 'Soin le plus demandé',
      value: topService ? topService.name : '—',
      note: topService ? `${topService.visits_count} passage${topService.visits_count > 1 ? 's' : ''}` : 'Aucun passage',
      trend: null
    }
  ]
})

function trendArrow(trend: Trend): string {
  return trend.direction === 'up' ? '↑' : trend.direction === 'down' ? '↓' : '→'
}

/* ---------- Graphique ---------- */

const tableView = ref(false)
const chart = computed(() => {
  if (!report.value || !loadedFor.value) return null
  return chartBuckets({ from: loadedFor.value.from, to: loadedFor.value.to }, report.value.days, today)
})
const scale = computed(() => niceScale(Math.max(0, ...(chart.value?.buckets.map(bucket => bucket.amount) ?? [0]))))
const peakIndex = computed(() => {
  const buckets = chart.value?.buckets ?? []
  let best = -1
  buckets.forEach((bucket, index) => {
    if (bucket.amount > 0 && (best < 0 || bucket.amount > buckets[best]!.amount)) best = index
  })
  return best
})
const unitLabel = computed(() => (chart.value?.unit === 'day' ? 'jour par jour' : chart.value?.unit === 'week' ? 'semaine par semaine' : 'mois par mois'))

// Largeur des barres en pilule : plus larges quand il y a peu de colonnes (mois de l'année, semaines du trimestre).
const barWidth = computed(() => {
  const count = chart.value?.buckets.length ?? 0

  return count <= 12 ? '40px' : count <= 16 ? '28px' : '18px'
})

// La bulle du meilleur moment reste dans la carte, même quand il tombe au bord du graphique.
const peakSide = computed(() => {
  const count = chart.value?.buckets.length ?? 0
  if (count < 8) return 'is-middle'
  if (peakIndex.value < count * 0.12) return 'is-start'
  if (peakIndex.value > count * 0.88) return 'is-end'

  return 'is-middle'
})

// Libellés sous les colonnes : tous quand il y a de la place, sinon un sur deux, trois… (largeur mesurée).
const plotWidth = ref(0)
const labelStep = computed(() => {
  const unit = chart.value?.unit
  const total = chart.value?.buckets.length ?? 1
  const room = Math.floor((plotWidth.value || 600) / (unit === 'week' ? 62 : 52))
  return Math.max(1, Math.ceil(total / Math.max(1, room)))
})

function showLabel(bucket: ChartBucket, index: number): boolean {
  if (chart.value?.unit === 'day') {
    // Jour par jour : tous les libellés si peu de colonnes, sinon le 1er et chaque multiple de 5.
    if (chart.value.buckets.length <= 14) return true
    const day = Number(bucket.from.slice(8, 10))
    return day === 1 || day % 5 === 0
  }

  return index % labelStep.value === 0
}

function measurePlot() {
  plotWidth.value = document.querySelector<HTMLElement>('.ad-rep-area')?.clientWidth ?? 0
}

onMounted(() => {
  window.addEventListener('resize', measurePlot)
})
onBeforeUnmount(() => {
  window.removeEventListener('resize', measurePlot)
})
watch([chart, tableView], () => nextTick(measurePlot), { flush: 'post' })

const percent = (value: number) => `${Math.max(0, Math.min(100, (value / scale.value.top) * 100))}%`

const active = ref(-1)
const focusIndex = ref(0)
const columns = ref<HTMLElement[]>([])
const tip = computed<ChartBucket | null>(() => (active.value >= 0 ? chart.value?.buckets[active.value] ?? null : null))
const tipSide = computed(() => {
  const total = chart.value?.buckets.length ?? 1
  const position = (active.value + 0.5) / total
  return position < 0.2 ? 'is-left' : position > 0.8 ? 'is-right' : 'is-center'
})

function onChartKey(event: KeyboardEvent) {
  const total = chart.value?.buckets.length ?? 0
  if (!total) return
  let next = focusIndex.value
  if (event.key === 'ArrowRight') next = Math.min(total - 1, next + 1)
  else if (event.key === 'ArrowLeft') next = Math.max(0, next - 1)
  else if (event.key === 'Home') next = 0
  else if (event.key === 'End') next = total - 1
  else return

  event.preventDefault()
  focusIndex.value = next
  columns.value[next]?.focus()
}

watch(chart, () => {
  active.value = -1
  focusIndex.value = 0
})

/* ---------- Soins et employés ---------- */

const maxServiceCount = computed(() => Math.max(1, ...(report.value?.services.map(service => service.visits_count) ?? [1])))

function averagePerDay(member: ReportStaff): string {
  return member.days_count > 0 ? formatFcfa(Math.round(member.amount / member.days_count)) : '—'
}

const packageTotals = computed(() => ({
  sold: report.value?.packages.reduce((total, item) => total + item.sold_count, 0) ?? 0,
  amount: report.value?.packages.reduce((total, item) => total + item.amount, 0) ?? 0
}))

const productTotals = computed(() => ({
  quantity: report.value?.products.reduce((total, item) => total + item.quantity, 0) ?? 0,
  amount: report.value?.products.reduce((total, item) => total + item.amount, 0) ?? 0
}))

const plural = (value: number, one: string, many: string) => `${value} ${value > 1 ? many : one}`

/* ---------- Tableau téléchargeable ---------- */

function downloadCsv() {
  if (!report.value || !loadedFor.value) return

  const text = reportToCsv(report.value, title.value)
  const blob = new Blob([`﻿${text}`], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `rapport-le-masculin-${report.value.from}-au-${report.value.to}.csv`
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
</script>

<template>
  <div>
    <header class="ad-head">
      <div>
        <p class="ad-eyebrow">Rapports</p>
        <h1 class="ad-title">Les chiffres <em>du salon.</em></h1>
        <p class="ad-lead">Ce qui a été fait et encaissé. Choisissez une période : le jour, la semaine, le mois, le trimestre, l’année, ou vos propres dates.</p>
      </div>
      <button v-if="isAdmin && report && !errorMessage" type="button" class="ad-btn ad-btn-secondary" @click="downloadCsv">
        <AdminIcon name="download" :size="18" />
        Télécharger le tableau
      </button>
    </header>

    <div v-if="!isAdmin" class="ad-card ad-empty">
      <h2>Réservé au gérant</h2>
      <p>Seul le gérant peut voir les chiffres du salon.</p>
      <NuxtLink :to="adminPath()" class="ad-btn ad-btn-secondary">Retour au tableau de bord</NuxtLink>
    </div>

    <template v-else>
      <section class="ad-card ad-rep-period" aria-label="Période affichée">
        <div class="ad-chips" role="group" aria-label="Type de période">
          <button
            v-for="entry in REPORT_PERIODS"
            :key="entry.id"
            type="button"
            class="ad-chip"
            :class="{ 'is-active': kind === entry.id }"
            :aria-pressed="kind === entry.id"
            @click="setKind(entry.id)"
          >
            {{ entry.label }}
          </button>
        </div>

        <div class="ad-rep-nav">
          <button type="button" class="ad-btn ad-btn-secondary ad-btn-sm ad-rep-step" aria-label="Période précédente" @click="move(-1)">
            <AdminIcon name="chevron-left" :size="18" />
          </button>
          <div class="ad-rep-when" aria-live="polite">
            <strong>{{ title }}</strong>
            <small v-if="subtitle">{{ subtitle }}</small>
          </div>
          <button type="button" class="ad-btn ad-btn-secondary ad-btn-sm ad-rep-step" aria-label="Période suivante" :disabled="!canGoNext" @click="move(1)">
            <AdminIcon name="chevron-right" :size="18" />
          </button>
          <button v-if="!isCurrent" type="button" class="ad-btn ad-btn-secondary ad-btn-sm" @click="goToday">Revenir à aujourd’hui</button>
        </div>

        <div v-if="kind === 'libre'" class="ad-rep-dates">
          <div class="ad-field ad-date-field">
            <label class="ad-label" for="r-from">Du</label>
            <input id="r-from" class="ad-input" type="date" :value="customFrom" :max="today" @change="setCustom('du', $event)">
          </div>
          <div class="ad-field ad-date-field">
            <label class="ad-label" for="r-to">Au</label>
            <input id="r-to" class="ad-input" type="date" :value="customTo" :max="today" @change="setCustom('au', $event)">
          </div>
        </div>
        <p v-if="customError" class="ad-error" role="alert">{{ customError }}</p>
      </section>

      <p v-if="errorMessage" class="ad-alert ad-alert-error" role="alert">{{ errorMessage }}</p>
      <p v-if="loading && !report" class="ad-hint" role="status">Chargement des chiffres…</p>

      <div v-if="report && previous && loadedFor" class="ad-rep" :class="{ 'is-loading': loading }" :aria-busy="loading">
        <p class="ad-hint ad-rep-compare">
          <template v-if="loadedFor.partial">
            Cette période n’est pas finie : les chiffres vont jusqu’à aujourd’hui et sont comparés aux mêmes jours de la période d’avant ({{ formatRange(loadedFor.previous) }}).
          </template>
          <template v-else>Comparé à la période d’avant : {{ formatRange(loadedFor.previous) }}.</template>
        </p>

        <section class="ad-stats ad-rep-stats" aria-label="Chiffres clés">
          <div v-for="tile in tiles" :key="tile.id" class="ad-card ad-stat" :class="{ 'ad-rep-wide': tile.wide, 'ad-rep-text': tile.id === 'top' }">
            <span class="ad-stat-label">{{ tile.label }}</span>
            <span class="ad-stat-value">{{ tile.value }}</span>
            <span class="ad-stat-note">{{ tile.note }}</span>
            <span v-if="tile.trend" class="ad-rep-trend" :class="`is-${tile.trend.direction}`">
              <span aria-hidden="true">{{ trendArrow(tile.trend) }}</span>
              {{ tile.trend.text }}
            </span>
          </div>
        </section>

        <!-- Chiffre d'affaires dans le temps (pas pour un seul jour) -->
        <section v-if="kind !== 'jour' && chart" class="ad-card ad-card-pad ad-rep-section" aria-labelledby="rep-chart-title">
          <div class="ad-rep-cardhead">
            <h2 id="rep-chart-title" class="ad-card-title">Chiffre d’affaires, {{ unitLabel }}</h2>
            <button v-if="revenue > 0" type="button" class="ad-btn ad-btn-secondary ad-btn-sm" :aria-pressed="tableView" @click="tableView = !tableView">
              {{ tableView ? 'Voir le graphique' : 'Voir le tableau' }}
            </button>
          </div>

          <p v-if="revenue === 0" class="ad-hint">Aucun encaissement sur cette période.</p>

          <div v-else-if="!tableView" class="ad-rep-chart">
            <div class="ad-rep-plot">
              <div class="ad-rep-yaxis" aria-hidden="true">
                <span v-for="tick in scale.ticks" :key="tick" :style="{ bottom: percent(tick) }">{{ formatAxis(tick) }}</span>
              </div>

              <div class="ad-rep-area">
                <div class="ad-rep-grid" aria-hidden="true">
                  <i v-for="tick in scale.ticks" :key="tick" :style="{ bottom: percent(tick) }" />
                </div>

                <div class="ad-rep-cols" :class="{ 'is-dense': chart.buckets.length > 16 }" role="group" :aria-label="`Chiffre d’affaires, ${unitLabel}. Flèches gauche et droite pour parcourir.`" :style="{ '--n': chart.buckets.length, '--bar-w': barWidth }" @keydown="onChartKey" @pointerleave="active = -1">
                  <button
                    v-for="(bucket, index) in chart.buckets"
                    :key="bucket.key"
                    :ref="(el) => { if (el) columns[index] = el as HTMLElement }"
                    type="button"
                    class="ad-rep-col"
                    :class="{ 'is-future': bucket.future, 'is-on': active === index }"
                    :tabindex="focusIndex === index ? 0 : -1"
                    :aria-label="bucket.future ? `${bucket.title} : à venir` : `${bucket.title} : ${formatFcfa(bucket.amount)}`"
                    @pointerenter="active = index"
                    @focus="active = index; focusIndex = index"
                    @blur="active = -1"
                  >
                    <span v-if="bucket.amount > 0" class="ad-rep-bar" :class="{ 'is-peak': index === peakIndex }" :style="{ height: percent(bucket.amount) }" />
                    <span v-else-if="!bucket.future" class="ad-rep-bar is-zero" />
                    <span v-if="index === peakIndex" class="ad-rep-peak" :class="peakSide" :style="{ bottom: `calc(${percent(bucket.amount)} + 14px)` }">{{ formatAxis(bucket.amount) }} F</span>
                  </button>
                </div>

                <div v-if="tip" class="ad-rep-tip" :class="tipSide" :style="{ left: `${((active + 0.5) / chart.buckets.length) * 100}%` }" role="status">
                  <template v-if="tip.future">
                    <strong>À venir</strong>
                    <span>{{ tip.title }}</span>
                  </template>
                  <template v-else>
                    <strong>{{ formatFcfa(tip.amount) }}</strong>
                    <span>{{ tip.title }}</span>
                    <span class="ad-rep-tip-row">Passages : {{ formatFcfa(tip.visits_amount) }}</span>
                    <span class="ad-rep-tip-row">Abonnements vendus : {{ formatFcfa(tip.subscriptions_amount) }}</span>
                    <span class="ad-rep-tip-row">Boutique : {{ formatFcfa(tip.orders_amount) }}</span>
                    <span class="ad-rep-tip-row">{{ plural(tip.visits_count, 'passage', 'passages') }}</span>
                  </template>
                </div>
              </div>
            </div>

            <div class="ad-rep-xaxis" :style="{ '--n': chart.buckets.length }" aria-hidden="true">
              <span v-for="(bucket, index) in chart.buckets" :key="bucket.key">{{ showLabel(bucket, index) ? bucket.label : '' }}</span>
            </div>
          </div>

          <div v-else class="ad-table-wrap">
            <table class="ad-table">
              <thead>
                <tr>
                  <th scope="col">Période</th>
                  <th scope="col" class="ad-money">Passages</th>
                  <th scope="col" class="ad-money">Abonnements vendus</th>
                  <th scope="col" class="ad-money">Boutique</th>
                  <th scope="col" class="ad-money">Total</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="bucket in chart.buckets.filter(item => !item.future)" :key="bucket.key">
                  <td class="ad-cell-full"><strong>{{ bucket.title }}</strong></td>
                  <td data-label="Passages" class="ad-money">{{ formatFcfa(bucket.visits_amount) }}</td>
                  <td data-label="Abonnements vendus" class="ad-money">{{ formatFcfa(bucket.subscriptions_amount) }}</td>
                  <td data-label="Boutique" class="ad-money">{{ formatFcfa(bucket.orders_amount) }}</td>
                  <td data-label="Total" class="ad-money"><strong>{{ formatFcfa(bucket.amount) }}</strong></td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <!-- Soins -->
        <section class="ad-card ad-card-pad ad-rep-section" aria-labelledby="rep-services-title">
          <h2 id="rep-services-title" class="ad-card-title">Soins les plus demandés</h2>
          <p v-if="!report.services.length" class="ad-hint">Aucun passage sur cette période.</p>
          <ul v-else class="ad-rep-rank">
            <li v-for="service in report.services" :key="`${service.service_id}-${service.name}`">
              <span class="ad-rep-rank-name">{{ service.name }}</span>
              <span class="ad-rep-rank-track" aria-hidden="true"><i :style="{ width: `${(service.visits_count / maxServiceCount) * 100}%` }" /></span>
              <span class="ad-rep-rank-fig"><strong>{{ plural(service.visits_count, 'passage', 'passages') }}</strong> · {{ formatFcfa(service.amount) }}</span>
            </li>
          </ul>
        </section>

        <!-- Employés -->
        <h2 class="ad-section-title">Chaque employé</h2>
        <p v-if="!report.staff.length" class="ad-card ad-card-pad ad-hint">Aucun passage sur cette période.</p>
        <div v-else class="ad-rep-staff">
          <article v-for="member in report.staff" :key="`${member.staff_id}-${member.name}`" class="ad-card ad-card-pad ad-rep-member">
            <header>
              <h3>{{ member.name }}</h3>
              <p class="ad-hint">
                {{ plural(member.visits_count, 'passage', 'passages') }} · {{ formatFcfa(member.amount) }} encaissés
              </p>
            </header>
            <dl class="ad-rep-facts">
              <div><dt>Clients servies</dt><dd>{{ member.clients_count }}</dd></div>
              <div><dt>Jours avec passage</dt><dd>{{ member.days_count }}</dd></div>
              <div><dt>Moyenne par jour</dt><dd>{{ averagePerDay(member) }}</dd></div>
            </dl>
            <div class="ad-table-wrap">
              <table class="ad-table">
                <thead>
                  <tr>
                    <th scope="col">Soin</th>
                    <th scope="col" class="ad-money">Passages</th>
                    <th scope="col" class="ad-money">Montant</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="service in member.services" :key="`${service.service_id}-${service.name}`">
                    <td class="ad-cell-full">{{ service.name }}</td>
                    <td data-label="Passages" class="ad-money">{{ service.visits_count }}</td>
                    <td data-label="Montant" class="ad-money">{{ formatFcfa(service.amount) }}</td>
                  </tr>
                  <tr class="ad-rep-total">
                    <td class="ad-cell-full"><strong>Cumul</strong></td>
                    <td data-label="Passages" class="ad-money"><strong>{{ member.visits_count }}</strong></td>
                    <td data-label="Montant" class="ad-money"><strong>{{ formatFcfa(member.amount) }}</strong></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </article>
        </div>
        <p v-if="report.staff.length" class="ad-hint ad-rep-foot">Les montants des employés sont ceux encaissés aux passages. Un abonnement est compté le jour de sa vente, pas à l’employé.</p>

        <!-- Clients suivis par coiffeur -->
        <section class="ad-card ad-card-pad ad-rep-section" aria-labelledby="rep-followed-title">
          <h2 id="rep-followed-title" class="ad-card-title">Clients suivis par coiffeur</h2>
          <p class="ad-hint">Celle que le gérant a choisie sur la fiche de chaque client. Ce tableau ne change pas avec la période.</p>

          <p v-if="followedError" class="ad-alert ad-alert-error" role="alert">{{ followedError }}</p>
          <p v-else-if="!followedLoaded" class="ad-hint" role="status">Chargement…</p>
          <p v-else-if="!followed.length" class="ad-hint">Aucun client n’a encore de coiffeur référent. On le choisit sur la fiche du client.</p>

          <div v-else class="ad-table-wrap">
            <table class="ad-table ad-rep-followed">
              <thead>
                <tr>
                  <th scope="col">Coiffeur</th>
                  <th scope="col" class="ad-money">Clients</th>
                  <th scope="col" class="ad-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="row in followed" :key="row.id">
                  <td class="ad-cell-full"><strong>{{ row.name }}</strong></td>
                  <td data-label="Clients" class="ad-money">{{ row.count }}</td>
                  <td class="ad-cell-full ad-right">
                    <NuxtLink :to="adminPath(`/clients?esth=${row.id}`)" class="ad-btn ad-btn-secondary ad-btn-sm" :aria-label="`Voir les clients suivis par ${row.name}`">Voir</NuxtLink>
                  </td>
                </tr>
                <tr v-if="followedNone > 0" class="ad-rep-total">
                  <td class="ad-cell-full">Sans coiffeur référent</td>
                  <td data-label="Clients" class="ad-money">{{ followedNone }}</td>
                  <td class="ad-cell-full" />
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <!-- Forfaits vendus -->
        <section class="ad-card ad-card-pad ad-rep-section" aria-labelledby="rep-packages-title">
          <h2 id="rep-packages-title" class="ad-card-title">Abonnements vendus</h2>
          <p v-if="!report.packages.length" class="ad-hint">Aucun abonnement vendu sur cette période.</p>
          <div v-else class="ad-table-wrap">
            <table class="ad-table">
              <thead>
                <tr>
                  <th scope="col">Forfait</th>
                  <th scope="col" class="ad-money">Vendus</th>
                  <th scope="col" class="ad-money">Montant</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="item in report.packages" :key="`${item.package_id}-${item.name}`">
                  <td class="ad-cell-full"><strong>{{ item.name }}</strong></td>
                  <td data-label="Vendus" class="ad-money">{{ item.sold_count }}</td>
                  <td data-label="Montant" class="ad-money">{{ formatFcfa(item.amount) }}</td>
                </tr>
                <tr v-if="report.packages.length > 1" class="ad-rep-total">
                  <td class="ad-cell-full"><strong>Total</strong></td>
                  <td data-label="Vendus" class="ad-money"><strong>{{ packageTotals.sold }}</strong></td>
                  <td data-label="Montant" class="ad-money"><strong>{{ formatFcfa(packageTotals.amount) }}</strong></td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <!-- Produits vendus par la boutique -->
        <section class="ad-card ad-card-pad ad-rep-section" aria-labelledby="rep-products-title">
          <h2 id="rep-products-title" class="ad-card-title">Produits vendus par la boutique</h2>
          <p v-if="!report.products.length" class="ad-hint">Aucune commande payée sur cette période.</p>
          <div v-else class="ad-table-wrap">
            <table class="ad-table">
              <thead>
                <tr>
                  <th scope="col">Produit</th>
                  <th scope="col" class="ad-money">Quantité</th>
                  <th scope="col" class="ad-money">Montant</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="item in report.products" :key="`${item.product_id}-${item.name}`">
                  <td class="ad-cell-full"><strong>{{ item.name }}</strong></td>
                  <td data-label="Quantité" class="ad-money">{{ item.quantity }}</td>
                  <td data-label="Montant" class="ad-money">{{ formatFcfa(item.amount) }}</td>
                </tr>
                <tr v-if="report.products.length > 1" class="ad-rep-total">
                  <td class="ad-cell-full"><strong>Total</strong></td>
                  <td data-label="Quantité" class="ad-money"><strong>{{ productTotals.quantity }}</strong></td>
                  <td data-label="Montant" class="ad-money"><strong>{{ formatFcfa(productTotals.amount) }}</strong></td>
                </tr>
              </tbody>
            </table>
          </div>
          <p class="ad-hint">Les commandes de la boutique payées en ligne, comptées le jour du paiement. Les frais de livraison sont dans « Ventes de la boutique », pas dans ce tableau. Une vente faite au salon avec une simple facture n’y figure pas.</p>
        </section>
      </div>
    </template>
  </div>
</template>

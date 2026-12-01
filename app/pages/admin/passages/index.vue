<script setup lang="ts">
import { AdminApiError, useAdminApi } from '~/services/admin-api'
import type { AdminUser, AdminVisit, VisitListQuery, VisitPage } from '~/types/admin'
import { paymentLabel } from '~/data/paymentMethods'
import { sortUsers } from '~/utils/users'

definePageMeta({ layout: 'admin' })
useSeoMeta({ title: 'Passages' })

const PER_PAGE = 15

type Period = 'today' | 'week' | 'month' | 'all'

const PERIODS: { id: Period; label: string }[] = [
  { id: 'today', label: 'Aujourd’hui' },
  { id: 'week', label: '7 derniers jours' },
  { id: 'month', label: 'Ce mois' },
  { id: 'all', label: 'Tout' }
]

const route = useRoute()
const router = useRouter()
const { user } = useAuth()
const { visits, clients, users, subscriptions } = useAdminApi()

// Seul le gérant voit les jours passés et peut supprimer ; l'équipe voit le jour en cours. La vraie protection reste côté API.
const isAdmin = computed(() => user.value?.role === 'admin')

// Message laissé par une autre page (par exemple « Passage enregistré »), affiché une seule fois.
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

const period = computed<Period>(() => {
  if (!isAdmin.value) return 'today'
  const value = queryValue(route.query.periode)
  return PERIODS.some(entry => entry.id === value) ? (value as Period) : 'today'
})
const clientFilter = computed(() => positive(route.query.client))
const staffFilter = computed(() => (isAdmin.value ? positive(route.query.employee) : 0))
const page = computed(() => Math.max(1, Number(queryValue(route.query.page)) || 1))

const result = ref<VisitPage | null>(null)
// Abonnements vendus sur la même période (gérant seulement) : la vente est comptée ici, pas dans les passages.
const sales = ref<{ count: number; total: string | null } | null>(null)
const loading = ref(true)
const errorMessage = ref('')
const actionError = ref('')
const busyId = ref<number | null>(null)

// Pour l'étiquette « Client : … » et la liste des employés du filtre.
const clientName = ref('')
const staff = ref<AdminUser[]>([])

function periodRange(value: Period): { from?: string; to?: string } {
  const today = todayIso()

  if (value === 'today') return { from: today, to: today }
  if (value === 'week') {
    const start = isoToDate(today)
    start.setDate(start.getDate() - 6)
    return { from: dateToIso(start), to: today }
  }
  if (value === 'month') return { from: `${today.slice(0, 8)}01`, to: today }
  return {}
}

function buildQuery(): VisitListQuery {
  const query: VisitListQuery = { ...periodRange(period.value), order: 'desc', page: page.value, per_page: PER_PAGE }
  if (clientFilter.value) query.client_id = clientFilter.value
  if (staffFilter.value) query.staff_id = staffFilter.value
  return query
}

async function load() {
  loading.value = true
  errorMessage.value = ''

  try {
    result.value = await visits.list(buildQuery())
  } catch (error) {
    errorMessage.value = errorText(error, 'Les passages ne peuvent pas être chargés pour le moment.')
  } finally {
    loading.value = false
  }

  await loadSales()
}

async function loadSales() {
  if (!isAdmin.value) return

  try {
    const range = periodRange(period.value)
    const page = await subscriptions.list({ sold_from: range.from, sold_to: range.to, client_id: clientFilter.value || undefined, per_page: 1 })
    sales.value = { count: page.meta.total, total: page.meta.total_amount }
  } catch {
    // Chiffre de confort : sans lui, la liste des passages reste utilisable.
    sales.value = null
  }
}

function pushQuery(changes: Record<string, string>) {
  const query: Record<string, string> = {}

  for (const [key, value] of Object.entries({ ...route.query, ...changes })) {
    if (typeof value === 'string' && value) query[key] = value
  }

  router.replace({ query })
}

function setPeriod(value: Period) {
  pushQuery({ periode: value === 'today' ? '' : value, page: '' })
}

function setStaff(event: Event) {
  pushQuery({ employee: (event.target as HTMLSelectElement).value, page: '' })
}

function clearClient() {
  pushQuery({ client: '', page: '' })
}

function goToPage(value: number) {
  pushQuery({ page: value > 1 ? String(value) : '' })
}

watch(() => route.query, load, { immediate: true })

watch(
  clientFilter,
  async (id) => {
    clientName.value = ''
    if (!id) return

    try {
      clientName.value = (await clients.get(id)).name
    } catch {
      clientName.value = 'ce client'
    }
  },
  { immediate: true }
)

onMounted(async () => {
  if (!isAdmin.value) return

  try {
    staff.value = sortUsers(await users.list())
  } catch {
    // Le filtre par employé est un confort : sans lui, la liste reste utilisable.
    staff.value = []
  }
})

// Le montant s'écrit « 145 000 » avec « F CFA » en petit à côté : deux cartes tiennent côte à côte, même sur téléphone.
const summary = computed(() => {
  if (!result.value) return { count: '…', total: '…', unit: false }
  const total = result.value.meta.total_amount
  return {
    count: String(result.value.meta.total),
    total: total === null ? '—' : formatFcfa(total).replace(/\s?F CFA$/, '').replace(/ /g, '\u00a0'),
    unit: total !== null
  }
})

const periodLabel = computed(() => (isAdmin.value ? PERIODS.find(entry => entry.id === period.value)?.label ?? '' : 'Aujourd’hui'))

const emptyText = computed(() => {
  if (clientFilter.value) return 'Aucun passage pour ce client sur cette période.'
  if (period.value === 'today') return 'Aucun passage enregistré aujourd’hui.'
  return 'Aucun passage sur cette période.'
})

/* ---------- Supprimer (gérant) ---------- */

const removing = ref<AdminVisit | null>(null)
const keepButton = ref<HTMLButtonElement | null>(null)
let removeTrigger: HTMLElement | null = null

function askRemove(visit: AdminVisit, event: Event) {
  removeTrigger = event.currentTarget as HTMLElement
  removing.value = visit
  nextTick(() => keepButton.value?.focus())
}

function closeRemove() {
  removing.value = null
  nextTick(() => removeTrigger?.focus())
}

async function doRemove() {
  const visit = removing.value
  if (!visit || busyId.value !== null) return

  busyId.value = visit.id
  actionError.value = ''
  notice.value = ''
  removing.value = null

  try {
    await visits.remove(visit.id)
    await load()
    notice.value = `Le passage de ${visit.client_name} est supprimé.`
  } catch (error) {
    actionError.value = `Le passage n’a pas pu être supprimé. ${error instanceof AdminApiError ? error.message : ''}`.trim()
  } finally {
    busyId.value = null
  }

  await nextTick()
  document.getElementById('ad-vis-title')?.focus()
}

function closeOnEscape(event: KeyboardEvent) {
  if (event.key === 'Escape' && removing.value) closeRemove()
}

onMounted(() => window.addEventListener('keydown', closeOnEscape))
onBeforeUnmount(() => window.removeEventListener('keydown', closeOnEscape))
</script>

<template>
  <div>
    <header class="ad-head">
      <div>
        <p class="ad-eyebrow">Au quotidien</p>
        <h1 id="ad-vis-title" class="ad-title" tabindex="-1">Les <em>passages.</em></h1>
        <p class="ad-lead">
          {{ isAdmin ? 'Qui est venu, pour quel soin, avec quel employé, et pour quel montant.' : 'Les passages d’aujourd’hui : client, soin, employé et montant.' }}
        </p>
      </div>

      <NuxtLink :to="adminPath('/passages/nouveau')" class="ad-btn ad-btn-primary">
        <AdminIcon name="plus" :size="18" />
        Enregistrer un passage
      </NuxtLink>
    </header>

    <p v-if="notice" class="ad-alert ad-alert-ok" role="status">{{ notice }}</p>
    <p v-if="actionError" class="ad-alert ad-alert-error" role="alert">{{ actionError }}</p>
    <p v-if="errorMessage" class="ad-alert ad-alert-error" role="alert">{{ errorMessage }}</p>

    <section class="ad-stats ad-stats-pair" aria-label="Chiffres de la période">
      <div class="ad-card ad-stat">
        <span class="ad-stat-label">Passages</span>
        <span class="ad-stat-value">{{ summary.count }}</span>
        <span class="ad-stat-note">{{ periodLabel }}</span>
      </div>

      <div class="ad-card ad-stat">
        <span class="ad-stat-label">{{ isAdmin && period !== 'today' ? 'Montant de la période' : 'Montant du jour' }}</span>
        <span class="ad-stat-value">{{ summary.total }}<small v-if="summary.unit"> F CFA</small></span>
        <span class="ad-stat-note">Total de cette liste</span>
      </div>
    </section>

    <section v-if="isAdmin && sales" class="ad-card ad-sales" aria-label="Abonnements vendus">
      <p>
        <strong>Abonnements vendus</strong> sur cette période :
        {{ sales.count }}{{ sales.total !== null && sales.count > 0 ? ` · ${formatFcfa(sales.total)}` : '' }}
      </p>
      <NuxtLink :to="adminPath(`/abonnements?etat=tous${clientFilter ? `&client=${clientFilter}` : ''}`)" class="ad-btn ad-btn-secondary ad-btn-sm">Voir les abonnements</NuxtLink>
    </section>

    <section class="ad-card" aria-label="Liste des passages">
      <div class="ad-filters">
        <div v-if="isAdmin" class="ad-chips" role="group" aria-label="Quelle période afficher">
          <button
            v-for="entry in PERIODS"
            :key="entry.id"
            type="button"
            class="ad-chip"
            :class="{ 'is-active': period === entry.id }"
            :aria-pressed="period === entry.id"
            @click="setPeriod(entry.id)"
          >
            {{ entry.label }}
          </button>
        </div>
        <p v-else class="ad-hint">Vous voyez les passages du jour en cours. L’historique est réservé au gérant.</p>

        <div v-if="clientFilter || (isAdmin && staff.length > 0)" class="ad-toolbar-row">
          <div v-if="clientFilter" class="ad-chips">
            <button type="button" class="ad-chip is-active" :aria-label="`Retirer le filtre : ${clientName}`" @click="clearClient">
              Client : {{ clientName || '…' }} ×
            </button>
          </div>

          <label v-if="isAdmin && staff.length > 0" class="ad-sort">
            Employé
            <select class="ad-select" :value="staffFilter ? String(staffFilter) : ''" @change="setStaff">
              <option value="">Toutes</option>
              <option v-for="member in staff" :key="member.id" :value="String(member.id)">{{ member.name }}</option>
            </select>
          </label>
        </div>
      </div>

      <p v-if="loading && !result" class="ad-loading">Chargement des passages…</p>

      <div v-else-if="result && result.data.length === 0" class="ad-empty">
        <h2>Aucun passage à afficher.</h2>
        <p>{{ emptyText }}</p>
        <NuxtLink :to="adminPath('/passages/nouveau')" class="ad-btn ad-btn-primary">
          <AdminIcon name="plus" :size="18" />
          Enregistrer un passage
        </NuxtLink>
      </div>

      <template v-else-if="result">
        <div class="ad-table-wrap">
          <table class="ad-table">
            <thead>
              <tr>
                <th scope="col">Date</th>
                <th scope="col">Client</th>
                <th scope="col">Soin</th>
                <th scope="col">Employé</th>
                <th scope="col" class="ad-money">Montant</th>
                <th v-if="isAdmin" scope="col" class="ad-right">Actions</th>
              </tr>
            </thead>

            <tbody>
              <tr v-for="visit in result.data" :key="visit.id">
                <td data-label="Date" class="ad-nowrap">{{ visit.visited_on === todayIso() ? 'Aujourd’hui' : formatShortDate(visit.visited_on) }}</td>

                <td data-label="Client" class="ad-cell-full ad-two">
                  <strong><NuxtLink :to="adminPath(`/clients/${visit.client_id}`)">{{ visit.client_name }}</NuxtLink></strong>
                  <small>{{ visit.client_phone || '—' }}</small>
                </td>

                <td data-label="Soin">
                  {{ visit.service_name }}
                  <span v-if="visit.subscription_id" class="ad-tag ad-tag-inline">Abonnement</span>
                  <span v-if="visit.discount_amount" class="ad-tag ad-tag-inline">Parrainage −{{ formatFcfa(visit.discount_amount) }}</span>
                </td>
                <td data-label="Employé">{{ visit.staff_name }}</td>
                <td data-label="Montant" class="ad-money">
                  <strong>{{ formatFcfa(visit.amount) }}</strong>
                  <small v-if="visit.payment_method" class="ad-block">{{ paymentLabel(visit.payment_method) }}</small>
                </td>

                <td v-if="isAdmin" class="ad-cell-full ad-right">
                  <div class="ad-actions ad-actions-wrap">
                  <NuxtLink
                    v-if="!visit.subscription_id"
                    :to="adminPath(`/factures/nouvelle?passage=${visit.id}`)"
                    class="ad-btn ad-btn-secondary ad-btn-sm"
                    :aria-label="`Faire la facture du passage de ${visit.client_name} du ${formatShortDate(visit.visited_on)}`"
                  >
                    Facturer
                  </NuxtLink>
                  <button
                    type="button"
                    class="ad-btn ad-btn-secondary ad-btn-sm"
                    :disabled="busyId !== null"
                    :aria-label="`Supprimer le passage de ${visit.client_name} du ${formatShortDate(visit.visited_on)}`"
                    @click="askRemove(visit, $event)"
                  >
                    <AdminIcon name="trash" :size="16" />
                    Supprimer
                  </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="ad-pager">
          <span>Page {{ result.meta.current_page }} sur {{ result.meta.last_page }} · {{ result.meta.total }} passage{{ result.meta.total > 1 ? 's' : '' }}</span>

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

    <div v-if="removing" class="ad-modal-back" @click.self="closeRemove">
      <div class="ad-modal" role="dialog" aria-modal="true" aria-labelledby="ad-remove-title">
        <h2 id="ad-remove-title">Supprimer ce passage ?</h2>
        <p>
          Le passage de {{ removing.client_name }} ({{ removing.service_name }}, {{ formatFcfa(removing.amount) }}) sera retiré des chiffres et du nombre de passages du client.
          <template v-if="removing.subscription_id">La séance d’abonnement utilisée redevient disponible.</template>
          <template v-if="removing.referral_tier_id">La réduction de parrainage utilisée redevient disponible.</template>
          Cette action est définitive.
        </p>
        <div class="ad-modal-actions">
          <button ref="keepButton" type="button" class="ad-btn ad-btn-secondary" @click="closeRemove">Garder le passage</button>
          <button type="button" class="ad-btn ad-btn-danger" @click="doRemove">Supprimer</button>
        </div>
      </div>
    </div>
  </div>
</template>

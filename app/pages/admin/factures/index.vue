<script setup lang="ts">
import { useAdminApi } from '~/services/admin-api'
import type { AdminInvoice, InvoiceStatus, Paginated } from '~/types/admin'
import { paymentLabel } from '~/data/paymentMethods'
import { INVOICE_STATUSES, invoiceStatusInfo } from '~/utils/invoices'

definePageMeta({ layout: 'admin' })
useSeoMeta({ title: 'Factures' })

const PER_PAGE = 15

const route = useRoute()
const router = useRouter()
const { user } = useAuth()
const { invoices } = useAdminApi()

// La facturation est réservée au gérant. La vraie protection reste côté API (403).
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

const status = computed<InvoiceStatus | ''>(() => {
  const value = queryValue(route.query.statut)
  return INVOICE_STATUSES.some(entry => entry.id === value) ? (value as InvoiceStatus) : ''
})
const page = computed(() => Math.max(1, Number(queryValue(route.query.page)) || 1))

const result = ref<Paginated<AdminInvoice> | null>(null)
const loading = ref(true)
const errorMessage = ref('')

async function load() {
  if (!isAdmin.value) {
    loading.value = false
    return
  }

  loading.value = true
  errorMessage.value = ''

  try {
    result.value = await invoices.list({
      status: status.value || undefined,
      search: queryValue(route.query.q).trim() || undefined,
      page: page.value,
      per_page: PER_PAGE
    })
  } catch (error) {
    errorMessage.value = errorText(error, 'Les factures ne peuvent pas être chargées pour le moment.')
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

const hasFilter = computed(() => Boolean(search.value.trim()) || Boolean(status.value))

// Les produits ou colis à remettre : un repère simple sur la ligne.
</script>

<template>
  <div>
    <header class="ad-head">
      <div>
        <p class="ad-eyebrow">Au quotidien</p>
        <h1 class="ad-title" tabindex="-1">Vos <em>factures.</em></h1>
        <p class="ad-lead">Une facture par vente, avec son reçu une fois payée.</p>
      </div>

      <NuxtLink v-if="isAdmin" :to="adminPath('/factures/nouvelle')" class="ad-btn ad-btn-primary">
        <AdminIcon name="plus" :size="18" />
        Nouvelle facture
      </NuxtLink>
    </header>

    <div v-if="!isAdmin" class="ad-card ad-empty">
      <h2>Réservé au gérant</h2>
      <p>Seul le gérant fait les factures et suit les paiements.</p>
      <NuxtLink :to="adminPath()" class="ad-btn ad-btn-secondary">Retour au tableau de bord</NuxtLink>
    </div>

    <template v-else>
    <p v-if="notice" class="ad-alert ad-alert-ok" role="status">{{ notice }}</p>
    <p v-if="errorMessage" class="ad-alert ad-alert-error" role="alert">{{ errorMessage }}</p>

    <section class="ad-card" aria-label="Liste des factures">
      <div class="ad-filters">
        <div class="ad-chips" role="group" aria-label="Quelles factures afficher">
          <button type="button" class="ad-chip" :class="{ 'is-active': status === '' }" :aria-pressed="status === ''" @click="pushQuery({ statut: '', page: '' })">Toutes</button>
          <button
            v-for="entry in INVOICE_STATUSES"
            :key="entry.id"
            type="button"
            class="ad-chip"
            :class="{ 'is-active': status === entry.id }"
            :aria-pressed="status === entry.id"
            @click="pushQuery({ statut: entry.id, page: '' })"
          >
            {{ entry.label }}
          </button>
        </div>

        <div class="ad-toolbar-row">
          <div class="ad-search">
            <AdminIcon name="search" :size="18" />
            <input v-model="search" type="search" class="ad-input" placeholder="Numéro, nom ou téléphone" aria-label="Rechercher une facture par numéro, nom ou téléphone">
          </div>
        </div>
      </div>

      <p v-if="loading && !result" class="ad-loading">Chargement des factures…</p>

      <div v-else-if="result && result.data.length === 0" class="ad-empty">
        <h2>{{ hasFilter ? 'Aucun résultat.' : 'Aucune facture pour le moment.' }}</h2>
        <p>{{ hasFilter ? 'Essayez d’autres mots ou retirez le filtre.' : 'Créez la première facture quand un client achète un soin ou un produit.' }}</p>
        <NuxtLink v-if="!hasFilter" :to="adminPath('/factures/nouvelle')" class="ad-btn ad-btn-primary">
          <AdminIcon name="plus" :size="18" />
          Créer la première facture
        </NuxtLink>
      </div>

      <template v-else-if="result">
        <p class="ad-hint ad-count" role="status">{{ result.meta.total }} facture{{ result.meta.total > 1 ? 's' : '' }}</p>

        <div class="ad-table-wrap">
          <table class="ad-table">
            <thead>
              <tr>
                <th scope="col">Facture</th>
                <th scope="col">Client</th>
                <th scope="col" class="ad-money">Total</th>
                <th scope="col">Statut</th>
                <th scope="col" class="ad-right">Actions</th>
              </tr>
            </thead>

            <tbody>
              <tr v-for="item in result.data" :key="item.id">
                <td data-label="Facture" class="ad-two">
                  <strong>{{ item.number }}</strong>
                  <small>{{ formatShortDate(item.issued_on) }}</small>
                </td>
                <td data-label="Client" class="ad-two">
                  <strong>{{ item.client_name }}</strong>
                  <small>{{ item.client_phone || '—' }}</small>
                </td>
                <td data-label="Total" class="ad-money">{{ formatFcfa(item.total) }}</td>
                <td data-label="Statut" class="ad-two">
                  <span class="ad-badge" :class="`ad-badge-${invoiceStatusInfo(item.status).badge}`">{{ invoiceStatusInfo(item.status).label }}</span>
                  <small v-if="item.status === 'paid'">{{ paymentLabel(item.payment_method) }}</small>
                </td>
                <td class="ad-cell-full ad-right">
                  <div class="ad-actions ad-actions-wrap">
                    <NuxtLink :to="adminPath(`/factures/${item.id}`)" class="ad-btn ad-btn-secondary ad-btn-sm" :aria-label="`Ouvrir la facture ${item.number}`">Ouvrir</NuxtLink>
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

<script setup lang="ts">
import { AdminApiError, useAdminApi } from '~/services/admin-api'
import { markDemoOrderInvoiced, useAdminOrdersApi } from '~/services/order-api'
import type { AdminClient, AdminProduct, AdminService, InvoiceFormErrors, InvoiceLine, InvoiceLineKind } from '~/types/admin'
import { formatDuration } from '~/utils/adminFormat'
import { DEFAULT_SERVICE_MINUTES, durationChoices, INVOICE_LIMITS, invoiceTotal, isProductLine, linesSubtotal, lineTotal, mapInvoiceApiErrors, validateInvoiceForm } from '~/utils/invoices'

definePageMeta({ layout: 'admin' })
useSeoMeta({ title: 'Nouvelle facture' })

const route = useRoute()
const { user } = useAuth()
const { invoices, clients, visits, services, products } = useAdminApi()
const { get: loadOrder } = useAdminOrdersApi()
const config = useRuntimeConfig()

const isAdmin = computed(() => user.value?.role === 'admin')
const flash = useState<string>('ad-flash', () => '')

function positive(value: unknown): number {
  const number = Number(typeof value === 'string' ? value : '')
  return Number.isInteger(number) && number > 0 ? number : 0
}

// Un soin a une durée et un prix ; un produit (pommade, achat…) a une quantité et un prix unitaire.
type Row = { kind: InvoiceLineKind; label: string; quantity: number; duration_minutes: number; unit_price: number; key: number }
let rowKey = 0
const blankRow = (kind: InvoiceLineKind): Row => ({ kind, label: '', quantity: 1, duration_minutes: DEFAULT_SERVICE_MINUTES, unit_price: 0, key: (rowKey += 1) })

const form = reactive({
  client_id: null as number | null,
  client_name: '',
  client_phone: '',
  issued_on: todayIso(),
  discount: 0,
  note: '',
  delivery: false,
  delivery_address: '',
  delivery_phone: '',
  visit_id: null as number | null,
  order_id: null as number | null
})
const rows = ref<Row[]>([])
const errors = ref<InvoiceFormErrors>({})
const formError = ref('')
const saving = ref(false)

const lines = computed<InvoiceLine[]>(() => rows.value.map(row => row.kind === 'service'
  ? { kind: 'service', label: row.label, quantity: 1, duration_minutes: Number(row.duration_minutes), unit_price: Number(row.unit_price) }
  : { kind: 'product', label: row.label, quantity: Number(row.quantity), duration_minutes: null, unit_price: Number(row.unit_price) }))
const filledLines = computed(() => lines.value.filter(line => line.label.trim() || line.unit_price > 0))
// La livraison ne concerne que les produits : sans produit, elle n'a pas de sens.
const hasProducts = computed(() => filledLines.value.some(isProductLine))
const subtotal = computed(() => linesSubtotal(filledLines.value))
const total = computed(() => invoiceTotal(filledLines.value, Number(form.discount) || 0))

/* ---------- Catalogue (soins et produits déjà enregistrés) ---------- */

const catalogServices = ref<AdminService[]>([])
const catalogProducts = ref<AdminProduct[]>([])
const catalogChoice = ref('')

function addRow(kind: InvoiceLineKind, line?: Partial<Row>) {
  if (rows.value.length >= INVOICE_LIMITS.lines) return
  const row = { ...blankRow(kind), ...line }
  rows.value.push(row)
  return row
}

/** « Autre soin » / « Autre produit » : une ligne libre, puis le curseur va sur son nom. */
async function addFreeRow(kind: InvoiceLineKind) {
  const row = addRow(kind)
  if (!row) return
  await nextTick()
  document.getElementById(`f-line-${rows.value.length - 1}`)?.focus()
}

function addFromCatalog() {
  const [kind, id] = catalogChoice.value.split(':')
  catalogChoice.value = ''
  if (kind === 's') {
    const service = catalogServices.value.find(item => String(item.id) === id)
    if (service) addRow('service', { label: service.name, unit_price: Number(service.price ?? 0) || 0, duration_minutes: service.duration_minutes > 0 ? service.duration_minutes : DEFAULT_SERVICE_MINUTES })
  } else if (kind === 'p') {
    const product = catalogProducts.value.find(item => String(item.id) === id)
    if (product) addRow('product', { label: product.name, unit_price: Number(product.unit_price) || 0 })
  }
}

function removeRow(key: number) {
  rows.value = rows.value.filter(row => row.key !== key)
}

/* ---------- Choisir un client déjà enregistrée ---------- */

const clientQuery = ref('')
const clientMatches = ref<AdminClient[]>([])
let clientTimer: ReturnType<typeof setTimeout> | undefined

watch(clientQuery, (value) => {
  clearTimeout(clientTimer)
  const text = value.trim()
  if (text.length < 2) {
    clientMatches.value = []
    return
  }
  clientTimer = setTimeout(async () => {
    try { clientMatches.value = (await clients.list({ search: text, per_page: 5 })).data } catch { clientMatches.value = [] }
  }, 250)
})
onBeforeUnmount(() => clearTimeout(clientTimer))

function pickClient(client: AdminClient) {
  form.client_id = client.id
  form.client_name = client.name
  form.client_phone = client.phone
  clientQuery.value = ''
  clientMatches.value = []
}

function forgetClient() {
  form.client_id = null
}

watch(() => form.client_name, () => { errors.value = { ...errors.value, client_name: undefined } })
watch(() => form.client_phone, () => {
  errors.value = { ...errors.value, client_phone: undefined }
  if (form.delivery && !form.delivery_phone) form.delivery_phone = form.client_phone
})
watch(() => form.delivery, (on) => {
  if (on && !form.delivery_phone) form.delivery_phone = form.client_phone
})
watch(errors, (value) => { if (!Object.values(value).some(Boolean)) formError.value = '' })
watch(rows, () => { errors.value = { ...errors.value, lines: undefined, discount: undefined } }, { deep: true })

onMounted(async () => {
  if (!isAdmin.value) return

  try { catalogServices.value = (await services.list({ per_page: 100 })).data.filter(item => item.is_active) } catch { catalogServices.value = [] }
  try { catalogProducts.value = (await products.list({ per_page: 100 })).data.filter(item => item.is_active) } catch { catalogProducts.value = [] }

  // Préremplissage : depuis une commande (?commande=), un passage (?passage=) ou une fiche client (?client=).
  const orderId = positive(route.query.commande)
  const visitId = positive(route.query.passage)
  const clientId = positive(route.query.client)

  try {
    if (orderId) {
      const order = await loadOrder(orderId)
      if (!order.invoice_id && ['paid', 'ready', 'completed'].includes(order.status)) {
        form.order_id = order.id
        form.client_id = order.client_id
        form.client_name = order.client_name
        form.client_phone = order.client_phone
        for (const line of order.lines) addRow('product', { label: line.name, quantity: line.quantity, unit_price: line.unit_price })
        if (order.delivery_fee > 0) addRow('product', { label: order.zone_name ? `Livraison — ${order.zone_name}` : 'Livraison', quantity: 1, unit_price: order.delivery_fee })
        if (order.reception === 'delivery' && order.delivery) {
          form.delivery = true
          form.delivery_address = order.delivery.address
          form.delivery_phone = order.delivery.phone
        }
        form.note = `Commande ${order.number}.`
        return
      }
    }

    if (visitId) {
      const visit = (await visits.list({ per_page: 100, order: 'desc' })).data.find(item => item.id === visitId)
      if (visit) {
        form.visit_id = visit.id
        form.client_id = visit.client_id
        form.client_name = visit.client_name
        form.client_phone = visit.client_phone
        form.issued_on = visit.visited_on
        const discount = Number(visit.discount_amount ?? 0) || 0
        const visited = catalogServices.value.find(item => item.id === visit.service_id)
        addRow('service', { label: visit.service_name, unit_price: (Number(visit.amount) || 0) + discount, duration_minutes: visited && visited.duration_minutes > 0 ? visited.duration_minutes : DEFAULT_SERVICE_MINUTES })
        form.discount = discount
        return
      }
    }

    if (clientId) {
      const client = await clients.get(clientId)
      form.client_id = client.id
      form.client_name = client.name
      form.client_phone = client.phone
    }
  } catch {
    // Sans préremplissage, le formulaire reste utilisable à la main.
  }
})

const FOCUS_ORDER: { key: keyof InvoiceFormErrors; id: string }[] = [
  { key: 'client_name', id: 'f-name' },
  { key: 'client_phone', id: 'f-phone' },
  { key: 'issued_on', id: 'f-date' },
  { key: 'lines', id: 'f-line-0' },
  { key: 'discount', id: 'f-discount' },
  { key: 'delivery_address', id: 'f-address' },
  { key: 'delivery_phone', id: 'f-dphone' },
  { key: 'note', id: 'f-note' }
]

async function focusFirstError() {
  await nextTick()
  const first = FOCUS_ORDER.find(entry => errors.value[entry.key])
  if (first) (document.getElementById(first.id) ?? document.getElementById('f-catalog'))?.focus()
}

async function submit() {
  if (saving.value) return
  formError.value = ''

  const input = {
    client_id: form.client_id,
    client_name: form.client_name,
    client_phone: form.client_phone,
    issued_on: form.issued_on,
    lines: filledLines.value,
    discount: Number(form.discount) || 0,
    note: form.note,
    delivery: form.delivery && hasProducts.value ? { address: form.delivery_address, phone: form.delivery_phone } : null,
    visit_id: form.visit_id,
    order_id: form.order_id
  }

  errors.value = validateInvoiceForm(input)
  if (Object.values(errors.value).some(Boolean)) {
    formError.value = 'Vérifiez les champs signalés.'
    await focusFirstError()
    return
  }

  saving.value = true
  try {
    const created = await invoices.create(input)
    // Démonstration : le « serveur » relie la commande à sa facture. En vrai, l'API le fait grâce à order_id.
    if (config.public.adminMock && form.order_id) markDemoOrderInvoiced(form.order_id, created.id)
    flash.value = `Facture ${created.number} créée.`
    await navigateTo(adminPath(`/factures/${created.id}`))
  } catch (error) {
    if (error instanceof AdminApiError && error.status === 422 && Object.keys(error.fieldErrors).length > 0) {
      errors.value = mapInvoiceApiErrors(error.fieldErrors)
      formError.value = error.message || 'Vérifiez les champs signalés.'
      await focusFirstError()
    } else {
      formError.value = errorText(error, 'La facture n’a pas pu être créée.')
    }
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div>
    <NuxtLink :to="adminPath('/factures')" class="ad-back">
      <AdminIcon name="back" :size="16" />
      Toutes les factures
    </NuxtLink>

    <header class="ad-head">
      <div>
        <p class="ad-eyebrow">Au quotidien</p>
        <h1 class="ad-title" tabindex="-1">Nouvelle <em>facture.</em></h1>
        <p class="ad-lead">Ajoutez ce que le client achète. Le paiement se note ensuite, sur la facture.</p>
      </div>
    </header>

    <div v-if="!isAdmin" class="ad-card ad-empty">
      <h2>Réservé au gérant</h2>
      <p>Seul le gérant fait les factures et suit les paiements.</p>
      <NuxtLink :to="adminPath()" class="ad-btn ad-btn-secondary">Retour au tableau de bord</NuxtLink>
    </div>

    <form v-else class="ad-detail" novalidate :aria-busy="saving" @submit.prevent="submit">
      <div class="ad-detail-main">
        <p v-if="formError" class="ad-alert ad-alert-error" role="alert">{{ formError }}</p>

        <section class="ad-card ad-card-pad" aria-labelledby="f-t-client">
          <h2 id="f-t-client" class="ad-card-title">Le client</h2>

          <div class="ad-user-fields">
            <div class="ad-field">
              <label class="ad-label" for="f-search">Chercher un client enregistrée <small>(facultatif)</small></label>
              <input id="f-search" v-model="clientQuery" type="search" class="ad-input" autocomplete="off" placeholder="Nom ou téléphone">
              <ul v-if="clientMatches.length" class="ad-sessions fa-matches">
                <li v-for="match in clientMatches" :key="match.id">
                  <span><strong>{{ match.name }}</strong><small class="ad-block">{{ match.phone }}</small></span>
                  <button type="button" class="ad-btn ad-btn-secondary ad-btn-sm" @click="pickClient(match)">Choisir</button>
                </li>
              </ul>
              <p v-else-if="form.client_id" class="ad-hint">
                Liée à la fiche du client.
                <button type="button" class="ad-link-btn" @click="forgetClient">Détacher</button>
              </p>
              <p v-else class="ad-hint">Sinon, écrivez simplement son nom ci-dessous.</p>
            </div>

            <div class="ad-when-fields">
              <div class="ad-field" :class="{ 'has-error': errors.client_name }">
                <label class="ad-label" for="f-name">Nom</label>
                <input id="f-name" v-model="form.client_name" class="ad-input" type="text" autocomplete="off" :maxlength="INVOICE_LIMITS.name + 20" :aria-invalid="Boolean(errors.client_name)" :aria-describedby="errors.client_name ? 'f-name-error' : undefined">
                <p v-if="errors.client_name" id="f-name-error" class="ad-error" role="alert">{{ errors.client_name }}</p>
              </div>

              <div class="ad-field" :class="{ 'has-error': errors.client_phone }">
                <label class="ad-label" for="f-phone">Téléphone <small>(facultatif)</small></label>
                <input id="f-phone" v-model="form.client_phone" class="ad-input" type="tel" inputmode="tel" autocomplete="off" :aria-invalid="Boolean(errors.client_phone)" :aria-describedby="errors.client_phone ? 'f-phone-error' : undefined">
                <p v-if="errors.client_phone" id="f-phone-error" class="ad-error" role="alert">{{ errors.client_phone }}</p>
              </div>
            </div>

            <div class="ad-field fa-date" :class="{ 'has-error': errors.issued_on }">
              <label class="ad-label" for="f-date">Date de la facture</label>
              <input id="f-date" v-model="form.issued_on" class="ad-input" type="date" :aria-invalid="Boolean(errors.issued_on)" :aria-describedby="errors.issued_on ? 'f-date-error' : undefined">
              <p v-if="errors.issued_on" id="f-date-error" class="ad-error" role="alert">{{ errors.issued_on }}</p>
            </div>
          </div>
        </section>

        <section class="ad-card ad-card-pad" aria-labelledby="f-t-lines">
          <h2 id="f-t-lines" class="ad-card-title">Ce qu’elle achète</h2>

          <div class="fa-add">
            <div class="ad-field">
              <label class="ad-label" for="f-catalog">Ajouter depuis le catalogue</label>
              <select id="f-catalog" v-model="catalogChoice" class="ad-select ad-select-full" @change="addFromCatalog">
                <option value="">Choisir un soin ou un produit</option>
                <optgroup v-if="catalogServices.length" label="Soins">
                  <option v-for="service in catalogServices" :key="`s${service.id}`" :value="`s:${service.id}`">{{ service.name }}</option>
                </optgroup>
                <optgroup v-if="catalogProducts.length" label="Produits">
                  <option v-for="product in catalogProducts" :key="`p${product.id}`" :value="`p:${product.id}`">{{ product.name }}</option>
                </optgroup>
              </select>
            </div>
            <button type="button" class="ad-btn ad-btn-secondary" :disabled="rows.length >= INVOICE_LIMITS.lines" @click="addFreeRow('service')">
              <AdminIcon name="plus" :size="16" />
              Autre soin
            </button>
            <button type="button" class="ad-btn ad-btn-secondary" :disabled="rows.length >= INVOICE_LIMITS.lines" @click="addFreeRow('product')">
              <AdminIcon name="plus" :size="16" />
              Autre produit
            </button>
          </div>

          <div class="fa-rows" :class="{ 'has-error': errors.lines }">
            <p v-if="rows.length === 0" class="ad-hint">Aucune ligne pour l’instant. Un soin se compte en durée et en prix ; un produit, en quantité.</p>

            <div v-for="(row, index) in rows" :key="row.key" class="fa-row" :class="`is-${row.kind}`">
              <div class="ad-field fa-label">
                <label class="ad-label" :for="`f-line-${index}`">{{ row.kind === 'service' ? 'Soin' : 'Produit' }}</label>
                <input :id="`f-line-${index}`" v-model="row.label" class="ad-input" type="text" autocomplete="off" :maxlength="INVOICE_LIMITS.label + 20" :aria-invalid="Boolean(errors.lines)" :aria-describedby="errors.lines && index === 0 ? 'f-lines-error' : undefined">
              </div>

              <div v-if="row.kind === 'service'" class="ad-field fa-qty">
                <label class="ad-label" :for="`f-dur-${index}`">Durée</label>
                <select :id="`f-dur-${index}`" v-model.number="row.duration_minutes" class="ad-select ad-select-full">
                  <option v-for="minutes in durationChoices(row.duration_minutes)" :key="minutes" :value="minutes">{{ formatDuration(minutes) }}</option>
                </select>
              </div>
              <div v-else class="ad-field fa-qty">
                <label class="ad-label" :for="`f-qty-${index}`">Quantité</label>
                <input :id="`f-qty-${index}`" v-model.number="row.quantity" class="ad-input" type="number" min="1" step="1" inputmode="numeric">
              </div>

              <div class="ad-field fa-price">
                <label class="ad-label" :for="`f-price-${index}`">{{ row.kind === 'service' ? 'Prix' : 'Prix unitaire' }} <small>(F CFA)</small></label>
                <input :id="`f-price-${index}`" v-model.number="row.unit_price" class="ad-input" type="number" min="0" step="1" inputmode="numeric">
                <small v-if="row.kind === 'product' && Number(row.quantity) > 1" class="fa-line-total">Total : {{ formatFcfa(lineTotal({ quantity: Number(row.quantity), unit_price: Number(row.unit_price) })) }}</small>
              </div>

              <button type="button" class="ad-btn ad-btn-secondary ad-btn-sm fa-remove" :aria-label="`Retirer la ligne ${index + 1}`" @click="removeRow(row.key)">Retirer</button>
            </div>
            <p v-if="errors.lines" id="f-lines-error" class="ad-error" role="alert">{{ errors.lines }}</p>
          </div>

          <div class="ad-field fa-discount" :class="{ 'has-error': errors.discount }">
            <label class="ad-label" for="f-discount">Réduction <small>(facultatif, en F CFA)</small></label>
            <input id="f-discount" v-model.number="form.discount" class="ad-input" type="number" min="0" step="1" inputmode="numeric" :aria-invalid="Boolean(errors.discount)" :aria-describedby="errors.discount ? 'f-discount-error' : undefined">
            <p v-if="errors.discount" id="f-discount-error" class="ad-error" role="alert">{{ errors.discount }}</p>
          </div>
        </section>

        <section v-if="hasProducts" class="ad-card ad-card-pad" aria-labelledby="f-t-delivery">
          <h2 id="f-t-delivery" class="ad-card-title">Livraison</h2>

          <label class="fa-check">
            <input v-model="form.delivery" type="checkbox">
            Les produits sont livrés au client
          </label>

          <div v-if="form.delivery" class="ad-user-fields">
            <div class="ad-field" :class="{ 'has-error': errors.delivery_address }">
              <label class="ad-label" for="f-address">Adresse de livraison</label>
              <input id="f-address" v-model="form.delivery_address" class="ad-input" type="text" autocomplete="off" :maxlength="INVOICE_LIMITS.address + 20" :aria-invalid="Boolean(errors.delivery_address)" :aria-describedby="errors.delivery_address ? 'f-address-error' : undefined">
              <p v-if="errors.delivery_address" id="f-address-error" class="ad-error" role="alert">{{ errors.delivery_address }}</p>
            </div>
            <div class="ad-field" :class="{ 'has-error': errors.delivery_phone }">
              <label class="ad-label" for="f-dphone">Téléphone pour la livraison</label>
              <input id="f-dphone" v-model="form.delivery_phone" class="ad-input" type="tel" inputmode="tel" autocomplete="off" :aria-invalid="Boolean(errors.delivery_phone)" :aria-describedby="errors.delivery_phone ? 'f-dphone-error' : undefined">
              <p v-if="errors.delivery_phone" id="f-dphone-error" class="ad-error" role="alert">{{ errors.delivery_phone }}</p>
            </div>
          </div>
        </section>
      </div>

      <div class="ad-detail-side">
        <section class="ad-card ad-card-pad" aria-labelledby="f-t-total">
          <h2 id="f-t-total" class="ad-card-title">Total</h2>

          <dl class="ad-facts">
            <div>
              <dt>Lignes</dt>
              <dd>{{ formatFcfa(subtotal) }}</dd>
            </div>
            <div>
              <dt>Réduction</dt>
              <dd>{{ Number(form.discount) > 0 ? `− ${formatFcfa(Number(form.discount))}` : '—' }}</dd>
            </div>
            <div class="ad-wide">
              <dt>Net à payer</dt>
              <dd class="fa-net">{{ formatFcfa(total) }}</dd>
            </div>
          </dl>

          <div class="ad-field" :class="{ 'has-error': errors.note }">
            <label class="ad-label" for="f-note">Note <small>(facultatif, imprimée sur la facture)</small></label>
            <textarea id="f-note" v-model="form.note" class="ad-textarea ad-textarea-short" :maxlength="INVOICE_LIMITS.note" :aria-invalid="Boolean(errors.note)" />
            <p v-if="errors.note" class="ad-error" role="alert">{{ errors.note }}</p>
          </div>

          <div class="fa-actions">
            <button type="submit" class="ad-btn ad-btn-primary" :disabled="saving">{{ saving ? 'Création…' : 'Créer la facture' }}</button>
            <NuxtLink :to="adminPath('/factures')" class="ad-btn ad-btn-secondary">Annuler</NuxtLink>
          </div>
        </section>
      </div>
    </form>
  </div>
</template>

<style scoped>
.fa-add { display: grid; align-items: end; gap: 10px 12px; grid-template-columns: minmax(0, 1fr) auto auto; }
.fa-rows { display: grid; container-type: inline-size; gap: 10px; }
.fa-row { display: grid; align-items: start; gap: 8px 12px; grid-template-columns: minmax(0, 1fr) 118px 158px auto; padding-bottom: 12px; border-bottom: 1px solid var(--ad-line); }
.fa-row .ad-field { margin: 0; }
.fa-row .ad-label { font-size: .82rem; }
.fa-row .ad-select { min-width: 0; }
.fa-remove { align-self: start; margin-top: 26px; }
.fa-line-total { color: var(--ad-muted); font-size: .8rem; font-variant-numeric: tabular-nums; }
.fa-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; }
.fa-date { max-width: 260px; }
.fa-discount { max-width: 260px; }
.fa-matches { margin-top: 8px; }
.fa-check { display: flex; align-items: center; gap: 10px; cursor: pointer; }
.fa-check input { width: 20px; height: 20px; accent-color: var(--ad-primary); }
.fa-net { font-family: var(--font-display); font-size: 1.5rem; }
.ad-link-btn { border: 0; background: none; color: var(--ad-primary); cursor: pointer; font: inherit; text-decoration: underline; padding: 0; }
@container (max-width: 560px) {
  .fa-row { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) auto; }
  .fa-label { grid-column: 1 / -1; }
}
@media (max-width: 760px) {
  .fa-add { grid-template-columns: 1fr 1fr; }
  .fa-add > .ad-field { grid-column: 1 / -1; }
}
</style>

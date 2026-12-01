<script setup lang="ts">
import { AdminApiError, useAdminApi } from '~/services/admin-api'
import type { AdminInvoice, InvoiceDocKind, PaymentMethodId } from '~/types/admin'
import { PAYMENT_METHODS, paymentLabel, paymentMethod } from '~/data/paymentMethods'
import { availableDocuments, DOC_LABELS, INVOICE_LIMITS, invoiceStatusInfo } from '~/utils/invoices'

definePageMeta({ layout: 'admin' })
useSeoMeta({ title: 'Facture' })

const route = useRoute()
const { user } = useAuth()
const { invoices } = useAdminApi()

const isAdmin = computed(() => user.value?.role === 'admin')

const flash = useState<string>('ad-flash', () => '')
const notice = ref(flash.value)
flash.value = ''

const invoiceId = Number(String(route.params.id))
const invalidId = !Number.isInteger(invoiceId) || invoiceId < 1

const item = ref<AdminInvoice | null>(null)
const loading = ref(!invalidId && isAdmin.value)
const loadError = ref(invalidId ? 'Cette facture n’existe pas ou a été supprimée.' : '')
const errorMessage = ref('')
const saving = ref<'pay' | 'cancel' | null>(null)

onMounted(async () => {
  if (invalidId || !isAdmin.value) return
  try {
    item.value = await invoices.get(invoiceId)
  } catch (error) {
    loadError.value = errorText(error, 'Cette facture ne peut pas être chargée pour le moment.')
  } finally {
    loading.value = false
  }
})

/* ---------- Document affiché ---------- */

const docs = computed(() => (item.value ? availableDocuments(item.value) : []))
const wanted = ref<InvoiceDocKind>('facture')
const doc = computed<InvoiceDocKind>(() => (docs.value.includes(wanted.value) ? wanted.value : 'facture'))

const status = computed(() => invoiceStatusInfo(item.value?.status ?? ''))

function printDoc() {
  window.print()
}

/* ---------- Paiement ---------- */

const pay = reactive({ method: '' as PaymentMethodId | '', reference: '', paid_on: todayIso() })
const payError = ref('')
const selectedMethod = computed(() => paymentMethod(pay.method))

async function submitPayment() {
  if (saving.value || !item.value) return
  payError.value = ''
  errorMessage.value = ''

  if (!pay.method) {
    payError.value = 'Choisissez comment le client a payé.'
    return
  }
  if (pay.reference.length > INVOICE_LIMITS.reference) {
    payError.value = `La référence est trop longue (${INVOICE_LIMITS.reference} caractères au maximum).`
    return
  }

  saving.value = 'pay'
  try {
    item.value = await invoices.pay(item.value.id, { method: pay.method, reference: selectedMethod.value?.hasReference ? pay.reference : '', paid_on: pay.paid_on })
    notice.value = `Paiement enregistré : ${paymentLabel(item.value.payment_method)}. Le reçu est disponible.`
    wanted.value = 'recu'
  } catch (error) {
    if (error instanceof AdminApiError && error.fieldErrors.paid_on?.[0]) payError.value = error.fieldErrors.paid_on[0]
    else errorMessage.value = errorText(error, 'Le paiement n’a pas pu être enregistré.')
  } finally {
    saving.value = null
  }
}

/* ---------- Annulation ---------- */

const confirmCancel = ref(false)
const keepButton = ref<HTMLButtonElement | null>(null)

async function askCancel() {
  confirmCancel.value = true
  await nextTick()
  keepButton.value?.focus()
}

async function doCancel() {
  confirmCancel.value = false
  if (saving.value || !item.value) return
  saving.value = 'cancel'
  errorMessage.value = ''
  try {
    item.value = await invoices.cancel(item.value.id)
    wanted.value = 'facture'
    notice.value = 'La facture est annulée.'
  } catch (error) {
    errorMessage.value = errorText(error, 'La facture n’a pas pu être annulée.')
  } finally {
    saving.value = null
  }
}

function closeOnEscape(event: KeyboardEvent) {
  if (event.key === 'Escape' && confirmCancel.value) confirmCancel.value = false
}
onMounted(() => window.addEventListener('keydown', closeOnEscape))
onBeforeUnmount(() => window.removeEventListener('keydown', closeOnEscape))
</script>

<template>
  <div>
    <NuxtLink :to="adminPath('/factures')" class="ad-back no-print">
      <AdminIcon name="back" :size="16" />
      Toutes les factures
    </NuxtLink>

    <div v-if="!isAdmin" class="ad-card ad-empty">
      <h2>Réservé au gérant</h2>
      <p>Seul le gérant fait les factures et suit les paiements.</p>
      <NuxtLink :to="adminPath()" class="ad-btn ad-btn-secondary">Retour au tableau de bord</NuxtLink>
    </div>

    <p v-else-if="loading" class="ad-loading">Chargement de la facture…</p>

    <div v-else-if="loadError || !item" class="ad-empty">
      <h2>Facture introuvable.</h2>
      <p>{{ loadError || 'Cette facture n’existe pas ou a été supprimée.' }}</p>
      <NuxtLink :to="adminPath('/factures')" class="ad-btn ad-btn-primary">Retour aux factures</NuxtLink>
    </div>

    <template v-else>
      <header class="ad-head no-print">
        <div>
          <p class="ad-eyebrow">Facturation</p>
          <h1 class="ad-title" tabindex="-1">{{ item.number }}</h1>
          <p class="ad-lead ad-status-line">
            <span class="ad-badge" :class="`ad-badge-${status.badge}`">{{ status.label }}</span>
            <span>{{ item.client_name }} · {{ formatFcfa(item.total) }}</span>
          </p>
        </div>

        <button type="button" class="ad-btn ad-btn-primary" @click="printDoc">Imprimer ce document</button>
      </header>

      <p v-if="notice" class="ad-alert ad-alert-ok no-print" role="status">{{ notice }}</p>
      <p v-if="errorMessage" class="ad-alert ad-alert-error no-print" role="alert">{{ errorMessage }}</p>

      <div class="ad-detail">
        <div class="ad-detail-main">
          <div v-if="docs.length > 1" class="ad-chips no-print" role="group" aria-label="Document à afficher">
            <button
              v-for="kind in docs"
              :key="kind"
              type="button"
              class="ad-chip"
              :class="{ 'is-active': doc === kind }"
              :aria-pressed="doc === kind"
              @click="wanted = kind"
            >
              {{ DOC_LABELS[kind].short }}
            </button>
          </div>

          <!-- Le document : ce qui s'imprime -->
          <InvoiceDocument :item="item" :doc="doc" />
        </div>

        <div class="ad-detail-side no-print">
          <section v-if="item.status === 'unpaid'" class="ad-card ad-card-pad" aria-labelledby="fp-pay">
            <h2 id="fp-pay" class="ad-card-title">Enregistrer le paiement</h2>

            <fieldset class="fp-methods">
              <legend class="ad-label">Comment a-t-elle payé ?</legend>
              <label v-for="method in PAYMENT_METHODS" :key="method.id" class="fp-method" :class="{ on: pay.method === method.id }">
                <input v-model="pay.method" type="radio" name="payment-method" :value="method.id">
                {{ method.label }}
              </label>
            </fieldset>

            <div v-if="selectedMethod?.hasReference" class="ad-field">
              <label class="ad-label" for="fp-ref">Référence <small>(facultatif)</small></label>
              <input id="fp-ref" v-model="pay.reference" class="ad-input" type="text" autocomplete="off" :maxlength="INVOICE_LIMITS.reference + 10">
              <p class="ad-hint">{{ selectedMethod.referenceHint }}</p>
            </div>

            <div class="ad-field">
              <label class="ad-label" for="fp-date">Date du paiement</label>
              <input id="fp-date" v-model="pay.paid_on" class="ad-input" type="date">
            </div>

            <p v-if="payError" class="ad-error" role="alert">{{ payError }}</p>

            <div>
              <button type="button" class="ad-btn ad-btn-primary" :disabled="saving !== null" @click="submitPayment">
                {{ saving === 'pay' ? 'Enregistrement…' : 'Enregistrer le paiement' }}
              </button>
            </div>
          </section>

          <section v-else-if="item.status === 'paid'" class="ad-card ad-card-pad" aria-labelledby="fp-paid">
            <h2 id="fp-paid" class="ad-card-title">Paiement</h2>
            <dl class="ad-facts">
              <div>
                <dt>Moyen</dt>
                <dd>{{ paymentLabel(item.payment_method) }}</dd>
              </div>
              <div>
                <dt>Date</dt>
                <dd>{{ item.paid_on ? formatShortDate(item.paid_on) : '—' }}</dd>
              </div>
              <div v-if="item.payment_reference" class="ad-wide">
                <dt>Référence</dt>
                <dd>{{ item.payment_reference }}</dd>
              </div>
            </dl>
            <p class="ad-hint">Choisissez « Reçu » à gauche pour l’imprimer.</p>
          </section>

          <section v-if="item.status === 'unpaid'" class="ad-card ad-card-pad" aria-labelledby="fp-cancel">
            <h2 id="fp-cancel" class="ad-card-title">Annuler</h2>
            <p class="ad-hint">Une facture annulée reste dans la liste, mais ne peut plus être payée.</p>
            <div>
              <button type="button" class="ad-btn ad-btn-danger" :disabled="saving !== null" @click="askCancel">Annuler la facture</button>
            </div>
          </section>
        </div>
      </div>
    </template>

    <div v-if="confirmCancel" class="ad-modal-back no-print" @click.self="confirmCancel = false">
      <div class="ad-modal" role="dialog" aria-modal="true" aria-labelledby="fp-cancel-title">
        <h2 id="fp-cancel-title">Annuler cette facture ?</h2>
        <p>La facture {{ item?.number }} sera marquée « Annulée ». Vous ne pourrez plus enregistrer de paiement dessus.</p>
        <div class="ad-modal-actions">
          <button ref="keepButton" type="button" class="ad-btn ad-btn-secondary" @click="confirmCancel = false">La garder</button>
          <button type="button" class="ad-btn ad-btn-danger" @click="doCancel">Oui, l’annuler</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.fp-methods { display: grid; gap: 8px; margin: 0 0 14px; border: 0; padding: 0; }
.fp-method {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 48px;
  border: 1px solid var(--ad-line-strong);
  border-radius: 14px;
  background: var(--ad-surface);
  cursor: pointer;
  padding: 10px 14px;
}
.fp-method.on { border-color: var(--ad-primary); box-shadow: 0 0 0 2px var(--ad-primary) inset; }
.fp-method input { width: 20px; height: 20px; accent-color: var(--ad-primary); }
.fp-method:has(:focus-visible) { outline: 3px solid var(--ad-focus); outline-offset: 2px; }
</style>

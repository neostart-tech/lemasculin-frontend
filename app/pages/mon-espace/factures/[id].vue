<script setup lang="ts">
import { AccountApiError, useAccountApi } from '~/services/account-api'
import type { AdminInvoice, InvoiceDocKind } from '~/types/admin'
import { availableDocuments, DOC_LABELS, invoiceStatusInfo } from '~/utils/invoices'

definePageMeta({ middleware: 'client-area' })
useSeoMeta({ title: 'Ma facture', robots: 'noindex' })

const route = useRoute()
const { invoice: loadInvoice } = useAccountApi()
const { isStaff } = useAuth()

const invoiceId = Number(String(route.params.id))
const invalidId = !Number.isInteger(invoiceId) || invoiceId < 1

const item = ref<AdminInvoice | null>(null)
const loading = ref(!invalidId)
const loadError = ref(invalidId ? 'Cette facture n’existe pas.' : '')

onMounted(async () => {
  if (invalidId || isStaff.value) {
    loading.value = false
    return
  }
  try {
    item.value = await loadInvoice(invoiceId)
  } catch (error) {
    loadError.value = error instanceof AccountApiError && error.status === 404
      ? 'Cette facture n’existe pas ou n’est pas la vôtre.'
      : error instanceof AccountApiError ? error.message : 'Cette facture ne peut pas être chargée pour le moment.'
  } finally {
    loading.value = false
  }
})

const docs = computed(() => (item.value ? availableDocuments(item.value) : []))
const wanted = ref<InvoiceDocKind>('facture')
const doc = computed<InvoiceDocKind>(() => (docs.value.includes(wanted.value) ? wanted.value : 'facture'))
const status = computed(() => invoiceStatusInfo(item.value?.status ?? ''))

function printDoc() {
  window.print()
}
</script>

<template>
  <section class="acc-page">
    <div class="container">
      <p v-if="isStaff" class="acc-notice">Cette page est réservée aux clients. <NuxtLink :to="adminPath('/factures')" class="acc-action">Voir les factures dans l’administration</NuxtLink></p>
      <p v-else-if="loading" class="acc-loading" role="status">Chargement de la facture…</p>

      <div v-else-if="loadError || !item" class="acc-error-card" role="alert">
        <p>{{ loadError }}</p>
        <NuxtLink to="/mon-espace" class="button button-primary">Retour à Mon espace</NuxtLink>
      </div>

      <template v-else>
        <header class="acc-head no-print">
          <div class="acc-head-main">
            <p class="eyebrow">Mes factures</p>
            <h1>{{ item.number }}</h1>
            <p class="acc-muted"><span class="acc-pill" :class="`is-${status.badge}`">{{ status.label }}</span></p>
          </div>

          <div class="acc-head-actions">
            <NuxtLink to="/mon-espace" class="button button-ghost">Retour à Mon espace</NuxtLink>
            <button type="button" class="button button-primary" @click="printDoc">Imprimer ce document</button>
          </div>
        </header>

        <div v-if="docs.length > 1" class="acc-doc-bar no-print">
          <div class="acc-chips" role="group" aria-label="Document à afficher">
            <button
              v-for="kind in docs"
              :key="kind"
              type="button"
              class="acc-chip"
              :class="{ 'is-active': doc === kind }"
              :aria-pressed="doc === kind"
              @click="wanted = kind"
            >
              {{ DOC_LABELS[kind].short }}
            </button>
          </div>
        </div>

        <InvoiceDocument :item="item" :doc="doc" />
      </template>
    </div>
  </section>
</template>

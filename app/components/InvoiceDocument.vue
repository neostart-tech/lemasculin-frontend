<script setup lang="ts">
import type { AdminInvoice, InvoiceDocKind } from '~/types/admin'
import { formatDuration } from '~/utils/adminFormat'
import { DOC_LABELS, documentNumber, invoiceStatusInfo, lineTotal, linesSubtotal } from '~/utils/invoices'
import { paymentLabel } from '~/data/paymentMethods'

/**
 * Un document de facturation (facture ou reçu de paiement), tel qu'il s'affiche et s'imprime.
 * Utilisé par l'admin et par « Mon espace » : un seul modèle, donc le même document des deux côtés.
 */
const props = defineProps<{ item: AdminInvoice; doc: InvoiceDocKind }>()

const site = useSiteInfo()
const subtotal = computed(() => linesSubtotal(props.item.lines))
const status = computed(() => invoiceStatusInfo(props.item.status))
</script>

<template>
  <article class="ad-doc" :aria-label="`${DOC_LABELS[doc].title} ${documentNumber(item, doc)}`">
    <header class="fd-head">
      <div class="fd-brand">
        <img src="/brand/logo-masculin.png" alt="" width="64" height="42">
        <div>
          <strong>Le Masculin</strong>
          <span v-if="site.address.value">{{ site.address.value }}</span>
          <span v-if="site.phone.value">{{ site.phone.value }}</span>
        </div>
      </div>

      <div class="fd-ref">
        <h2>{{ DOC_LABELS[doc].title }}</h2>
        <p><strong>N° {{ documentNumber(item, doc) }}</strong></p>
        <p v-if="doc === 'recu'">Pour la facture {{ item.number }}</p>
        <p>Date : {{ formatLongDate(doc === 'recu' && item.paid_on ? item.paid_on : item.issued_on) }}</p>
      </div>
    </header>

    <section class="fd-parties">
      <div>
        <h3>Client</h3>
        <p><strong>{{ item.client_name }}</strong></p>
        <p v-if="item.client_phone">Tél. {{ item.client_phone }}</p>
        <p v-if="item.delivery">Livraison : {{ item.delivery.address }}</p>
        <p v-if="item.delivery">Contact livraison : {{ item.delivery.phone }}</p>
      </div>
      <div>
        <h3>Statut</h3>
        <p><strong>{{ status.label }}</strong></p>
        <p v-if="item.status === 'paid'">Payée le {{ formatLongDate(item.paid_on ?? item.issued_on) }}</p>
      </div>
    </section>

    <!-- Un soin se lit en durée, un produit en quantité × prix. -->
    <table class="fd-table">
      <thead>
        <tr>
          <th scope="col">Désignation</th>
          <th scope="col" class="fd-num">Durée ou quantité</th>
          <th scope="col" class="fd-num">Montant</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="(line, index) in item.lines" :key="index">
          <td>{{ line.label }}</td>
          <td class="fd-num">
            <template v-if="line.kind === 'service'">{{ formatDuration(line.duration_minutes ?? 0) }}</template>
            <template v-else>{{ line.quantity }} × {{ formatFcfa(line.unit_price) }}</template>
          </td>
          <td class="fd-num">{{ formatFcfa(lineTotal(line)) }}</td>
        </tr>
      </tbody>
    </table>

    <dl class="fd-totals">
      <div v-if="item.discount > 0">
        <dt>Total des lignes</dt>
        <dd>{{ formatFcfa(subtotal) }}</dd>
      </div>
      <div v-if="item.discount > 0">
        <dt>Réduction</dt>
        <dd>− {{ formatFcfa(item.discount) }}</dd>
      </div>
      <div class="fd-net">
        <dt>{{ doc === 'recu' ? 'Montant reçu' : 'Net à payer' }}</dt>
        <dd>{{ formatFcfa(item.total) }}</dd>
      </div>
    </dl>

    <p v-if="doc === 'recu'" class="fd-pay">
      Payé par <strong>{{ paymentLabel(item.payment_method) }}</strong>
      <template v-if="item.payment_reference"> · Référence : {{ item.payment_reference }}</template>
    </p>

    <p v-if="item.note" class="fd-note">{{ item.note }}</p>
    <p v-if="item.status === 'cancelled'" class="fd-cancel">Facture annulée.</p>
  </article>
</template>

<style scoped>
.ad-doc { display: grid; gap: 22px; border: 1px solid var(--ad-line, #e6ddd2); border-radius: 18px; background: #fff; box-shadow: var(--ad-shadow, none); color: #1a1208; padding: clamp(18px, 4vw, 40px); }
.fd-head { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: 18px; border-bottom: 2px solid #1a1208; padding-bottom: 18px; }
.fd-brand { display: flex; align-items: center; gap: 14px; }
.fd-brand div { display: grid; gap: 2px; font-size: .92rem; }
.fd-brand strong { font-family: var(--font-display); font-size: 1.3rem; }
.fd-ref { margin-left: auto; text-align: right; }
.fd-ref h2 { margin: 0 0 4px; font-family: var(--font-display); font-size: 1.6rem; font-weight: 600; }
.fd-ref p { margin: 0; font-size: .95rem; }
.fd-parties { display: grid; gap: 18px; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); }
.fd-parties h3 { margin: 0 0 6px; color: #5b6066; font-size: .78rem; font-weight: 700; letter-spacing: .1em; text-transform: uppercase; }
.fd-parties p { margin: 0; font-size: .96rem; }
.fd-table { width: 100%; border-collapse: collapse; font-size: .95rem; }
.fd-table th { border-bottom: 1px solid #1a1208; padding: 8px 6px; font-size: .78rem; letter-spacing: .08em; text-align: left; text-transform: uppercase; }
.fd-table td { border-bottom: 1px solid #e6ddd2; padding: 10px 6px; }
.fd-num, .fd-table th.fd-num { text-align: right; white-space: nowrap; }
.fd-totals { display: grid; gap: 6px; margin: 0; margin-left: auto; min-width: min(320px, 100%); }
.fd-totals div { display: flex; justify-content: space-between; gap: 24px; }
.fd-totals dt, .fd-totals dd { margin: 0; }
.fd-net { border-top: 2px solid #1a1208; padding-top: 8px; font-size: 1.2rem; font-weight: 700; }
.fd-pay { margin: 0; font-size: .98rem; }
.fd-note { margin: 0; color: #5b6066; font-size: .9rem; white-space: pre-line; }
.fd-cancel { margin: 0; color: #a1262f; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; }

@media print {
  .ad-doc { border: 0; border-radius: 0; box-shadow: none; padding: 0; }
}
</style>

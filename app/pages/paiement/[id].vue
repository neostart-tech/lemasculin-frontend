<script setup lang="ts">
import { demoPaymentToken, OrderApiError, useSimulatedPayment } from '~/services/order-api'
import type { Order } from '~/types/order'
import { paymentLabel } from '~/data/paymentMethods'

/**
 * Page de paiement SIMULÉE : elle n'existe qu'en démonstration (NUXT_PUBLIC_ADMIN_MOCK=true) et remplace la page de l'agrégateur.
 * En vrai, le client quitte le site pour l'agrégateur, puis revient sur /mon-espace/commandes/{id}?paiement=retour ;
 * c'est le serveur (webhook de l'agrégateur) qui confirme le paiement, jamais cette page ni le navigateur.
 */
definePageMeta({ middleware: 'client-area' })
useSeoMeta({ title: 'Paiement', robots: 'noindex' })

const config = useRuntimeConfig()
const route = useRoute()
const { get, settle } = useSimulatedPayment()

const orderId = Number(String(route.params.id))
const demo = Boolean(config.public.adminMock)
const invalidId = !Number.isInteger(orderId) || orderId < 1

if (!demo) {
  throw createError({ statusCode: 404, message: 'Page introuvable', fatal: true })
}

const order = ref<Order | null>(null)
const loading = ref(!invalidId)
const error = ref(invalidId ? 'Cette commande n’existe pas.' : '')
const busy = ref(false)

onMounted(async () => {
  if (invalidId) return
  try {
    order.value = await get(orderId)
  } catch (err) {
    error.value = err instanceof OrderApiError ? err.message : 'Cette commande ne peut pas être chargée.'
  } finally {
    loading.value = false
  }
})

async function finish(outcome: 'success' | 'failure') {
  if (busy.value) return
  busy.value = true
  error.value = ''
  try {
    await settle(orderId, outcome)
    // Comme l'agrégateur : l'adresse de retour porte un jeton, que la page de la commande retire de l'adresse et fait vérifier par le serveur.
    await navigateTo({ path: `/mon-espace/commandes/${orderId}`, query: { paiement: 'retour', token: demoPaymentToken(orderId, outcome) } })
  } catch (err) {
    error.value = err instanceof OrderApiError ? err.message : 'Le paiement n’a pas pu être simulé.'
    busy.value = false
  }
}
</script>

<template>
  <section class="acc-page">
    <div class="container">
      <p v-if="loading" class="acc-loading" role="status">Chargement du paiement…</p>

      <div v-else-if="!order" class="acc-error-card" role="alert">
        <p>{{ error || 'Cette commande ne peut pas être chargée.' }}</p>
        <NuxtLink to="/mon-espace/commandes" class="button button-primary">Mes commandes</NuxtLink>
      </div>

      <div v-else class="pay-card">
        <p class="eyebrow">Paiement</p>
        <h1>{{ order.number }}</h1>
        <p class="pay-amount">{{ formatFcfa(order.total) }}</p>
        <p class="acc-muted">Moyen choisi : {{ paymentLabel(order.payment_method) }}</p>

        <template v-if="order.status === 'pending_payment'">
          <p class="acc-muted">Cette page remplace la page de l’opérateur de paiement. Choisissez le résultat à simuler.</p>

          <p v-if="error" class="co-error" role="alert">{{ error }}</p>

          <div class="pay-actions">
            <button type="button" class="button button-primary" :disabled="busy" @click="finish('success')">Simuler un paiement réussi</button>
            <button type="button" class="button button-secondary" :disabled="busy" @click="finish('failure')">Simuler un paiement refusé</button>
            <NuxtLink :to="`/mon-espace/commandes/${order.id}`" class="acc-action">Abandonner et revenir à ma commande</NuxtLink>
          </div>
        </template>

        <template v-else>
          <p class="acc-muted">Cette commande n’attend plus de paiement.</p>
          <NuxtLink :to="`/mon-espace/commandes/${order.id}`" class="button button-primary">Voir ma commande</NuxtLink>
        </template>
      </div>
    </div>
  </section>
</template>

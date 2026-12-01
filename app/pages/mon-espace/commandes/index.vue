<script setup lang="ts">
import { OrderApiError, useOrderApi } from '~/services/order-api'
import type { Order } from '~/types/order'
import { orderDay, orderStatusInfo } from '~/utils/orders'

definePageMeta({ middleware: 'client-area' })
useSeoMeta({ title: 'Mes commandes', description: 'Vos commandes de la boutique.', robots: 'noindex' })

const { isStaff } = useAuth()
const { list } = useOrderApi()

const orders = ref<Order[]>([])
const loading = ref(true)
const loadError = ref('')

async function load() {
  if (isStaff.value) {
    loading.value = false
    return
  }
  loading.value = true
  loadError.value = ''
  try {
    orders.value = await list()
  } catch (error) {
    loadError.value = error instanceof OrderApiError ? error.message : 'Vos commandes ne peuvent pas être chargées pour le moment.'
  } finally {
    loading.value = false
  }
}

onMounted(load)

const itemsCount = (order: Order) => order.lines.reduce((sum, line) => sum + line.quantity, 0)
</script>

<template>
  <section class="acc-page">
    <div class="container">
      <div v-if="isStaff" class="acc-card">
        <p class="eyebrow">Mes commandes</p>
        <h1>Compte de l’équipe</h1>
        <p>Les commandes de la boutique sont suivies dans l’administration.</p>
        <div class="login-actions">
          <NuxtLink :to="adminPath('/commandes')" class="button button-primary login-primary-action">Ouvrir les commandes</NuxtLink>
        </div>
      </div>

      <template v-else>
        <header class="acc-head">
          <div class="acc-head-main">
            <p class="eyebrow">Mon espace</p>
            <h1>Mes commandes</h1>
            <p class="acc-muted">Retrouvez ici vos achats de la boutique et leur avancement.</p>
          </div>

          <div class="acc-head-actions">
            <NuxtLink to="/boutique" class="button button-primary">Boutique</NuxtLink>
            <NuxtLink to="/mon-espace" class="button button-ghost">Retour à Mon espace</NuxtLink>
          </div>
        </header>

        <p v-if="loading" class="acc-loading" role="status">Chargement de vos commandes…</p>

        <div v-else-if="loadError" class="acc-error-card" role="alert">
          <p>{{ loadError }}</p>
          <button type="button" class="button button-primary" @click="load">Réessayer</button>
        </div>

        <section v-else class="acc-card" aria-labelledby="orders-title">
          <h2 id="orders-title">Mes commandes</h2>

          <ul v-if="orders.length" class="acc-list">
            <li v-for="order in orders" :key="order.id" class="acc-item">
              <div>
                <strong>{{ order.number }}</strong>
                <span>{{ formatLongDate(orderDay(order)) }} · {{ itemsCount(order) }} article{{ itemsCount(order) > 1 ? 's' : '' }} · {{ formatFcfa(order.total) }}</span>
                <span>{{ order.reception === 'delivery' ? 'Livraison' : 'Retrait au salon' }}</span>
              </div>
              <div class="acc-item-side">
                <span class="acc-pill" :class="`is-${orderStatusInfo(order.status, order.reception).badge}`">{{ orderStatusInfo(order.status, order.reception).label }}</span>
                <NuxtLink :to="`/mon-espace/commandes/${order.id}`" class="acc-action">Voir</NuxtLink>
              </div>
            </li>
          </ul>
          <template v-else>
            <p class="acc-muted">Aucune commande pour le moment.</p>
            <NuxtLink to="/boutique" class="acc-action">Découvrir la boutique</NuxtLink>
          </template>
        </section>
      </template>
    </div>
  </section>
</template>

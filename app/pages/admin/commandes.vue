<template>
  <div class="space-y-6">
    <!-- Header -->
    <div>
      <h1 class="text-3xl font-bold text-teal-600">Commandes</h1>
      <p class="text-gray-600">Gérez les commandes clients</p>
    </div>

    <!-- Stats -->
    <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
      <div class="bg-white border-l-4 border-teal-600 rounded-lg p-4 shadow">
        <p class="text-gray-600 text-sm">Total</p>
        <p class="text-2xl font-bold text-teal-600">{{ orders.length }}</p>
      </div>
      <div class="bg-white border-l-4 border-orange-500 rounded-lg p-4 shadow">
        <p class="text-gray-600 text-sm">En Attente</p>
        <p class="text-2xl font-bold text-orange-500">{{ pending }}</p>
      </div>
      <div class="bg-white border-l-4 border-green-600 rounded-lg p-4 shadow">
        <p class="text-gray-600 text-sm">Livrées</p>
        <p class="text-2xl font-bold text-green-600">{{ delivered }}</p>
      </div>
      <div class="bg-white border-l-4 border-teal-600 rounded-lg p-4 shadow">
        <p class="text-gray-600 text-sm">Revenu</p>
        <p class="text-2xl font-bold text-teal-600">{{ totalRevenue }}€</p>
      </div>
    </div>

    <!-- Filters -->
    <div class="flex gap-3 flex-wrap">
      <input 
        v-model="search"
        type="text" 
        placeholder="Rechercher..." 
        class="flex-1 min-w-[200px] px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-teal-600"
      />
      <select v-model="filterStatus" class="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-teal-600">
        <option value="">Tous les statuts</option>
        <option value="En attente">En attente</option>
        <option value="Confirmée">Confirmée</option>
        <option value="Livrée">Livrée</option>
      </select>
    </div>

    <!-- Table -->
    <div class="bg-white rounded-lg shadow overflow-hidden">
      <table class="w-full">
        <thead class="bg-gray-50 border-b">
          <tr>
            <th class="px-6 py-3 text-left text-sm font-semibold text-gray-700">Commande</th>
            <th class="px-6 py-3 text-left text-sm font-semibold text-gray-700">Client</th>
            <th class="px-6 py-3 text-left text-sm font-semibold text-gray-700">Date</th>
            <th class="px-6 py-3 text-left text-sm font-semibold text-gray-700">Montant</th>
            <th class="px-6 py-3 text-left text-sm font-semibold text-gray-700">Statut</th>
            <th class="px-6 py-3 text-right text-sm font-semibold text-gray-700">Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="order in filtered" :key="order.id" class="border-b hover:bg-gray-50">
            <td class="px-6 py-4 text-sm font-semibold text-teal-600">#{{ order.id }}</td>
            <td class="px-6 py-4 text-sm text-gray-900">{{ order.customer }}</td>
            <td class="px-6 py-4 text-sm text-gray-600">{{ order.date }}</td>
            <td class="px-6 py-4 text-sm font-semibold text-orange-500">{{ order.amount }}€</td>
            <td class="px-6 py-4 text-sm">
              <select 
                :value="order.status"
                @change="updateStatus(order.id, $event.target.value)"
                :class="['px-2 py-1 rounded text-xs font-semibold border-0', statusClass(order.status)]"
              >
                <option value="En attente">En attente</option>
                <option value="Confirmée">Confirmée</option>
                <option value="Livrée">Livrée</option>
              </select>
            </td>
            <td class="px-6 py-4 text-right">
              <button @click="viewOrder(order)" class="text-blue-600 hover:text-blue-800">
                <Icon name="lucide:eye" class="w-4 h-4" />
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'

definePageMeta({ layout: 'dashboard' })

const search = ref('')
const filterStatus = ref('')

const orders = ref([
  { id: 'CMD001', customer: 'Jean Dupont', date: '2026-04-20', amount: 89.99, status: 'Livrée' },
  { id: 'CMD002', customer: 'Marie Martin', date: '2026-04-19', amount: 124.50, status: 'Confirmée' },
  { id: 'CMD003', customer: 'Pierre Bernard', date: '2026-04-18', amount: 56.00, status: 'En attente' }
])

const pending = computed(() => orders.value.filter(o => o.status === 'En attente').length)
const delivered = computed(() => orders.value.filter(o => o.status === 'Livrée').length)
const totalRevenue = computed(() => orders.value.reduce((sum, o) => sum + o.amount, 0).toFixed(2))

const filtered = computed(() => {
  return orders.value.filter(o => {
    const matchSearch = o.id.includes(search.value.toUpperCase()) || o.customer.toLowerCase().includes(search.value.toLowerCase())
    const matchStatus = !filterStatus.value || o.status === filterStatus.value
    return matchSearch && matchStatus
  })
})

const statusClass = (status) => {
  const classes = {
    'En attente': 'bg-yellow-100 text-yellow-800',
    'Confirmée': 'bg-blue-100 text-blue-800',
    'Livrée': 'bg-green-100 text-green-800'
  }
  return classes[status] || 'bg-gray-100 text-gray-800'
}

const updateStatus = (id, status) => {
  const order = orders.value.find(o => o.id === id)
  if (order) order.status = status
}

const viewOrder = (order) => {
  alert(`Commande ${order.id} - ${order.customer} - ${order.amount}€`)
}
</script>

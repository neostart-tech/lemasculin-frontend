<template>
  <div class="space-y-6">
    <!-- Header -->
    <div>
      <h1 class="text-3xl font-bold text-teal-600">Réservations</h1>
      <p class="text-gray-600">Gérez les réservations de services</p>
    </div>

    <!-- Stats -->
    <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
      <div class="bg-white border-l-4 border-teal-600 rounded-lg p-4 shadow">
        <p class="text-gray-600 text-sm">Total</p>
        <p class="text-2xl font-bold text-teal-600">{{ reservations.length }}</p>
      </div>
      <div class="bg-white border-l-4 border-green-600 rounded-lg p-4 shadow">
        <p class="text-gray-600 text-sm">Confirmées</p>
        <p class="text-2xl font-bold text-green-600">{{ confirmed }}</p>
      </div>
      <div class="bg-white border-l-4 border-orange-500 rounded-lg p-4 shadow">
        <p class="text-gray-600 text-sm">En Attente</p>
        <p class="text-2xl font-bold text-orange-500">{{ pending }}</p>
      </div>
      <div class="bg-white border-l-4 border-red-600 rounded-lg p-4 shadow">
        <p class="text-gray-600 text-sm">Annulées</p>
        <p class="text-2xl font-bold text-red-600">{{ cancelled }}</p>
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
        <option value="Confirmée">Confirmée</option>
        <option value="En attente">En attente</option>
        <option value="Annulée">Annulée</option>
      </select>
    </div>

    <!-- Table -->
    <div class="bg-white rounded-lg shadow overflow-hidden">
      <table class="w-full">
        <thead class="bg-gray-50 border-b">
          <tr>
            <th class="px-6 py-3 text-left text-sm font-semibold text-gray-700">Client</th>
            <th class="px-6 py-3 text-left text-sm font-semibold text-gray-700">Service</th>
            <th class="px-6 py-3 text-left text-sm font-semibold text-gray-700">Date</th>
            <th class="px-6 py-3 text-left text-sm font-semibold text-gray-700">Heure</th>
            <th class="px-6 py-3 text-left text-sm font-semibold text-gray-700">Statut</th>
            <th class="px-6 py-3 text-right text-sm font-semibold text-gray-700">Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="res in filtered" :key="res.id" class="border-b hover:bg-gray-50">
            <td class="px-6 py-4 text-sm text-gray-900">{{ res.client }}</td>
            <td class="px-6 py-4 text-sm text-gray-600">{{ res.service }}</td>
            <td class="px-6 py-4 text-sm text-gray-600">{{ res.date }}</td>
            <td class="px-6 py-4 text-sm font-semibold text-teal-600">{{ res.time }}</td>
            <td class="px-6 py-4 text-sm">
              <select 
                :value="res.status"
                @change="updateStatus(res.id, $event.target.value)"
                :class="['px-2 py-1 rounded text-xs font-semibold border-0', statusClass(res.status)]"
              >
                <option value="Confirmée">Confirmée</option>
                <option value="En attente">En attente</option>
                <option value="Annulée">Annulée</option>
              </select>
            </td>
            <td class="px-6 py-4 text-right">
              <button @click="deleteReservation(res.id)" class="text-red-600 hover:text-red-800">
                <Icon name="lucide:trash" class="w-4 h-4" />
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

const reservations = ref([
  { id: 1, client: 'Jean Dupont', service: 'Coupe Classique', date: '2026-04-25', time: '10:00', status: 'Confirmée' },
  { id: 2, client: 'Marie Martin', service: 'Rasage Complet', date: '2026-04-25', time: '14:30', status: 'Confirmée' },
  { id: 3, client: 'Pierre Bernard', service: 'Barbe & Coupe', date: '2026-04-26', time: '11:00', status: 'En attente' }
])

const confirmed = computed(() => reservations.value.filter(r => r.status === 'Confirmée').length)
const pending = computed(() => reservations.value.filter(r => r.status === 'En attente').length)
const cancelled = computed(() => reservations.value.filter(r => r.status === 'Annulée').length)

const filtered = computed(() => {
  return reservations.value.filter(r => {
    const matchSearch = r.client.toLowerCase().includes(search.value.toLowerCase()) || r.service.toLowerCase().includes(search.value.toLowerCase())
    const matchStatus = !filterStatus.value || r.status === filterStatus.value
    return matchSearch && matchStatus
  })
})

const statusClass = (status) => {
  const classes = {
    'Confirmée': 'bg-green-100 text-green-800',
    'En attente': 'bg-yellow-100 text-yellow-800',
    'Annulée': 'bg-red-100 text-red-800'
  }
  return classes[status] || 'bg-gray-100 text-gray-800'
}

const updateStatus = (id, status) => {
  const res = reservations.value.find(r => r.id === id)
  if (res) res.status = status
}

const deleteReservation = (id) => {
  if (confirm('Êtes-vous sûr ?')) {
    reservations.value = reservations.value.filter(r => r.id !== id)
  }
}
</script>

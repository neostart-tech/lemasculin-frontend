<template>
  <div class="space-y-6">
    <!-- Header -->
    <div class="flex items-center justify-between">
      <div>
        <h1 class="text-3xl font-bold text-teal-600">Services</h1>
        <p class="text-gray-600">Gérez vos prestations</p>
      </div>
      <button 
        @click="showAddModal = true"
        class="flex items-center gap-2 bg-teal-600 hover:bg-teal-700 text-white px-4 py-2 rounded-lg transition-colors"
      >
        <Icon name="lucide:plus" class="w-5 h-5" />
        Ajouter
      </button>
    </div>

    <!-- Stats -->
    <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
      <div class="bg-white border-l-4 border-teal-600 rounded-lg p-4 shadow">
        <p class="text-gray-600 text-sm">Total</p>
        <p class="text-2xl font-bold text-teal-600">{{ services.length }}</p>
      </div>
      <div class="bg-white border-l-4 border-green-600 rounded-lg p-4 shadow">
        <p class="text-gray-600 text-sm">Actifs</p>
        <p class="text-2xl font-bold text-green-600">{{ active }}</p>
      </div>
      <div class="bg-white border-l-4 border-orange-500 rounded-lg p-4 shadow">
        <p class="text-gray-600 text-sm">Prix Moyen</p>
        <p class="text-2xl font-bold text-orange-500">{{ avgPrice }}€</p>
      </div>
    </div>

    <!-- Grid -->
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      <div v-for="service in services" :key="service.id" class="bg-white rounded-lg shadow p-6 hover:shadow-lg transition-shadow">
        <div class="flex items-start justify-between mb-4">
          <div>
            <h3 class="text-lg font-bold text-gray-900">{{ service.name }}</h3>
            <p class="text-sm text-gray-600">{{ service.duration }} min</p>
          </div>
          <span :class="['px-2 py-1 rounded text-xs font-semibold', service.available ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800']">
            {{ service.available ? 'Actif' : 'Inactif' }}
          </span>
        </div>
        <p class="text-gray-600 text-sm mb-4">{{ service.description }}</p>
        <p class="text-2xl font-bold text-teal-600 mb-4">{{ service.price }}€</p>
        <div class="flex gap-2">
          <button @click="editService(service)" class="flex-1 text-blue-600 hover:text-blue-800 py-2 border border-blue-600 rounded-lg transition-colors">
            <Icon name="lucide:edit" class="w-4 h-4 inline mr-1" />
            Éditer
          </button>
          <button @click="deleteService(service.id)" class="flex-1 text-red-600 hover:text-red-800 py-2 border border-red-600 rounded-lg transition-colors">
            <Icon name="lucide:trash" class="w-4 h-4 inline mr-1" />
            Supprimer
          </button>
        </div>
      </div>
    </div>

    <!-- Modal -->
    <Teleport to="body">
      <Transition name="fade">
        <div v-if="showAddModal" class="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div class="bg-white rounded-lg shadow-lg max-w-md w-full mx-4">
            <div class="flex items-center justify-between p-6 border-b">
              <h2 class="text-xl font-bold text-gray-900">{{ editingId ? 'Éditer' : 'Ajouter' }} Service</h2>
              <button @click="showAddModal = false" class="text-gray-500 hover:text-gray-700">
                <Icon name="lucide:x" class="w-5 h-5" />
              </button>
            </div>
            <form @submit.prevent="saveService" class="p-6 space-y-4">
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">Nom</label>
                <input v-model="form.name" type="text" required class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-teal-600" />
              </div>
              <div class="grid grid-cols-2 gap-4">
                <div>
                  <label class="block text-sm font-medium text-gray-700 mb-1">Prix</label>
                  <input v-model.number="form.price" type="number" step="0.01" required class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-teal-600" />
                </div>
                <div>
                  <label class="block text-sm font-medium text-gray-700 mb-1">Durée (min)</label>
                  <input v-model.number="form.duration" type="number" required class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-teal-600" />
                </div>
              </div>
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea v-model="form.description" rows="3" class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-teal-600"></textarea>
              </div>
              <div class="flex gap-3">
                <button type="submit" class="flex-1 bg-teal-600 hover:bg-teal-700 text-white py-2 rounded-lg font-medium transition-colors">
                  {{ editingId ? 'Mettre à jour' : 'Ajouter' }}
                </button>
                <button type="button" @click="showAddModal = false" class="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 py-2 rounded-lg font-medium transition-colors">
                  Annuler
                </button>
              </div>
            </form>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'

definePageMeta({ layout: 'dashboard' })

const showAddModal = ref(false)
const editingId = ref(null)

const services = ref([
  { id: 1, name: 'Coupe Classique', price: 25, duration: 30, description: 'Coupe de cheveux classique', available: true },
  { id: 2, name: 'Rasage Complet', price: 20, duration: 25, description: 'Rasage traditionnel', available: true },
  { id: 3, name: 'Barbe & Coupe', price: 45, duration: 60, description: 'Coupe + rasage', available: true }
])

const form = ref({ name: '', price: 0, duration: 0, description: '' })

const active = computed(() => services.value.filter(s => s.available).length)
const avgPrice = computed(() => services.value.length > 0 ? (services.value.reduce((sum, s) => sum + s.price, 0) / services.value.length).toFixed(2) : 0)

const saveService = () => {
  if (editingId.value) {
    const idx = services.value.findIndex(s => s.id === editingId.value)
    services.value[idx] = { ...services.value[idx], ...form.value }
  } else {
    services.value.push({
      id: Math.max(...services.value.map(s => s.id), 0) + 1,
      ...form.value,
      available: true
    })
  }
  showAddModal.value = false
  editingId.value = null
  form.value = { name: '', price: 0, duration: 0, description: '' }
}

const editService = (service) => {
  editingId.value = service.id
  form.value = { ...service }
  showAddModal.value = true
}

const deleteService = (id) => {
  if (confirm('Êtes-vous sûr ?')) {
    services.value = services.value.filter(s => s.id !== id)
  }
}
</script>

<style scoped>
.fade-enter-active, .fade-leave-active {
  transition: opacity 0.3s;
}
.fade-enter-from, .fade-leave-to {
  opacity: 0;
}
</style>

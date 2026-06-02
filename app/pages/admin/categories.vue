<template>
  <div class="space-y-6">
    <!-- Header -->
    <div class="flex items-center justify-between">
      <div>
        <h1 class="text-3xl font-bold text-teal-600">Catégories</h1>
        <p class="text-gray-600">Organisez vos produits</p>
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
        <p class="text-2xl font-bold text-teal-600">{{ categories.length }}</p>
      </div>
      <div class="bg-white border-l-4 border-orange-500 rounded-lg p-4 shadow">
        <p class="text-gray-600 text-sm">Produits</p>
        <p class="text-2xl font-bold text-orange-500">{{ totalProducts }}</p>
      </div>
      <div class="bg-white border-l-4 border-teal-600 rounded-lg p-4 shadow">
        <p class="text-gray-600 text-sm">Moyenne</p>
        <p class="text-2xl font-bold text-teal-600">{{ avgProducts }}</p>
      </div>
    </div>

    <!-- Grid -->
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      <div v-for="cat in categories" :key="cat.id" class="bg-white rounded-lg shadow p-6 hover:shadow-lg transition-shadow">
        <h3 class="text-lg font-bold text-gray-900 mb-2">{{ cat.name }}</h3>
        <p class="text-gray-600 text-sm mb-4">{{ cat.description }}</p>
        <div class="bg-teal-50 rounded-lg p-4 mb-4">
          <p class="text-sm text-gray-600">Produits</p>
          <p class="text-2xl font-bold text-teal-600">{{ cat.products }}</p>
        </div>
        <div class="flex gap-2">
          <button @click="editCategory(cat)" class="flex-1 text-blue-600 hover:text-blue-800 py-2 border border-blue-600 rounded-lg transition-colors">
            <Icon name="lucide:edit" class="w-4 h-4 inline mr-1" />
            Éditer
          </button>
          <button @click="deleteCategory(cat.id)" class="flex-1 text-red-600 hover:text-red-800 py-2 border border-red-600 rounded-lg transition-colors">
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
              <h2 class="text-xl font-bold text-gray-900">{{ editingId ? 'Éditer' : 'Ajouter' }} Catégorie</h2>
              <button @click="showAddModal = false" class="text-gray-500 hover:text-gray-700">
                <Icon name="lucide:x" class="w-5 h-5" />
              </button>
            </div>
            <form @submit.prevent="saveCategory" class="p-6 space-y-4">
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">Nom</label>
                <input v-model="form.name" type="text" required class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-teal-600" />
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

const categories = ref([
  { id: 1, name: 'Shampooings', description: 'Tous les shampooings', products: 12 },
  { id: 2, name: 'Gels', description: 'Gels coiffants', products: 8 },
  { id: 3, name: 'Huiles', description: 'Huiles et baumes', products: 15 }
])

const form = ref({ name: '', description: '' })

const totalProducts = computed(() => categories.value.reduce((sum, c) => sum + c.products, 0))
const avgProducts = computed(() => categories.value.length > 0 ? (totalProducts.value / categories.value.length).toFixed(1) : 0)

const saveCategory = () => {
  if (editingId.value) {
    const idx = categories.value.findIndex(c => c.id === editingId.value)
    categories.value[idx] = { ...categories.value[idx], ...form.value }
  } else {
    categories.value.push({
      id: Math.max(...categories.value.map(c => c.id), 0) + 1,
      ...form.value,
      products: 0
    })
  }
  showAddModal.value = false
  editingId.value = null
  form.value = { name: '', description: '' }
}

const editCategory = (cat) => {
  editingId.value = cat.id
  form.value = { ...cat }
  showAddModal.value = true
}

const deleteCategory = (id) => {
  if (confirm('Êtes-vous sûr ?')) {
    categories.value = categories.value.filter(c => c.id !== id)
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

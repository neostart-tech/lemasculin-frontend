<template>
  <div class="space-y-6">
    <!-- Header -->
    <div class="flex items-center justify-between">
      <div>
        <h1 class="text-3xl font-bold text-teal-600">Produits</h1>
        <p class="text-gray-600">Gérez votre catalogue</p>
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
    <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
      <div class="bg-white border-l-4 border-teal-600 rounded-lg p-4 shadow">
        <p class="text-gray-600 text-sm">Total</p>
        <p class="text-2xl font-bold text-teal-600">{{ products.length }}</p>
      </div>
      <div class="bg-white border-l-4 border-orange-500 rounded-lg p-4 shadow">
        <p class="text-gray-600 text-sm">Stock Faible</p>
        <p class="text-2xl font-bold text-orange-500">{{ lowStock }}</p>
      </div>
      <div class="bg-white border-l-4 border-teal-600 rounded-lg p-4 shadow">
        <p class="text-gray-600 text-sm">Catégories</p>
        <p class="text-2xl font-bold text-teal-600">{{ categories.length }}</p>
      </div>
      <div class="bg-white border-l-4 border-orange-500 rounded-lg p-4 shadow">
        <p class="text-gray-600 text-sm">Ventes</p>
        <p class="text-2xl font-bold text-orange-500">{{ totalSales }}</p>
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
      <select v-model="filterCategory" class="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-teal-600">
        <option value="">Toutes les catégories</option>
        <option v-for="cat in categories" :key="cat" :value="cat">{{ cat }}</option>
      </select>
    </div>

    <!-- Table -->
    <div class="bg-white rounded-lg shadow overflow-hidden">
      <table class="w-full">
        <thead class="bg-gray-50 border-b">
          <tr>
            <th class="px-6 py-3 text-left text-sm font-semibold text-gray-700">Produit</th>
            <th class="px-6 py-3 text-left text-sm font-semibold text-gray-700">Catégorie</th>
            <th class="px-6 py-3 text-left text-sm font-semibold text-gray-700">Prix</th>
            <th class="px-6 py-3 text-left text-sm font-semibold text-gray-700">Stock</th>
            <th class="px-6 py-3 text-left text-sm font-semibold text-gray-700">Ventes</th>
            <th class="px-6 py-3 text-right text-sm font-semibold text-gray-700">Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="product in filtered" :key="product.id" class="border-b hover:bg-gray-50">
            <td class="px-6 py-4 text-sm text-gray-900">{{ product.name }}</td>
            <td class="px-6 py-4 text-sm text-gray-600">{{ product.category }}</td>
            <td class="px-6 py-4 text-sm font-semibold text-teal-600">{{ product.price }}€</td>
            <td class="px-6 py-4 text-sm">
              <span :class="['px-2 py-1 rounded text-xs font-semibold', product.stock > 10 ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800']">
                {{ product.stock }}
              </span>
            </td>
            <td class="px-6 py-4 text-sm text-gray-600">{{ product.sales }}</td>
            <td class="px-6 py-4 text-right">
              <div class="flex items-center justify-end gap-2">
                <button @click="editProduct(product)" class="text-blue-600 hover:text-blue-800">
                  <Icon name="lucide:edit" class="w-4 h-4" />
                </button>
                <button @click="deleteProduct(product.id)" class="text-red-600 hover:text-red-800">
                  <Icon name="lucide:trash" class="w-4 h-4" />
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Modal -->
    <Teleport to="body">
      <Transition name="fade">
        <div v-if="showAddModal" class="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div class="bg-white rounded-lg shadow-lg max-w-md w-full mx-4">
            <div class="flex items-center justify-between p-6 border-b">
              <h2 class="text-xl font-bold text-gray-900">{{ editingId ? 'Éditer' : 'Ajouter' }} Produit</h2>
              <button @click="showAddModal = false" class="text-gray-500 hover:text-gray-700">
                <Icon name="lucide:x" class="w-5 h-5" />
              </button>
            </div>
            <form @submit.prevent="saveProduct" class="p-6 space-y-4">
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">Nom</label>
                <input v-model="form.name" type="text" required class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-teal-600" />
              </div>
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">Catégorie</label>
                <select v-model="form.category" required class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-teal-600">
                  <option v-for="cat in categories" :key="cat" :value="cat">{{ cat }}</option>
                </select>
              </div>
              <div class="grid grid-cols-2 gap-4">
                <div>
                  <label class="block text-sm font-medium text-gray-700 mb-1">Prix</label>
                  <input v-model.number="form.price" type="number" step="0.01" required class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-teal-600" />
                </div>
                <div>
                  <label class="block text-sm font-medium text-gray-700 mb-1">Stock</label>
                  <input v-model.number="form.stock" type="number" required class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-teal-600" />
                </div>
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

const search = ref('')
const filterCategory = ref('')
const showAddModal = ref(false)
const editingId = ref(null)

const products = ref([
  { id: 1, name: 'Shampooing Premium', category: 'Shampooings', price: 24.99, stock: 45, sales: 128 },
  { id: 2, name: 'Gel Coiffant', category: 'Gels', price: 18.99, stock: 8, sales: 156 },
  { id: 3, name: 'Huile à Barbe', category: 'Huiles', price: 19.99, stock: 52, sales: 87 }
])

const form = ref({ name: '', category: '', price: 0, stock: 0 })

const categories = computed(() => [...new Set(products.value.map(p => p.category))])
const lowStock = computed(() => products.value.filter(p => p.stock <= 10).length)
const totalSales = computed(() => products.value.reduce((sum, p) => sum + p.sales, 0))

const filtered = computed(() => {
  return products.value.filter(p => {
    const matchSearch = p.name.toLowerCase().includes(search.value.toLowerCase())
    const matchCat = !filterCategory.value || p.category === filterCategory.value
    return matchSearch && matchCat
  })
})

const saveProduct = () => {
  if (editingId.value) {
    const idx = products.value.findIndex(p => p.id === editingId.value)
    products.value[idx] = { ...products.value[idx], ...form.value }
  } else {
    products.value.push({
      id: Math.max(...products.value.map(p => p.id), 0) + 1,
      ...form.value,
      sales: 0
    })
  }
  showAddModal.value = false
  editingId.value = null
  form.value = { name: '', category: '', price: 0, stock: 0 }
}

const editProduct = (product) => {
  editingId.value = product.id
  form.value = { ...product }
  showAddModal.value = true
}

const deleteProduct = (id) => {
  if (confirm('Êtes-vous sûr ?')) {
    products.value = products.value.filter(p => p.id !== id)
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

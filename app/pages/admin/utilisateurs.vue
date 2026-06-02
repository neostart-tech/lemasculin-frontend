<template>
  <div class="space-y-6">
    <!-- Header -->
    <div class="flex items-center justify-between">
      <div>
        <h1 class="text-3xl font-bold text-teal-600">Utilisateurs</h1>
        <p class="text-gray-600">Gérez les utilisateurs et permissions</p>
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
        <p class="text-2xl font-bold text-teal-600">{{ users.length }}</p>
      </div>
      <div class="bg-white border-l-4 border-green-600 rounded-lg p-4 shadow">
        <p class="text-gray-600 text-sm">Actifs</p>
        <p class="text-2xl font-bold text-green-600">{{ active }}</p>
      </div>
      <div class="bg-white border-l-4 border-orange-500 rounded-lg p-4 shadow">
        <p class="text-gray-600 text-sm">Admins</p>
        <p class="text-2xl font-bold text-orange-500">{{ admins }}</p>
      </div>
      <div class="bg-white border-l-4 border-teal-600 rounded-lg p-4 shadow">
        <p class="text-gray-600 text-sm">Managers</p>
        <p class="text-2xl font-bold text-teal-600">{{ managers }}</p>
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
      <select v-model="filterRole" class="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-teal-600">
        <option value="">Tous les rôles</option>
        <option value="Admin">Admin</option>
        <option value="Manager">Manager</option>
      </select>
    </div>

    <!-- Table -->
    <div class="bg-white rounded-lg shadow overflow-hidden">
      <table class="w-full">
        <thead class="bg-gray-50 border-b">
          <tr>
            <th class="px-6 py-3 text-left text-sm font-semibold text-gray-700">Nom</th>
            <th class="px-6 py-3 text-left text-sm font-semibold text-gray-700">Email</th>
            <th class="px-6 py-3 text-left text-sm font-semibold text-gray-700">Rôle</th>
            <th class="px-6 py-3 text-left text-sm font-semibold text-gray-700">Statut</th>
            <th class="px-6 py-3 text-right text-sm font-semibold text-gray-700">Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="user in filtered" :key="user.id" class="border-b hover:bg-gray-50">
            <td class="px-6 py-4 text-sm text-gray-900">{{ user.name }}</td>
            <td class="px-6 py-4 text-sm text-gray-600">{{ user.email }}</td>
            <td class="px-6 py-4 text-sm">
              <span :class="['px-2 py-1 rounded text-xs font-semibold', user.role === 'Admin' ? 'bg-red-100 text-red-800' : 'bg-blue-100 text-blue-800']">
                {{ user.role }}
              </span>
            </td>
            <td class="px-6 py-4 text-sm">
              <span :class="['px-2 py-1 rounded text-xs font-semibold', user.active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800']">
                {{ user.active ? 'Actif' : 'Inactif' }}
              </span>
            </td>
            <td class="px-6 py-4 text-right">
              <div class="flex items-center justify-end gap-2">
                <button @click="editUser(user)" class="text-blue-600 hover:text-blue-800">
                  <Icon name="lucide:edit" class="w-4 h-4" />
                </button>
                <button @click="deleteUser(user.id)" class="text-red-600 hover:text-red-800">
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
              <h2 class="text-xl font-bold text-gray-900">{{ editingId ? 'Éditer' : 'Ajouter' }} Utilisateur</h2>
              <button @click="showAddModal = false" class="text-gray-500 hover:text-gray-700">
                <Icon name="lucide:x" class="w-5 h-5" />
              </button>
            </div>
            <form @submit.prevent="saveUser" class="p-6 space-y-4">
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">Nom</label>
                <input v-model="form.name" type="text" required class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-teal-600" />
              </div>
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <input v-model="form.email" type="email" required class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-teal-600" />
              </div>
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">Rôle</label>
                <select v-model="form.role" class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-teal-600">
                  <option value="Manager">Manager</option>
                  <option value="Admin">Admin</option>
                </select>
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
const filterRole = ref('')
const showAddModal = ref(false)
const editingId = ref(null)

const users = ref([
  { id: 1, name: 'Admin Principal', email: 'admin@example.com', role: 'Admin', active: true },
  { id: 2, name: 'Manager Ventes', email: 'manager@example.com', role: 'Manager', active: true },
  { id: 3, name: 'Assistant', email: 'assistant@example.com', role: 'Manager', active: true }
])

const form = ref({ name: '', email: '', role: 'Manager' })

const active = computed(() => users.value.filter(u => u.active).length)
const admins = computed(() => users.value.filter(u => u.role === 'Admin').length)
const managers = computed(() => users.value.filter(u => u.role === 'Manager').length)

const filtered = computed(() => {
  return users.value.filter(u => {
    const matchSearch = u.name.toLowerCase().includes(search.value.toLowerCase()) || u.email.toLowerCase().includes(search.value.toLowerCase())
    const matchRole = !filterRole.value || u.role === filterRole.value
    return matchSearch && matchRole
  })
})

const saveUser = () => {
  if (editingId.value) {
    const idx = users.value.findIndex(u => u.id === editingId.value)
    users.value[idx] = { ...users.value[idx], ...form.value }
  } else {
    users.value.push({
      id: Math.max(...users.value.map(u => u.id), 0) + 1,
      ...form.value,
      active: true
    })
  }
  showAddModal.value = false
  editingId.value = null
  form.value = { name: '', email: '', role: 'Manager' }
}

const editUser = (user) => {
  editingId.value = user.id
  form.value = { ...user }
  showAddModal.value = true
}

const deleteUser = (id) => {
  if (confirm('Êtes-vous sûr ?')) {
    users.value = users.value.filter(u => u.id !== id)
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

<template>
  <div class="space-y-6">
    <!-- Header -->
    <div>
      <h1 class="text-3xl font-bold text-teal-600">Paramètres</h1>
      <p class="text-gray-600">Configuration du site</p>
    </div>

    <!-- Tabs -->
    <div class="flex gap-2 border-b">
      <button 
        v-for="tab in tabs" 
        :key="tab"
        @click="activeTab = tab"
        :class="['px-4 py-3 font-medium border-b-2 transition-colors', activeTab === tab ? 'text-teal-600 border-teal-600' : 'text-gray-600 border-transparent hover:text-teal-600']"
      >
        {{ tab }}
      </button>
    </div>

    <!-- General Settings -->
    <div v-if="activeTab === 'Général'" class="bg-white rounded-lg shadow p-6">
      <h2 class="text-xl font-bold text-gray-900 mb-6">Informations du Site</h2>
      <form @submit.prevent="saveSettings" class="space-y-4">
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Nom du Site</label>
            <input v-model="settings.siteName" type="text" class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-teal-600" />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <input v-model="settings.email" type="email" class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-teal-600" />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Téléphone</label>
            <input v-model="settings.phone" type="tel" class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-teal-600" />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Adresse</label>
            <input v-model="settings.address" type="text" class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-teal-600" />
          </div>
        </div>
        <button type="submit" class="bg-teal-600 hover:bg-teal-700 text-white px-6 py-2 rounded-lg font-medium transition-colors">
          Enregistrer
        </button>
      </form>
    </div>

    <!-- Shipping Settings -->
    <div v-if="activeTab === 'Livraison'" class="bg-white rounded-lg shadow p-6">
      <h2 class="text-xl font-bold text-gray-900 mb-6">Paramètres de Livraison</h2>
      <form @submit.prevent="saveSettings" class="space-y-4">
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Frais de Livraison (€)</label>
            <input v-model.number="settings.shippingFee" type="number" step="0.01" class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-teal-600" />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Délai (jours)</label>
            <input v-model.number="settings.shippingDays" type="number" class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-teal-600" />
          </div>
        </div>
        <button type="submit" class="bg-teal-600 hover:bg-teal-700 text-white px-6 py-2 rounded-lg font-medium transition-colors">
          Enregistrer
        </button>
      </form>
    </div>

    <!-- Payment Settings -->
    <div v-if="activeTab === 'Paiement'" class="bg-white rounded-lg shadow p-6">
      <h2 class="text-xl font-bold text-gray-900 mb-6">Méthodes de Paiement</h2>
      <div class="space-y-3">
        <div v-for="method in paymentMethods" :key="method.id" class="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
          <div>
            <p class="font-medium text-gray-900">{{ method.name }}</p>
            <p class="text-sm text-gray-600">{{ method.description }}</p>
          </div>
          <button 
            @click="togglePayment(method.id)"
            :class="['px-4 py-2 rounded-lg font-medium transition-colors', method.enabled ? 'bg-green-100 text-green-800 hover:bg-green-200' : 'bg-gray-200 text-gray-800 hover:bg-gray-300']"
          >
            {{ method.enabled ? 'Activé' : 'Désactivé' }}
          </button>
        </div>
      </div>
    </div>

    <!-- Security Settings -->
    <div v-if="activeTab === 'Sécurité'" class="bg-white rounded-lg shadow p-6">
      <h2 class="text-xl font-bold text-gray-900 mb-6">Sécurité</h2>
      <form @submit.prevent="saveSettings" class="space-y-4">
        <div>
          <label class="flex items-center gap-3 cursor-pointer">
            <input v-model="settings.enableSSL" type="checkbox" class="w-4 h-4" />
            <span class="text-gray-700">Activer SSL/HTTPS</span>
          </label>
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Durée de Session (minutes)</label>
          <input v-model.number="settings.sessionTimeout" type="number" class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-teal-600" />
        </div>
        <button type="submit" class="bg-teal-600 hover:bg-teal-700 text-white px-6 py-2 rounded-lg font-medium transition-colors">
          Enregistrer
        </button>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'

definePageMeta({ layout: 'dashboard' })

const activeTab = ref('Général')
const tabs = ['Général', 'Livraison', 'Paiement', 'Sécurité']

const settings = ref({
  siteName: 'Le Masculin',
  email: 'contact@lemasculin.com',
  phone: '+33 1 23 45 67 89',
  address: '123 Rue de Paris, 75000 Paris',
  shippingFee: 5.99,
  shippingDays: 3,
  enableSSL: true,
  sessionTimeout: 30
})

const paymentMethods = ref([
  { id: 1, name: 'Carte Bancaire', description: 'Visa, Mastercard, Amex', enabled: true },
  { id: 2, name: 'PayPal', description: 'Paiement sécurisé', enabled: true },
  { id: 3, name: 'Virement', description: 'Virement bancaire', enabled: false }
])

const saveSettings = () => {
  alert('Paramètres enregistrés')
}

const togglePayment = (id) => {
  const method = paymentMethods.value.find(m => m.id === id)
  if (method) method.enabled = !method.enabled
}
</script>

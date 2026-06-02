<template>
  <div class="space-y-8">
    <!-- Header -->
    <div>
      <h1 class="text-4xl font-bold text-teal-600 mb-2">Tableau de Bord</h1>
      <p class="text-gray-600">Bienvenue dans votre espace d'administration</p>
    </div>

    <!-- Stats Grid -->
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      <div class="bg-white rounded-lg shadow p-6 border-l-4 border-teal-600">
        <p class="text-gray-600 text-sm">Commandes</p>
        <p class="text-3xl font-bold text-teal-600 mt-2">24</p>
        <p class="text-green-600 text-sm mt-2">+12% ce mois</p>
      </div>
      <div class="bg-white rounded-lg shadow p-6 border-l-4 border-orange-500">
        <p class="text-gray-600 text-sm">Revenus</p>
        <p class="text-3xl font-bold text-orange-500 mt-2">2,450€</p>
        <p class="text-green-600 text-sm mt-2">+8% ce mois</p>
      </div>
      <div class="bg-white rounded-lg shadow p-6 border-l-4 border-teal-600">
        <p class="text-gray-600 text-sm">Clients</p>
        <p class="text-3xl font-bold text-teal-600 mt-2">156</p>
        <p class="text-green-600 text-sm mt-2">+5% ce mois</p>
      </div>
      <div class="bg-white rounded-lg shadow p-6 border-l-4 border-orange-500">
        <p class="text-gray-600 text-sm">Produits</p>
        <p class="text-3xl font-bold text-orange-500 mt-2">42</p>
        <p class="text-gray-600 text-sm mt-2">En stock</p>
      </div>
    </div>

    <!-- Main Content -->
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <!-- Recent Orders -->
      <div class="lg:col-span-2 bg-white rounded-lg shadow p-6">
        <div class="flex items-center justify-between mb-6">
          <h2 class="text-xl font-bold text-gray-900">Commandes Récentes</h2>
          <NuxtLink to="/admin/commandes" class="text-teal-600 hover:text-teal-700 text-sm font-medium">
            Voir tout →
          </NuxtLink>
        </div>

        <div class="space-y-3">
          <div v-for="order in recentOrders" :key="order.id" class="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
            <div>
              <p class="text-gray-900 font-medium">{{ order.customer }}</p>
              <p class="text-gray-600 text-sm">{{ order.date }}</p>
            </div>
            <div class="text-right">
              <p class="text-gray-900 font-bold">{{ order.amount }}</p>
              <span :class="['text-xs font-semibold px-2 py-1 rounded', statusColor(order.status)]">
                {{ order.status }}
              </span>
            </div>
          </div>
        </div>
      </div>

      <!-- Quick Actions -->
      <div class="bg-white rounded-lg shadow p-6">
        <h2 class="text-xl font-bold text-gray-900 mb-6">Actions Rapides</h2>
        <div class="space-y-3">
          <NuxtLink 
            to="/admin/produits"
            class="flex items-center gap-3 p-3 bg-teal-50 hover:bg-teal-100 rounded-lg transition-colors text-teal-600 font-medium"
          >
            <Icon name="lucide:plus" class="w-5 h-5" />
            Ajouter Produit
          </NuxtLink>
          <NuxtLink 
            to="/admin/commandes"
            class="flex items-center gap-3 p-3 bg-orange-50 hover:bg-orange-100 rounded-lg transition-colors text-orange-600 font-medium"
          >
            <Icon name="lucide:check" class="w-5 h-5" />
            Traiter Commandes
          </NuxtLink>
          <NuxtLink 
            to="/admin/services"
            class="flex items-center gap-3 p-3 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors text-blue-600 font-medium"
          >
            <Icon name="lucide:scissors" class="w-5 h-5" />
            Gérer Services
          </NuxtLink>
          <NuxtLink 
            to="/admin/reservations"
            class="flex items-center gap-3 p-3 bg-purple-50 hover:bg-purple-100 rounded-lg transition-colors text-purple-600 font-medium"
          >
            <Icon name="lucide:calendar" class="w-5 h-5" />
            Réservations
          </NuxtLink>
        </div>
      </div>
    </div>

    <!-- Charts Section -->
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <!-- Revenue Chart -->
      <div class="bg-white rounded-lg shadow p-6">
        <h2 class="text-xl font-bold text-gray-900 mb-6">Revenus (30 jours)</h2>
        <div class="h-64 flex items-end justify-around gap-2">
          <div v-for="i in 7" :key="i" class="flex-1 flex flex-col items-center gap-2">
            <div class="w-full bg-teal-200 hover:bg-teal-600 transition-colors rounded-t cursor-pointer" :style="{ height: (Math.random() * 100 + 50) + 'px' }"></div>
            <span class="text-xs text-gray-600 font-medium">J{{ i }}</span>
          </div>
        </div>
      </div>

      <!-- Top Products -->
      <div class="bg-white rounded-lg shadow p-6">
        <h2 class="text-xl font-bold text-gray-900 mb-6">Produits Populaires</h2>
        <div class="space-y-3">
          <div v-for="product in topProducts" :key="product.id" class="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
            <div>
              <p class="text-gray-900 font-medium">{{ product.name }}</p>
              <p class="text-gray-600 text-sm">{{ product.sales }} ventes</p>
            </div>
            <p class="text-teal-600 font-bold">{{ product.revenue }}</p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
definePageMeta({
  layout: 'dashboard'
})

const recentOrders = [
  { id: 1, customer: 'Jean Dupont', date: 'Aujourd\'hui', amount: '89,99€', status: 'Livré' },
  { id: 2, customer: 'Marie Martin', date: 'Hier', amount: '124,50€', status: 'En cours' },
  { id: 3, customer: 'Pierre Bernard', date: '2 jours', amount: '56,00€', status: 'En attente' },
  { id: 4, customer: 'Sophie Leclerc', date: '3 jours', amount: '199,99€', status: 'Livré' }
]

const topProducts = [
  { id: 1, name: 'Shampooing Premium', sales: 128, revenue: '3,198€' },
  { id: 2, name: 'Gel Coiffant Pro', sales: 156, revenue: '2,958€' },
  { id: 3, name: 'Huile à Barbe', sales: 87, revenue: '1,739€' },
  { id: 4, name: 'Baume Après-Rasage', sales: 112, revenue: '2,463€' }
]

const statusColor = (status) => {
  const colors = {
    'Livré': 'bg-green-100 text-green-800',
    'En cours': 'bg-blue-100 text-blue-800',
    'En attente': 'bg-yellow-100 text-yellow-800',
    'Annulé': 'bg-red-100 text-red-800'
  }
  return colors[status] || 'bg-gray-100 text-gray-800'
}
</script>

<style scoped>
</style>

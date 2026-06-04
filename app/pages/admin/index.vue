<template>
  <div class="space-y-8 min-w-0">
    <!-- Header -->
    <div>
      <h1 class="text-4xl font-serif font-bold text-[#1a1208] dark:text-[#faf8f5] mb-2 italic">Tableau de Bord</h1>
      <p class="text-[#1a1208]/60 dark:text-[#faf8f5]/60">Bienvenue dans votre espace d'administration</p>
    </div>

    <div v-if="statStore.loading" class="flex justify-center p-12">
      <Icon name="lucide:loader-2" class="w-8 h-8 animate-spin text-[#9a6642]" />
    </div>

    <div v-else class="space-y-8 min-w-0">
      <!-- Stats Grid -->
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div class="bg-white dark:bg-[#1a1410] rounded-xl shadow-sm p-6 border-l-4 border-[#9a6642] transition-colors">
          <p class="text-[#1a1208]/60 dark:text-[#faf8f5]/60 text-sm">Commandes (Total)</p>
          <p class="text-3xl font-bold text-[#1a1208] dark:text-[#faf8f5] mt-2">{{ statStore.stats.orders_count || 0 }}</p>
        </div>
        <div class="bg-white dark:bg-[#1a1410] rounded-xl shadow-sm p-6 border-l-4 border-[#1a1208] transition-colors">
          <p class="text-[#1a1208]/60 dark:text-[#faf8f5]/60 text-sm">Revenus (Global)</p>
          <p class="text-3xl font-bold text-[#1a1208] dark:text-[#faf8f5] mt-2">{{ statStore.stats.revenue || 0 }} FCFA</p>
        </div>
        <div class="bg-white dark:bg-[#1a1410] rounded-xl shadow-sm p-6 border-l-4 border-[#9a6642] transition-colors">
          <p class="text-[#1a1208]/60 dark:text-[#faf8f5]/60 text-sm">Clients (Total)</p>
          <p class="text-3xl font-bold text-[#1a1208] dark:text-[#faf8f5] mt-2">{{ statStore.stats.clients_count || 0 }}</p>
        </div>
        <div class="bg-white dark:bg-[#1a1410] rounded-xl shadow-sm p-6 border-l-4 border-[#1a1208] transition-colors">
          <p class="text-[#1a1208]/60 dark:text-[#faf8f5]/60 text-sm">Réservations d'aujourd'hui</p>
          <p class="text-3xl font-bold text-[#1a1208] dark:text-[#faf8f5] mt-2">{{ statStore.stats.today_reservations || 0 }}</p>
        </div>
        <div class="bg-white dark:bg-[#1a1410] rounded-xl shadow-sm p-6 border-l-4 border-[#9a6642] transition-colors">
          <p class="text-[#1a1208]/60 dark:text-[#faf8f5]/60 text-sm">Revenus du jour</p>
          <p class="text-3xl font-bold text-[#1a1208] dark:text-[#faf8f5] mt-2">{{ statStore.stats.today_revenue || 0 }} FCFA</p>
        </div>
        <div class="bg-white dark:bg-[#1a1410] rounded-xl shadow-sm p-6 border-l-4 border-[#1a1208] transition-colors">
          <p class="text-[#1a1208]/60 dark:text-[#faf8f5]/60 text-sm">Produits en Catalogue</p>
          <p class="text-3xl font-bold text-[#1a1208] dark:text-[#faf8f5] mt-2">{{ statStore.stats.products_count || 0 }}</p>
        </div>
      </div>

      <!-- Graph Section (Revenue Chart) -->
      <div class="bg-white dark:bg-[#1a1410] rounded-xl shadow-sm p-6 overflow-hidden">
        <h2 class="text-xl font-serif font-bold text-[#1a1208] dark:text-[#faf8f5] mb-8 italic">Revenus des 7 derniers jours</h2>
        
        <div class="h-64 flex items-end gap-3 sm:gap-6 mt-4">
          <div v-if="!statStore.stats.revenue_chart" class="w-full h-full flex items-center justify-center text-[#1a1208]/40">
            Chargement du graphique...
          </div>
          <div 
            v-else 
            v-for="day in statStore.stats.revenue_chart" 
            :key="day.label" 
            class="flex-1 flex flex-col items-center gap-3 group h-full justify-end"
          >
            <div class="relative w-full max-w-[60px] flex justify-center h-[200px] items-end">
              <div 
                class="w-full bg-[#e8ddd4] dark:bg-[#0a0a0a] rounded-t-md transition-all duration-700 ease-in-out group-hover:bg-[#9a6642]"
                :style="{ height: maxRevenue > 0 ? `${(day.value / maxRevenue) * 100}%` : '5%' }"
              >
                <!-- Tooltip -->
                <div class="absolute -top-10 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity bg-[#1a1208] dark:bg-[#faf8f5] text-white dark:text-[#1a1208] text-[10px] py-1.5 px-3 rounded shadow-lg whitespace-nowrap z-10 pointer-events-none font-bold">
                  {{ day.value }} FCFA
                  <!-- Petit triangle du tooltip -->
                  <div class="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 bg-[#1a1208] dark:bg-[#faf8f5] rotate-45"></div>
                </div>
              </div>
            </div>
            <span class="text-[10px] text-[#1a1208]/60 dark:text-[#faf8f5]/60 uppercase font-bold tracking-widest">{{ day.label }}</span>
          </div>
        </div>
      </div>

      <!-- Main Content -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <!-- Recent Orders -->
        <div class="bg-white dark:bg-[#1a1410] rounded-xl shadow-sm p-6 overflow-hidden">
          <div class="flex items-center justify-between mb-6">
            <h2 class="text-xl font-serif font-bold text-[#1a1208] dark:text-[#faf8f5] italic">Commandes Récentes</h2>
            <NuxtLink to="/admin/commandes" class="text-[#9a6642] hover:text-[#7a4e30] text-sm font-medium">
              Voir tout →
            </NuxtLink>
          </div>

          <div class="space-y-3 overflow-x-auto">
            <div v-if="!statStore.stats.recent_orders || statStore.stats.recent_orders.length === 0" class="text-center text-[#1a1208]/50 py-4">
              Aucune commande récente.
            </div>
            <div v-else v-for="order in statStore.stats.recent_orders" :key="order.id" class="flex items-center justify-between p-4 bg-[#faf8f5] dark:bg-[#0a0a0a] rounded-lg transition-colors min-w-[300px]">
              <div>
                <p class="text-[#1a1208] dark:text-[#faf8f5] font-medium">{{ order.user?.name || 'Client' }}</p>
                <p class="text-[#1a1208]/60 dark:text-[#faf8f5]/60 text-sm">{{ order.reference || 'Aujourd\'hui' }}</p>
              </div>
              <div class="text-right">
                <p class="text-[#1a1208] dark:text-[#faf8f5] font-bold">{{ order.total_price }} FCFA</p>
                <span :class="['text-[10px] font-bold px-2 py-1 rounded-full uppercase tracking-wider', statusColor(order.status)]">
                  {{ order.status }}
                </span>
              </div>
            </div>
          </div>
        </div>

        <!-- Prochaines Réservations -->
        <div class="bg-white dark:bg-[#1a1410] rounded-xl shadow-sm p-6 overflow-hidden">
          <div class="flex items-center justify-between mb-6">
            <h2 class="text-xl font-serif font-bold text-[#1a1208] dark:text-[#faf8f5] italic">Prochaines Réservations</h2>
            <NuxtLink to="/admin/reservations" class="text-[#9a6642] hover:text-[#7a4e30] text-sm font-medium">
              Voir tout →
            </NuxtLink>
          </div>

          <div class="space-y-3 overflow-x-auto">
            <div v-if="!statStore.stats.recent_reservations || statStore.stats.recent_reservations.length === 0" class="text-center text-[#1a1208]/50 py-4">
              Aucune réservation à venir.
            </div>
            <div v-else v-for="res in statStore.stats.recent_reservations" :key="res.id" class="flex items-center justify-between p-4 bg-[#faf8f5] dark:bg-[#0a0a0a] rounded-lg transition-colors min-w-[300px]">
              <div>
                <p class="text-[#1a1208] dark:text-[#faf8f5] font-medium">{{ res.client?.first_name }} {{ res.client?.last_name }}</p>
                <p class="text-[#1a1208]/60 dark:text-[#faf8f5]/60 text-sm">{{ res.service?.name }}</p>
              </div>
              <div class="text-right">
                <p class="text-[#1a1208] dark:text-[#faf8f5] font-bold">{{ new Date(res.scheduled_at).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) }}</p>
                <span :class="['text-[10px] font-bold px-2 py-1 rounded-full uppercase tracking-wider', statusColor(res.status)]">
                  {{ res.status }}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { onMounted, computed } from 'vue';
import { useStatStore } from '~/stores/stat';

definePageMeta({
  layout: 'dashboard'
})

const statStore = useStatStore();

onMounted(() => {
  statStore.fetchDashboardStats();
});

const maxRevenue = computed(() => {
  if (!statStore.stats.revenue_chart) return 0;
  const max = Math.max(...statStore.stats.revenue_chart.map(d => d.value));
  return max === 0 ? 1 : max;
});

const statusColor = (status) => {
  const colors = {
    'paid': 'bg-green-100 text-green-800',
    'shipped': 'bg-blue-100 text-blue-800',
    'pending': 'bg-yellow-100 text-yellow-800',
    'cancelled': 'bg-red-100 text-red-800'
  }
  return colors[status] || 'bg-gray-100 text-gray-800'
}
</script>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;1,300;1,600&family=Montserrat:wght@300;400;500;600;700&display=swap');
.font-serif {
  font-family: 'Cormorant Garamond', Georgia, serif;
}
</style>

<template>
  <section class="py-24 bg-[#050505] border-y border-white/5 relative overflow-hidden">
    <!-- Decorative -->
    <div class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-[150px] md:text-[300px] text-white/[0.02] font-title italic pointer-events-none text-center leading-none uppercase">
      Tarifs
    </div>
    
    <div class="container mx-auto px-6 lg:px-12 relative z-10">
      <div class="text-center mb-16" data-aos="fade-up">
        <span class="text-brown-500 text-[10px] uppercase tracking-[0.4em] font-black block mb-4">{{ parametreStore.settings?.pricing_subtitle || 'Prix & Services' }}</span>
        <h2 class="text-4xl md:text-5xl font-light text-white uppercase tracking-tighter font-title uppercase">{{ parametreStore.settings?.pricing_title || 'Nos Tarifs' }}</h2>
      </div>
      
      <div class="grid lg:grid-cols-2 gap-x-20 gap-y-12 max-w-6xl mx-auto">
        <div v-if="serviceStore.loading" class="col-span-1 lg:col-span-2 flex justify-center py-10">
          <Icon name="lucide:loader-2" class="w-8 h-8 animate-spin text-brown-500" />
        </div>
        <div v-else v-for="(item, index) in activeServices" :key="item.id" data-aos="fade-up" :data-aos-delay="(index % 6) * 100" class="flex justify-between items-end border-b border-white/5 pb-4 group hover:border-brown-500 transition-colors duration-500">
          <div class="text-left">
            <h3 class="text-white font-bold uppercase text-lg tracking-wider group-hover:text-brown-500 transition-colors">{{ item.name }}</h3>
            <p class="text-gray-500 text-xs mt-2 italic flex items-center gap-2">
              <span v-if="item.duration_minutes" class="text-brown-500 font-bold not-italic"><Icon name="lucide:clock" class="w-3 h-3 inline -mt-0.5" /> {{ item.duration_minutes }} min</span>
              <span v-if="item.duration_minutes && item.description" class="text-white/20">|</span>
              {{ item.description || (item.category_name || '') }}
            </p>
          </div>
          <div class="text-right whitespace-nowrap pl-4">
            <span class="text-brown-500 font-bold text-xl font-title italic">{{ formatPrice(item.price) }} <span class="text-[10px] uppercase ml-1 font-sans not-italic">FCFA</span></span>
          </div>
        </div>
      </div>

      <!-- View All Button -->
      <div v-if="hasMoreServices" class="mt-16 text-center" data-aos="fade-up">
        <NuxtLink to="/services" class="inline-flex items-center gap-2 px-8 py-4 border border-brown-500 text-brown-500 hover:bg-brown-500 hover:text-white transition-all duration-300 text-[10px] uppercase tracking-widest font-bold">
          Voir tous nos tarifs
          <Icon name="lucide:arrow-right" class="w-4 h-4" />
        </NuxtLink>
      </div>
    </div>
  </section>
</template>

<script setup>
import { onMounted, computed } from "vue"
import { useParametreStore } from '~/stores/parametre'
import { useServiceStore } from '~/stores/service'

const parametreStore = useParametreStore()
const serviceStore = useServiceStore()

onMounted(async () => {
  if (!parametreStore.settings) {
    parametreStore.fetchSettings();
  }
  if (serviceStore.services.length === 0) {
    serviceStore.fetchServices();
  }
})

const activeServices = computed(() => {
  return serviceStore.services
    .filter(s => s.is_active)
    .sort((a, b) => (a.category?.order_index || 0) - (b.category?.order_index || 0))
    .slice(0, 6);
});

const hasMoreServices = computed(() => {
  return serviceStore.services.filter(s => s.is_active).length > 6;
});

const formatPrice = (price) => {
  if (!price) return '0';
  return parseFloat(price).toLocaleString('fr-FR').replace(',', '.');
}
</script>

<style scoped>
.font-title {
  font-family: 'Montserrat', sans-serif;
}
</style>



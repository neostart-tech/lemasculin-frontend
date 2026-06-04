<template>
  <div class="page-wrapper bg-[#faf8f5] min-h-screen flex flex-col font-montserrat text-[#1a1208] overflow-x-hidden selection:bg-[#c6a47e] selection:text-white">
    
    <Breadcrumb title="L'Art du Soin" pageName="Nos Services" />

    <main class="relative z-10 w-full max-w-[1200px] mx-auto px-6 lg:px-12 pb-32 pt-16">
      
      <!-- HERO HEADER -->
      <section class="text-center mb-8" data-aos="fade-up">
        <p class="text-[9px] uppercase tracking-[0.4em] text-[#9a6642] mb-6 font-bold">L'Excellence du Détail</p>
        <h1 class="font-serif text-5xl md:text-7xl font-light italic text-[#1a1208] leading-tight tracking-tight">
          Nos Services
        </h1>
      </section>

      <!-- LOADING STATE -->
      <div v-if="serviceStore.loading || categoryStore.loading" class="flex flex-col items-center justify-center pb-24 space-y-4">
        <Icon name="lucide:loader-2" class="w-12 h-12 text-[#9a6642] animate-spin" />
        <p class="text-[10px] uppercase tracking-widest text-[#1a1208]/60 font-bold">Chargement du catalogue...</p>
      </div>

      <!-- EMPTY STATE (PREMIUM DESIGN) -->
      <div v-else-if="categories.length === 0" class="relative max-w-2xl mx-auto mb-24" data-aos="fade-up">
        <!-- Cadre décoratif décalé -->
        <div class="absolute inset-0 bg-transparent border border-[#e8ddd4]/60 transform translate-x-3 translate-y-3"></div>
        <!-- Contenu principal -->
        <div class="relative bg-[#faf8f5] border border-[#e8ddd4] flex flex-col items-center justify-center p-12 md:p-16 text-center z-10">
          <Icon name="lucide:sparkles" class="w-6 h-6 text-[#9a6642] mb-6" />
          <span class="text-[9px] uppercase tracking-[0.3em] text-[#9a6642] font-bold mb-4">Patience & Savoir-faire</span>
          <h2 class="font-serif text-3xl md:text-4xl italic text-[#1a1208] mb-6 leading-tight">La carte des soins <br>se refait une beauté</h2>
          <p class="text-[13px] text-[#1a1208]/60 leading-relaxed mb-10 max-w-md">
            L'élégance demande du temps. Nos maîtres barbiers peaufinent actuellement les détails de nos nouvelles prestations. En attendant, les réservations restent ouvertes.
          </p>
          <NuxtLink to="/reservation" class="group relative inline-flex items-center justify-center bg-[#1a1208] px-8 py-4 overflow-hidden">
            <div class="absolute inset-0 w-0 bg-[#6b4226] transition-all duration-500 ease-out group-hover:w-full"></div>
            <span class="relative text-[9px] font-bold text-white uppercase tracking-[0.2em] transition-colors duration-300">
              Réserver un créneau
            </span>
          </NuxtLink>
        </div>
      </div>

      <!-- FILTERS -->
      <section v-if="categories.length > 0 && !serviceStore.loading && !categoryStore.loading" class="mb-24 max-w-4xl mx-auto flex flex-col items-center gap-10" data-aos="fade-up" data-aos-delay="100">
        
        <!-- Category Tabs (Elegant & Minimalist) -->
        <div class="flex flex-wrap justify-center items-center gap-x-10 gap-y-6">
          <button 
            @click="selectedCategoryFilter = ''" 
            :class="['text-[10px] uppercase tracking-[0.2em] font-bold transition-all duration-300 relative group', selectedCategoryFilter === '' ? 'text-[#9a6642]' : 'text-[#1a1208]/50 hover:text-[#1a1208]']"
          >
            Tous
            <span :class="['absolute -bottom-2 left-0 h-[2px] bg-[#9a6642] transition-all duration-300', selectedCategoryFilter === '' ? 'w-full' : 'w-0 group-hover:w-full']"></span>
          </button>
          
          <button 
            v-for="cat in activeCategoryList" 
            :key="cat.name"
            @click="selectedCategoryFilter = cat.name"
            :class="['text-[10px] uppercase tracking-[0.2em] font-bold transition-all duration-300 relative group', selectedCategoryFilter === cat.name ? 'text-[#9a6642]' : 'text-[#1a1208]/50 hover:text-[#1a1208]']"
          >
            {{ cat.name }}
            <span :class="['absolute -bottom-2 left-0 h-[2px] bg-[#9a6642] transition-all duration-300', selectedCategoryFilter === cat.name ? 'w-full' : 'w-0 group-hover:w-full']"></span>
          </button>
        </div>

        <!-- Search Input (Minimalist Underline) -->
        <div class="relative w-full max-w-sm mx-auto group">
          <Icon name="lucide:search" class="absolute left-0 top-1/2 -translate-y-1/2 w-4 h-4 text-[#1a1208]/30 group-focus-within:text-[#9a6642] transition-colors duration-300" />
          <input 
            v-model="searchQuery" 
            type="text" 
            placeholder="Rechercher un soin..." 
            class="w-full bg-transparent border-b border-[#e8ddd4] pl-8 pr-4 py-3 text-sm focus:outline-none focus:border-[#9a6642] transition-colors duration-300 text-[#1a1208] placeholder-[#1a1208]/30 font-medium italic font-serif"
          />
        </div>

      </section>

      <!-- NO RESULTS (SEARCH) -->
      <div v-if="categories.length > 0 && filteredCategories.length === 0" class="text-center py-20 bg-white border border-[#e8ddd4]/60" data-aos="fade-in">
        <Icon name="lucide:search-x" class="w-12 h-12 mx-auto text-[#1a1208]/20 mb-4" />
        <h3 class="font-serif text-2xl italic text-[#1a1208] mb-2">Aucun résultat</h3>
        <p class="text-[13px] text-[#1a1208]/60">Nous n'avons trouvé aucun service correspondant à "{{ searchQuery }}"</p>
        <button @click="searchQuery = ''; selectedCategoryFilter = ''" class="mt-6 px-6 py-3 border border-[#9a6642] text-[#9a6642] text-[10px] uppercase tracking-widest font-bold hover:bg-[#9a6642] hover:text-white transition-colors duration-300">
          Réinitialiser la recherche
        </button>
      </div>

      <!-- CATEGORIES LIST -->
      <div v-else-if="filteredCategories.length > 0" class="flex flex-col gap-24">
        <section v-for="(cat, cIdx) in filteredCategories" :key="cat.name" class="relative" data-aos="fade-up">
          
          <div class="grid lg:grid-cols-12 gap-12 lg:gap-16 items-start">
            
            <!-- Category Header -->
            <div class="lg:col-span-4 sticky top-32">
              <div class="font-serif text-8xl text-[#e8ddd4] leading-none mb-4 font-light italic">{{ String(cIdx + 1).padStart(2, '0') }}</div>
              <h2 class="font-sans text-2xl uppercase tracking-widest text-[#1a1208] font-bold mb-2">{{ cat.name || 'Autres Prestations' }}</h2>
              <p class="text-[10px] uppercase tracking-[0.3em] text-[#9a6642] font-semibold">{{ cat.subtitle || 'Détails & Soins' }}</p>
            </div>

            <!-- Services List -->
            <div class="lg:col-span-8 flex flex-col">
              <NuxtLink v-for="(service, sIdx) in cat.items" :key="service.title" to="/reservation" class="group border-b border-[#e8ddd4]/60 py-10 flex flex-col md:flex-row md:items-center justify-between gap-6 hover:bg-[#1a1208]/[0.02] transition-colors duration-500 px-4 -mx-4 rounded-sm">
                <div class="flex-1">
                  <div class="flex items-baseline gap-4 mb-3">
                    <h3 class="font-serif text-3xl italic text-[#1a1208] group-hover:text-[#6b4226] transition-colors duration-300">{{ service.name }}</h3>
                    <span class="text-[9px] uppercase tracking-[0.2em] text-[#9a6642] font-bold">
                      <span v-if="service.duration_minutes >= 60">{{ Math.floor(service.duration_minutes / 60) }} h <span v-if="service.duration_minutes % 60">{{ service.duration_minutes % 60 }} min</span></span>
                      <span v-else>{{ service.duration_minutes }} min</span>
                    </span>
                  </div>
                  <p class="text-[13px] text-[#1a1208]/60 font-medium leading-relaxed max-w-md">{{ service.description }}</p>
                </div>

                <div class="flex items-center gap-6 md:text-right">
                  <div>
                    <span class="font-serif text-4xl italic text-[#6b4226] block leading-none">{{ service.price }}</span>
                    <span class="text-[9px] uppercase tracking-[0.2em] text-[#1a1208]/40 font-bold mt-2 block">FCFA</span>
                  </div>
                  <div class="w-8 h-8 rounded-full border border-[#e8ddd4] flex items-center justify-center group-hover:bg-[#6b4226] group-hover:border-[#6b4226] transition-all duration-300 flex-shrink-0">
                    <span class="text-[#1a1208]/40 group-hover:text-white text-sm transform group-hover:translate-x-1 transition-all">→</span>
                  </div>
                </div>
              </NuxtLink>
            </div>
            
          </div>
        </section>
      </div>

      <!-- EXPÉRIENCE ROYALE -->
      <section class="mt-40 relative bg-[#1a1208] text-white overflow-hidden p-12 md:p-20" data-aos="zoom-in">
        <div class="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-bl-full pointer-events-none"></div>
        <div class="absolute bottom-0 left-0 w-48 h-48 bg-[#9a6642]/10 rounded-tr-full pointer-events-none"></div>

        <div class="relative z-10 grid lg:grid-cols-2 gap-12 items-center">
          <div>
            <div class="inline-flex items-center gap-4 mb-8">
              <span class="w-8 h-px bg-[#c6a47e]"></span>
              <span class="text-[9px] uppercase tracking-[0.3em] text-[#c6a47e] font-bold">{{ parametreStore.settings?.royal_subtitle || "L'ultime privilège" }}</span>
            </div>
            <h2 class="font-serif text-5xl md:text-7xl font-light italic text-white mb-6 leading-none">
              {{ parametreStore.settings?.royal_title_1 || "L'Expérience" }} <br>
              <span class="text-[#c6a47e]">{{ parametreStore.settings?.royal_title_2 || "Royale" }}</span>
            </h2>
            <p class="text-[13px] text-white/70 font-medium leading-relaxed max-w-sm mb-10">
              {{ parametreStore.settings?.royal_description || "Notre signature absolue — coupe personnalisée, taille de barbe complète, soin du visage purifiant et massage crânien relaxant pour une déconnexion totale." }}
            </p>
          </div>

          <div class="flex flex-col lg:items-end">
            <div class="text-left lg:text-right mb-10">
              <span class="font-serif text-6xl md:text-8xl italic text-[#c6a47e] block leading-none">{{ parametreStore.settings?.royal_price || "45.000" }}</span>
              <span class="text-[10px] uppercase tracking-[0.3em] text-white/40 font-bold mt-4 block">FCFA · {{ parametreStore.settings?.royal_features || "TOUT INCLUS" }}</span>
            </div>
            <NuxtLink to="/reservation" class="inline-flex items-center justify-center bg-white text-[#1a1208] hover:bg-[#c6a47e] hover:text-white transition-colors duration-500 px-10 py-5 text-[10px] font-bold uppercase tracking-widest gap-4 group">
              Réserver votre moment
              <span class="transform group-hover:translate-x-2 transition-transform">→</span>
            </NuxtLink>
          </div>
        </div>

        <span class="absolute -bottom-16 -right-8 font-serif text-[180px] italic text-white/5 pointer-events-none select-none">Royale</span>
      </section>

    </main>
  </div>
</template>

<script setup>
import { onMounted, computed, ref } from 'vue'
import AOS from 'aos'
import 'aos/dist/aos.css'
import Breadcrumb from '@/components/layout/Breadcrumb.vue'
import { useServiceStore } from '~/stores/service'
import { useServiceCategoryStore } from '~/stores/serviceCategory'
import { useParametreStore } from '~/stores/parametre'

const serviceStore = useServiceStore()
const categoryStore = useServiceCategoryStore()
const parametreStore = useParametreStore()

onMounted(() => {
  serviceStore.fetchServices()
  categoryStore.fetchCategories()
  parametreStore.fetchSettings()
})

const searchQuery = ref('')
const selectedCategoryFilter = ref('')

const activeCategoryList = computed(() => {
  return categoryStore.categories.filter(cat => cat.is_active !== false)
})

const categories = computed(() => {
  // First, map over the real categories to respect their order and data
  return categoryStore.categories
    .filter(cat => cat.is_active !== false)
    .map(cat => {
      // Find all active services belonging to this category
      const items = serviceStore.services.filter(service => 
        service.is_active !== false && service.category_name === cat.name
      );
      
      return {
        name: cat.name,
        subtitle: cat.subtitle,
        items: items
      }
    })
    // Only return categories that have at least one service
    .filter(cat => cat.items.length > 0);
})

const filteredCategories = computed(() => {
  return categories.value
    .filter(cat => selectedCategoryFilter.value === '' || cat.name === selectedCategoryFilter.value)
    .map(cat => {
      const query = searchQuery.value.toLowerCase().trim()
      if (!query) return cat
      
      const filteredItems = cat.items.filter(item => 
        item.name.toLowerCase().includes(query) || 
        (item.description && item.description.toLowerCase().includes(query))
      )
      
      return {
        ...cat,
        items: filteredItems
      }
    })
    .filter(cat => cat.items.length > 0)
})

onMounted(() => {
  if (process.client) {
    AOS.init({
      duration: 1000,
      once: true,
      easing: 'ease-out-cubic',
      offset: 50
    })
  }
})

useHead({
  title: 'Nos Services | Le Masculin',
  meta: [
    { name: 'description', content: "Découvrez nos prestations de coiffure, barbe et soins dans un cadre d'exception. Coupe signature, rasage artisanal, soin visage complet." }
  ]
})
</script>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;1,300;1,600&family=Montserrat:wght@300;400;500;600;700&display=swap');

.font-serif {
  font-family: 'Cormorant Garamond', Georgia, serif;
}
.font-montserrat {
  font-family: 'Montserrat', sans-serif;
}
.font-sans {
  font-family: 'Montserrat', sans-serif;
}
</style>

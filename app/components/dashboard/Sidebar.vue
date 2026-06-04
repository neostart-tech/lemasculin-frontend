<template>
  <aside 
    class="fixed left-0 top-0 h-screen w-72 bg-[#faf8f5] dark:bg-[#0a0a0a] border-r border-[#e8ddd4] dark:border-[#9a6642]/20 z-50 transition-all duration-500 flex flex-col font-montserrat"
    :class="{ '-translate-x-full md:translate-x-0': !isOpen }"
  >
    <!-- Logo Section -->
    <div class="px-8 py-10 border-b border-[#e8ddd4] dark:border-[#9a6642]/20 bg-white dark:bg-[#1a1410] relative transition-colors duration-500">
      <div class="absolute top-0 right-0 w-16 h-16 bg-[#e8ddd4]/20 dark:bg-[#9a6642]/10 rounded-bl-full pointer-events-none transition-colors duration-500"></div>
      <NuxtLink to="/admin" class="flex items-center gap-5 group">
        <div class="w-12 h-12 bg-[#1a1208] dark:bg-[#faf8f5] flex items-center justify-center transition-transform group-hover:scale-105 overflow-hidden">
          <img v-if="parametreStore.settings?.logo" :src="getFileUrl(parametreStore.settings.logo)" alt="Logo" class="w-full h-full object-cover" />
          <span v-else class="text-white dark:text-[#1a1208] font-serif italic font-bold text-xl transition-colors duration-500">L</span>
        </div>
        <div>
          <h1 class="text-[#1a1208] dark:text-[#faf8f5] font-serif font-bold text-xl italic leading-none transition-colors duration-500">{{ parametreStore.settings?.siteName || 'Le Masculin' }}</h1>
          <p class="text-[9px] text-[#9a6642] font-bold uppercase tracking-[0.2em] mt-1.5">Administration</p>
        </div>
      </NuxtLink>
    </div>

    <!-- Navigation Menu (Accordion) -->
    <nav class="flex-1 overflow-y-auto px-4 py-8 space-y-2 custom-scrollbar">
      
      <!-- Principal -->
      <div class="mb-4">
        <NuxtLink 
          to="/admin"
          class="group flex items-center justify-between px-5 py-3.5 transition-all duration-300"
          :class="isActiveStrict('/admin') ? 'bg-white dark:bg-[#1a1410] border border-[#e8ddd4] dark:border-[#9a6642]/30 text-[#9a6642]' : 'text-[#1a1208]/70 dark:text-[#faf8f5]/70 hover:text-[#1a1208] dark:hover:text-[#faf8f5] border border-transparent hover:bg-white dark:hover:bg-[#1a1410]'"
        >
          <div class="flex items-center gap-4">
            <Icon name="lucide:layout-dashboard" class="w-4 h-4" :class="isActiveStrict('/admin') ? 'text-[#9a6642]' : 'text-[#1a1208]/40 dark:text-[#faf8f5]/40 group-hover:text-[#9a6642]'" />
            <span class="text-[11px] uppercase tracking-widest font-bold">Tableau de Bord</span>
          </div>
          <span class="text-[10px]" :class="isActiveStrict('/admin') ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 group-hover:text-[#9a6642]'">✦</span>
        </NuxtLink>
      </div>

      <!-- Ventes & Clients -->
      <div class="mb-2">
        <button 
          @click="toggleMenu('ventes')"
          class="w-full flex items-center justify-between px-5 py-3 group hover:bg-white dark:hover:bg-[#1a1410] transition-all text-[#1a1208] dark:text-[#faf8f5]"
        >
          <div class="flex items-center gap-4">
            <span class="text-[10px] uppercase tracking-[0.2em] font-bold text-[#1a1208]/40 dark:text-[#faf8f5]/40 group-hover:text-[#9a6642] transition-colors">Ventes & Clients</span>
          </div>
          <Icon name="lucide:chevron-down" class="w-3 h-3 text-[#1a1208]/40 dark:text-[#faf8f5]/40 transition-transform duration-300" :class="{ 'rotate-180': openMenus.ventes }" />
        </button>
        <div v-show="openMenus.ventes" class="pl-12 pr-4 space-y-1 mt-1 mb-4 overflow-hidden">
          <NuxtLink to="/admin/commandes" class="group flex items-center justify-between py-2 transition-all" :class="isActive('/admin/commandes') ? 'text-[#9a6642]' : 'text-[#1a1208]/60 dark:text-[#faf8f5]/60 hover:text-[#1a1208] dark:hover:text-[#faf8f5]'">
            <span class="text-[11px] font-medium tracking-wide">Commandes</span>
            <span v-if="isActive('/admin/commandes')" class="text-[9px]">✦</span>
          </NuxtLink>

          <NuxtLink to="/admin/clients" class="group flex items-center justify-between py-2 transition-all" :class="isActive('/admin/clients') ? 'text-[#9a6642]' : 'text-[#1a1208]/60 dark:text-[#faf8f5]/60 hover:text-[#1a1208] dark:hover:text-[#faf8f5]'">
            <span class="text-[11px] font-medium tracking-wide">Clients</span>
            <span v-if="isActive('/admin/clients')" class="text-[9px]">✦</span>
          </NuxtLink>
        </div>
      </div>

      <!-- Catalogue E-Commerce -->
      <div class="mb-2">
        <button 
          @click="toggleMenu('catalogue')"
          class="w-full flex items-center justify-between px-5 py-3 group hover:bg-white dark:hover:bg-[#1a1410] transition-all text-[#1a1208] dark:text-[#faf8f5]"
        >
          <div class="flex items-center gap-4">
            <span class="text-[10px] uppercase tracking-[0.2em] font-bold text-[#1a1208]/40 dark:text-[#faf8f5]/40 group-hover:text-[#9a6642] transition-colors">Catalogue</span>
          </div>
          <Icon name="lucide:chevron-down" class="w-3 h-3 text-[#1a1208]/40 dark:text-[#faf8f5]/40 transition-transform duration-300" :class="{ 'rotate-180': openMenus.catalogue }" />
        </button>
        <div v-show="openMenus.catalogue" class="pl-12 pr-4 space-y-1 mt-1 mb-4">
          <NuxtLink to="/admin/produits" class="group flex items-center justify-between py-2 transition-all" :class="isActive('/admin/produits') ? 'text-[#9a6642]' : 'text-[#1a1208]/60 dark:text-[#faf8f5]/60 hover:text-[#1a1208] dark:hover:text-[#faf8f5]'">
            <span class="text-[11px] font-medium tracking-wide">Produits</span>
            <span v-if="isActive('/admin/produits')" class="text-[9px]">✦</span>
          </NuxtLink>
          <NuxtLink to="/admin/produits/categories" class="group flex items-center justify-between py-2 transition-all" :class="isActive('/admin/produits/categories') ? 'text-[#9a6642]' : 'text-[#1a1208]/60 dark:text-[#faf8f5]/60 hover:text-[#1a1208] dark:hover:text-[#faf8f5]'">
            <span class="text-[11px] font-medium tracking-wide">Catégories Produits</span>
            <span v-if="isActive('/admin/produits/categories')" class="text-[9px]">✦</span>
          </NuxtLink>
          <NuxtLink to="/admin/produits/mouvements" class="group flex items-center justify-between py-2 transition-all" :class="isActive('/admin/produits/mouvements') ? 'text-[#9a6642]' : 'text-[#1a1208]/60 dark:text-[#faf8f5]/60 hover:text-[#1a1208] dark:hover:text-[#faf8f5]'">
            <span class="text-[11px] font-medium tracking-wide">Mouvements (Stock)</span>
            <span v-if="isActive('/admin/produits/mouvements')" class="text-[9px]">✦</span>
          </NuxtLink>

        </div>
      </div>

      <!-- Salon de Coiffure -->
      <div class="mb-2">
        <button 
          @click="toggleMenu('salon')"
          class="w-full flex items-center justify-between px-5 py-3 group hover:bg-white dark:hover:bg-[#1a1410] transition-all text-[#1a1208] dark:text-[#faf8f5]"
        >
          <div class="flex items-center gap-4">
            <span class="text-[10px] uppercase tracking-[0.2em] font-bold text-[#1a1208]/40 dark:text-[#faf8f5]/40 group-hover:text-[#9a6642] transition-colors">Salon & RVD</span>
          </div>
          <Icon name="lucide:chevron-down" class="w-3 h-3 text-[#1a1208]/40 dark:text-[#faf8f5]/40 transition-transform duration-300" :class="{ 'rotate-180': openMenus.salon }" />
        </button>
        <div v-show="openMenus.salon" class="pl-12 pr-4 space-y-1 mt-1 mb-4">
          <NuxtLink to="/admin/reservations" class="group flex items-center justify-between py-2 transition-all" :class="isActive('/admin/reservations') ? 'text-[#9a6642]' : 'text-[#1a1208]/60 dark:text-[#faf8f5]/60 hover:text-[#1a1208] dark:hover:text-[#faf8f5]'">
            <span class="text-[11px] font-medium tracking-wide">Agenda</span>
            <span v-if="isActive('/admin/reservations')" class="text-[9px]">✦</span>
          </NuxtLink>
          <NuxtLink to="/admin/equipe" class="group flex items-center justify-between py-2 transition-all" :class="isActive('/admin/equipe') ? 'text-[#9a6642]' : 'text-[#1a1208]/60 dark:text-[#faf8f5]/60 hover:text-[#1a1208] dark:hover:text-[#faf8f5]'">
            <span class="text-[11px] font-medium tracking-wide">Équipe & Barbiers</span>
            <span v-if="isActive('/admin/equipe')" class="text-[9px]">✦</span>
          </NuxtLink>
          <NuxtLink to="/admin/service-categories" class="group flex items-center justify-between py-2 transition-all" :class="isActive('/admin/service-categories') ? 'text-[#9a6642]' : 'text-[#1a1208]/60 dark:text-[#faf8f5]/60 hover:text-[#1a1208] dark:hover:text-[#faf8f5]'">
            <span class="text-[11px] font-medium tracking-wide">Catégories Prestations</span>
            <span v-if="isActive('/admin/service-categories')" class="text-[9px]">✦</span>
          </NuxtLink>
          <NuxtLink to="/admin/services" class="group flex items-center justify-between py-2 transition-all" :class="isActive('/admin/services') ? 'text-[#9a6642]' : 'text-[#1a1208]/60 dark:text-[#faf8f5]/60 hover:text-[#1a1208] dark:hover:text-[#faf8f5]'">
            <span class="text-[11px] font-medium tracking-wide">Liste des Prestations</span>
            <span v-if="isActive('/admin/services')" class="text-[9px]">✦</span>
          </NuxtLink>

        </div>
      </div>

      <!-- Gestion de Contenu -->
      <div class="mb-2">
        <button 
          @click="toggleMenu('contenu')"
          class="w-full flex items-center justify-between px-5 py-3 group hover:bg-white dark:hover:bg-[#1a1410] transition-all text-[#1a1208] dark:text-[#faf8f5]"
        >
          <div class="flex items-center gap-4">
            <span class="text-[10px] uppercase tracking-[0.2em] font-bold text-[#1a1208]/40 dark:text-[#faf8f5]/40 group-hover:text-[#9a6642] transition-colors">Contenu (CMS)</span>
          </div>
          <Icon name="lucide:chevron-down" class="w-3 h-3 text-[#1a1208]/40 dark:text-[#faf8f5]/40 transition-transform duration-300" :class="{ 'rotate-180': openMenus.contenu }" />
        </button>
        <div v-show="openMenus.contenu" class="pl-12 pr-4 space-y-1 mt-1 mb-4">
          <NuxtLink to="/admin/bannieres" class="group flex items-center justify-between py-2 transition-all" :class="isActive('/admin/bannieres') ? 'text-[#9a6642]' : 'text-[#1a1208]/60 dark:text-[#faf8f5]/60 hover:text-[#1a1208] dark:hover:text-[#faf8f5]'">
            <span class="text-[11px] font-medium tracking-wide">Bannières (Hero)</span>
            <span v-if="isActive('/admin/bannieres')" class="text-[9px]">✦</span>
          </NuxtLink>
          <NuxtLink to="/admin/vitrine-services" class="group flex items-center justify-between py-2 transition-all" :class="isActive('/admin/vitrine-services') ? 'text-[#9a6642]' : 'text-[#1a1208]/60 dark:text-[#faf8f5]/60 hover:text-[#1a1208] dark:hover:text-[#faf8f5]'">
            <span class="text-[11px] font-medium tracking-wide">Vitrine Accueil</span>
            <span v-if="isActive('/admin/vitrine-services')" class="text-[9px]">✦</span>
          </NuxtLink>
          <NuxtLink to="/admin/temoignages" class="group flex items-center justify-between py-2 transition-all" :class="isActive('/admin/temoignages') ? 'text-[#9a6642]' : 'text-[#1a1208]/60 dark:text-[#faf8f5]/60 hover:text-[#1a1208] dark:hover:text-[#faf8f5]'">
            <span class="text-[11px] font-medium tracking-wide">Témoignages</span>
            <span v-if="isActive('/admin/temoignages')" class="text-[9px]">✦</span>
          </NuxtLink>
          <NuxtLink to="/admin/blog" class="group flex items-center justify-between py-2 transition-all" :class="isActive('/admin/blog') ? 'text-[#9a6642]' : 'text-[#1a1208]/60 dark:text-[#faf8f5]/60 hover:text-[#1a1208] dark:hover:text-[#faf8f5]'">
            <span class="text-[11px] font-medium tracking-wide">Articles de Blog</span>
            <span v-if="isActive('/admin/blog')" class="text-[9px]">✦</span>
          </NuxtLink>
        </div>
      </div>

      <!-- Système -->
      <div class="mb-4">
        <button 
          @click="toggleMenu('systeme')"
          class="w-full flex items-center justify-between px-5 py-3 group hover:bg-white dark:hover:bg-[#1a1410] transition-all text-[#1a1208] dark:text-[#faf8f5]"
        >
          <div class="flex items-center gap-4">
            <span class="text-[10px] uppercase tracking-[0.2em] font-bold text-[#1a1208]/40 dark:text-[#faf8f5]/40 group-hover:text-[#9a6642] transition-colors">Système</span>
          </div>
          <Icon name="lucide:chevron-down" class="w-3 h-3 text-[#1a1208]/40 dark:text-[#faf8f5]/40 transition-transform duration-300" :class="{ 'rotate-180': openMenus.systeme }" />
        </button>
        <div v-show="openMenus.systeme" class="pl-12 pr-4 space-y-1 mt-1 mb-4">
          <NuxtLink to="/admin/utilisateurs" class="group flex items-center justify-between py-2 transition-all" :class="isActive('/admin/utilisateurs') ? 'text-[#9a6642]' : 'text-[#1a1208]/60 dark:text-[#faf8f5]/60 hover:text-[#1a1208] dark:hover:text-[#faf8f5]'">
            <span class="text-[11px] font-medium tracking-wide">Utilisateurs & Rôles</span>
            <span v-if="isActive('/admin/utilisateurs')" class="text-[9px]">✦</span>
          </NuxtLink>
          <NuxtLink to="/admin/parametres" class="group flex items-center justify-between py-2 transition-all" :class="isActive('/admin/parametres') ? 'text-[#9a6642]' : 'text-[#1a1208]/60 dark:text-[#faf8f5]/60 hover:text-[#1a1208] dark:hover:text-[#faf8f5]'">
            <span class="text-[11px] font-medium tracking-wide">Paramètres Généraux</span>
            <span v-if="isActive('/admin/parametres')" class="text-[9px]">✦</span>
          </NuxtLink>
        </div>
      </div>
    </nav>

    <!-- Footer -->
    <div class="border-t border-[#e8ddd4] dark:border-[#9a6642]/20 p-6 bg-white dark:bg-[#1a1410] transition-colors duration-500">
      <button 
        @click="logout"
        class="w-full flex items-center justify-center gap-3 px-4 py-3 bg-[#1a1208] dark:bg-[#faf8f5] text-white dark:text-[#1a1208] text-[10px] font-bold uppercase tracking-[0.2em] hover:bg-[#6b4226] dark:hover:bg-[#dcbfa6] transition-all duration-300"
      >
        <Icon name="lucide:log-out" class="w-4 h-4" />
        <span>Quitter l'Admin</span>
      </button>
    </div>
  </aside>
</template>

<script setup>
import { computed, reactive, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useParametreStore } from '~/stores/parametre'
import { getFileUrl } from '~~/config'

defineProps({
  isOpen: {
    type: Boolean,
    default: false
  }
})

defineEmits(['close'])

const route = useRoute()
const parametreStore = useParametreStore()

// L'état des accordéons
const openMenus = reactive({
  ventes: false,
  catalogue: false,
  salon: false,
  contenu: false,
  systeme: false
})

const toggleMenu = (menu) => {
  openMenus[menu] = !openMenus[menu]
}

// Fonction pour ouvrir automatiquement le bon menu en fonction de l'URL actuelle
onMounted(() => {
  parametreStore.fetchSettings()
  
  if (route.path.includes('/commandes') || route.path.includes('/factures') || route.path.includes('/clients')) {
    openMenus.ventes = true
  }
  if (route.path.includes('/produits') || route.path.includes('/categories') || route.path.includes('/stocks')) {
    openMenus.catalogue = true
  }
  if (route.path.includes('/reservations') || route.path.includes('/equipe') || route.path.includes('/services') || route.path.includes('/staff')) {
    openMenus.salon = true
  }
  if (route.path.includes('/blog') || route.path.includes('/temoignages') || route.path.includes('/pages') || route.path.includes('/bannieres') || route.path.includes('/vitrine-services')) {
    openMenus.contenu = true
  }
  if (route.path.includes('/utilisateurs') || route.path.includes('/parametres')) {
    openMenus.systeme = true
  }
})

const isActiveStrict = (path) => {
  return route.path === path || route.path === path + '/'
}

const isActive = (path) => {
  return route.path === path || route.path.startsWith(path + '/')
}

const logout = () => {
  navigateTo('/')
}
</script>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;1,300;1,600&family=Montserrat:wght@300;400;500;600;700&display=swap');
.font-serif {
  font-family: 'Cormorant Garamond', Georgia, serif;
}
.font-montserrat {
  font-family: 'Montserrat', sans-serif;
}

.custom-scrollbar::-webkit-scrollbar {
  width: 3px;
}
.custom-scrollbar::-webkit-scrollbar-track {
  background: transparent;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: #e8ddd4;
  border-radius: 10px;
}
html.dark .custom-scrollbar::-webkit-scrollbar-thumb {
  background: #9a6642;
  opacity: 0.3;
}
.custom-scrollbar::-webkit-scrollbar-thumb:hover {
  background: #9a6642;
}
/* For Firefox */
.custom-scrollbar {
  scrollbar-width: thin;
  scrollbar-color: #e8ddd4 transparent;
}
html.dark .custom-scrollbar {
  scrollbar-color: rgba(154, 102, 66, 0.3) transparent;
}
</style>

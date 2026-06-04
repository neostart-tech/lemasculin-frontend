<template>
  <header class="sticky top-0 z-40 bg-[#faf8f5]/95 dark:bg-[#0a0a0a]/95 backdrop-blur-xl border-b border-[#e8ddd4] dark:border-[#9a6642]/20 px-6 py-4 transition-colors duration-500 font-montserrat">
    <div class="flex items-center justify-between">
      <!-- Left: Menu Toggle + Breadcrumb -->
      <div class="flex items-center gap-6">
        <button 
          @click="$emit('toggle-sidebar')"
          class="md:hidden p-2 text-[#1a1208] dark:text-[#faf8f5] hover:text-[#9a6642] dark:hover:text-[#9a6642] transition-colors"
        >
          <Icon name="lucide:menu" class="w-5 h-5" />
        </button>

        <!-- Breadcrumb -->
        <div class="hidden sm:flex items-center gap-3 text-[10px] font-bold uppercase tracking-[0.2em] text-[#1a1208]/50 dark:text-[#faf8f5]/50">
          <NuxtLink to="/admin" class="hover:text-[#9a6642] dark:hover:text-[#9a6642] transition-colors">
            Admin
          </NuxtLink>
          <span class="text-[8px]">✦</span>
          <span class="text-[#1a1208] dark:text-[#faf8f5]">{{ pageName }}</span>
        </div>
      </div>

      <!-- Right: Actions -->
      <div class="flex items-center gap-6">
        <!-- Search -->
        <div class="hidden md:flex flex-row items-center relative">
          <Icon name="lucide:search" class="w-4 h-4 text-[#1a1208]/40 dark:text-[#faf8f5]/40 absolute left-4 pointer-events-none" />
          <input 
            type="text" 
            placeholder="Recherche..." 
            class="bg-white dark:bg-[#1a1410] border border-[#e8ddd4] dark:border-[#9a6642]/20 pl-11 pr-4 py-2.5 text-[12px] text-[#1a1208] dark:text-[#faf8f5] placeholder:text-[#1a1208]/40 dark:placeholder:text-[#faf8f5]/40 focus:border-[#9a6642] dark:focus:border-[#9a6642] outline-none transition-colors font-medium w-64 uppercase tracking-widest placeholder:uppercase"
          />
        </div>

        <!-- Theme Toggle -->
        <button 
          @click="toggleTheme" 
          class="p-2 text-[#1a1208] dark:text-[#faf8f5] hover:text-[#9a6642] dark:hover:text-[#9a6642] transition-colors"
          title="Basculer le thème"
        >
          <Icon :name="colorMode.value === 'dark' ? 'lucide:sun' : 'lucide:moon'" class="w-4 h-4" />
        </button>

        <!-- Notifications -->
        <button class="relative p-2 text-[#1a1208] dark:text-[#faf8f5] hover:text-[#9a6642] dark:hover:text-[#9a6642] transition-colors group">
          <Icon name="lucide:bell" class="w-4 h-4" />
          <span class="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-[#6b4226] rounded-full ring-2 ring-[#faf8f5] dark:ring-[#0a0a0a]"></span>
        </button>

        <!-- User Menu -->
        <div class="relative flex items-center gap-4 pl-6 border-l border-[#e8ddd4] dark:border-[#9a6642]/20" ref="userMenuRef">
          <div class="text-right hidden sm:block">
            <p class="text-[9px] font-bold text-[#1a1208] dark:text-[#faf8f5] tracking-[0.2em] uppercase mb-0.5">L'Administrateur</p>
            <p class="text-[14px] font-serif italic text-[#9a6642] leading-none">Profil</p>
          </div>
          <button @click="isUserMenuOpen = !isUserMenuOpen" class="w-11 h-11 bg-[#1a1208] dark:bg-[#faf8f5] hover:bg-[#6b4226] dark:hover:bg-[#dcbfa6] flex items-center justify-center transition-colors overflow-hidden cursor-pointer border-none rounded-none shadow-sm group">
            <span class="text-white dark:text-[#1a1208] font-serif italic text-xl -mb-1 group-hover:text-white transition-colors">L</span>
          </button>
          
          <!-- Dropdown Menu -->
          <transition 
            enter-active-class="transition ease-out duration-300"
            enter-from-class="opacity-0 translate-y-3"
            enter-to-class="opacity-100 translate-y-0"
            leave-active-class="transition ease-in duration-200"
            leave-from-class="opacity-100 translate-y-0"
            leave-to-class="opacity-0 translate-y-2"
          >
            <div v-if="isUserMenuOpen" class="absolute right-0 top-full mt-3 w-64 bg-white dark:bg-[#1a1410] border border-[#e8ddd4] dark:border-[#9a6642]/20 shadow-2xl z-50">
              <div class="p-6 border-b border-[#e8ddd4] dark:border-[#9a6642]/20 bg-[#faf8f5] dark:bg-[#0a0a0a] text-center">
                <p class="text-[10px] font-bold uppercase tracking-[0.2em] text-[#1a1208] dark:text-[#faf8f5]">Le Masculin</p>
                <p class="text-[15px] font-serif italic text-[#6b4226] dark:text-[#9a6642] mt-2">admin@lemasculin.com</p>
              </div>
              <div class="py-3">
                <NuxtLink to="/admin/profil" class="group flex items-center justify-between px-6 py-3 hover:bg-[#faf8f5] dark:hover:bg-[#0a0a0a] transition-colors cursor-pointer">
                  <div class="flex items-center gap-4 text-[#1a1208] dark:text-[#faf8f5]">
                    <Icon name="lucide:user" class="w-4 h-4 text-[#9a6642]" />
                    <span class="text-[11px] uppercase tracking-widest font-bold">Mon Profil</span>
                  </div>
                  <span class="text-[#9a6642] text-[10px] opacity-0 group-hover:opacity-100 transition-opacity">✦</span>
                </NuxtLink>
                <NuxtLink to="/admin/parametres" class="group flex items-center justify-between px-6 py-3 hover:bg-[#faf8f5] dark:hover:bg-[#0a0a0a] transition-colors cursor-pointer">
                  <div class="flex items-center gap-4 text-[#1a1208] dark:text-[#faf8f5]">
                    <Icon name="lucide:settings" class="w-4 h-4 text-[#9a6642]" />
                    <span class="text-[11px] uppercase tracking-widest font-bold">Paramètres</span>
                  </div>
                  <span class="text-[#9a6642] text-[10px] opacity-0 group-hover:opacity-100 transition-opacity">✦</span>
                </NuxtLink>
              </div>
              <div class="border-t border-[#e8ddd4] dark:border-[#9a6642]/20 p-4 text-center">
                <button @click="logout" class="w-full py-3 bg-white dark:bg-[#1a1410] border border-[#1a1208] dark:border-[#faf8f5] text-[#1a1208] dark:text-[#faf8f5] text-[10px] font-bold uppercase tracking-[0.2em] hover:bg-[#1a1208] dark:hover:bg-[#faf8f5] hover:text-white dark:hover:text-[#1a1208] transition-colors cursor-pointer">
                  Déconnexion
                </button>
              </div>
            </div>
          </transition>
        </div>
      </div>
    </div>
  </header>
</template>

<script setup>
import { computed, ref, onMounted, onUnmounted } from 'vue'
import { useRoute } from 'vue-router'

defineEmits(['toggle-sidebar'])

const route = useRoute()
const colorMode = useColorMode()

const toggleTheme = () => {
  colorMode.preference = colorMode.value === 'dark' ? 'light' : 'dark'
}

// Dropdown Logic
const isUserMenuOpen = ref(false)
const userMenuRef = ref(null)

const closeMenu = (e) => {
  if (userMenuRef.value && !userMenuRef.value.contains(e.target)) {
    isUserMenuOpen.value = false
  }
}

onMounted(() => {
  document.addEventListener('click', closeMenu)
})

onUnmounted(() => {
  document.removeEventListener('click', closeMenu)
})

const logout = () => {
  navigateTo('/')
}

const pageName = computed(() => {
  const pathMap = {
    '/admin': 'Tableau de Bord',
    '/admin/commandes': 'Commandes',
    '/admin/clients': 'Clients',
    '/admin/produits': 'Produits',
    '/admin/categories': 'Catégories',
    '/admin/services': 'Services',
    '/admin/pages': 'Pages',
    '/admin/temoignages': 'Témoignages',
    '/admin/reservations': 'Réservations',
    '/admin/utilisateurs': 'Utilisateurs',
    '/admin/parametres': 'Paramètres'
  }
  return pathMap[route.path] || 'Page'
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
</style>

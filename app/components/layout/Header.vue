<template>
  <header 
    class="fixed top-0 left-0 w-full z-50 transition-all duration-500 ease-in-out font-sans"
    :class="[isScrolled ? 'bg-black py-4 shadow-2xl' : 'bg-transparent py-8']"
  >
    <div class="w-full max-w-[1400px] mx-auto px-4 lg:px-8 flex justify-between items-center gap-4 lg:gap-8">
      <!-- Logo -->
      <NuxtLink to="/" class="group flex items-center shrink-0">
        <div class="relative w-20 lg:w-24 h-20 lg:h-24 transition-all duration-500">
          <img src="/logo.png" alt="Logo" class="w-full h-full object-contain transition-transform duration-500 group-hover:scale-105" />
        </div>
      </NuxtLink>

      <!-- Navigation Desktop -->
      <nav class="hidden lg:flex items-center gap-10 xl:gap-14">
        <NuxtLink 
          v-for="link in navLinks" 
          :key="link.path" 
          :to="link.path"
          class="text-[10px] xl:text-[11px] font-normal uppercase tracking-[0.2em] xl:tracking-[0.3em] text-white hover:text-brown-500 transition-colors relative py-2 overflow-hidden group whitespace-nowrap"
        >
          {{ link.name }}
          <span 
            class="absolute bottom-0 left-0 w-full h-[1px] transition-transform duration-300"
            :class="$route.path === link.path ? 'bg-white translate-x-0' : 'bg-brown-500 translate-x-[-105%] group-hover:translate-x-0'"
          ></span>
        </NuxtLink>
      </nav>

      <!-- Actions -->
      <div class="flex items-center gap-4 xl:gap-6 shrink-0">
        <NuxtLink 
          to="/panier" 
          class="hidden sm:flex items-center gap-2 text-white hover:text-brown-500 transition-colors relative whitespace-nowrap"
        >
          <span class="text-[10px] xl:text-[11px] font-normal uppercase tracking-[0.2em] xl:tracking-[0.3em]">Panier</span>
          <span v-if="cartCount > 0" class="absolute -top-2 -right-3 bg-brown-500 text-white text-[10px] font-bold rounded-full w-4 h-4 flex items-center justify-center">
            {{ cartCount }}
          </span>
        </NuxtLink>
        <NuxtLink 
          to="/reservation" 
          class="hidden sm:block border border-white/20 text-white hover:bg-brown-500 hover:border-brown-500 px-5 xl:px-6 py-2 xl:py-2.5 text-[10px] xl:text-[11px] font-normal uppercase tracking-[0.2em] xl:tracking-[0.3em] transition-all duration-300 whitespace-nowrap"
        >
          Réserver
        </NuxtLink>
        <button class="lg:hidden text-white hover:text-brown-500 transition-colors" @click="isMenuOpen = !isMenuOpen">
          <span class="text-[10px] font-black uppercase tracking-widest">{{ isMenuOpen ? 'Fermer' : 'Menu' }}</span>
        </button>
      </div>
    </div>

    <!-- Mobile Menu -->
    <Transition name="fade">
      <div v-if="isMenuOpen" class="fixed inset-0 bg-black/98 z-40 md:hidden flex flex-col items-center justify-center p-10 mt-20">
        <div class="flex flex-col gap-8 text-center">
          <NuxtLink 
            v-for="link in navLinks" 
            :key="link.path" 
            :to="link.path"
            @click="isMenuOpen = false"
            class="text-3xl font-normal text-white uppercase tracking-tighter hover:text-brown-500 transition-colors italic relative overflow-hidden group py-2"
          >
            {{ link.name }}
            <span 
              class="absolute bottom-0 left-0 w-full h-[2px] transition-transform duration-300"
              :class="$route.path === link.path ? 'bg-white translate-x-0' : 'bg-brown-500 translate-x-[-105%] group-hover:translate-x-0'"
            ></span>
          </NuxtLink>
          <NuxtLink 
            to="/reservation" 
            @click="isMenuOpen = false"
            class="mt-6 inline-block text-brown-500 text-xs font-black uppercase tracking-[0.4em] border-b border-brown-900 pb-2"
          >
            Réserver mon Soin ➜
          </NuxtLink>
        </div>
      </div>
    </Transition>
  </header>
</template>

<script setup>
import { ref, onMounted, onUnmounted, computed } from 'vue'
import { useCart } from '~/composables/useCart'

const isScrolled = ref(false)
const isMenuOpen = ref(false)
const { cart } = useCart()

const cartCount = computed(() => cart.value.reduce((total, item) => total + item.quantity, 0))

const navLinks = [
  { name: 'Accueil', path: '/' },
  { name: 'Services', path: '/services' },
  { name: 'Boutique', path: '/boutique' },
  { name: 'Journal', path: '/blog' },
  { name: 'À Propos', path: '/a-propos' },
  { name: 'Contact', path: '/contact' },
  { name: 'Mon Espace', path: '/mon-compte' }
]

const handleScroll = () => {
  isScrolled.value = window.scrollY > 50
}

onMounted(() => {
  window.addEventListener('scroll', handleScroll)
  handleScroll()
})

onUnmounted(() => {
  window.removeEventListener('scroll', handleScroll)
})
</script>

<style scoped>
.fade-enter-active, .fade-leave-active {
  transition: opacity 0.5s ease;
}
.fade-enter-from, .fade-leave-to {
  opacity: 0;
}

@keyframes fadeInUp {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
.animate-fade-in-up {
  animation: fadeInUp 1s cubic-bezier(0.16, 1, 0.3, 1) forwards;
}

@keyframes zoomIn {
  from {
    transform: scale(1);
  }
  to {
    transform: scale(1.05);
  }
}
.animate-zoom-in {
  animation: zoomIn 10s ease-in-out infinite alternate;
}
</style>
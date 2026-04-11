<template>
  <div class="page-wrapper bg-[#faf8f5] min-h-screen flex flex-col font-montserrat text-[#1a1208] overflow-x-hidden selection:bg-[#c6a47e] selection:text-white">
    
    <Breadcrumb title="votre sélection" pageName="Panier" />

    <main class="relative z-10 w-full max-w-[1200px] mx-auto px-6 lg:px-12 pb-32 pt-16">
      
      <!-- Header Section -->
      <section class="mb-16" data-aos="fade-up">
        <p class="text-[9px] uppercase tracking-[0.4em] text-[#9a6642] mb-6 font-bold">Le Masculin</p>
        <h1 class="font-serif text-5xl md:text-6xl italic text-[#1a1208] leading-tight">Mon Panier</h1>
        <div class="w-24 h-px bg-[#e8ddd4] mt-8"></div>
      </section>

      <!-- Empty Cart -->
      <div v-if="cart.length === 0" class="text-center py-20 bg-white border border-[#e8ddd4]" data-aos="fade-up">
        <p class="font-serif text-3xl italic text-[#1a1208]/40 mb-10">Votre panier est actuellement vide</p>
        <NuxtLink 
          to="/boutique"
          class="inline-flex items-center justify-center border border-[#6b4226] text-[#6b4226] hover:bg-[#6b4226] hover:text-white transition-colors duration-300 px-10 py-5 text-[10px] font-bold uppercase tracking-widest"
        >
          Découvrir la Boutique
        </NuxtLink>
      </div>

      <!-- Cart Content -->
      <div v-else class="grid grid-cols-1 lg:grid-cols-12 gap-16 items-start">
        
        <!-- Items List -->
        <div class="lg:col-span-8 space-y-8" data-aos="fade-right">
          <div 
            v-for="item in cart" 
            :key="item.id"
            class="flex flex-col md:flex-row gap-8 items-center bg-white border border-[#e8ddd4] p-8 group hover:border-[#9a6642] transition-colors duration-500"
          >
            <!-- Product Image -->
            <div class="w-32 h-32 flex-shrink-0 bg-[#faf8f5] overflow-hidden">
              <img 
                :src="item.image" 
                :alt="item.name"
                class="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all duration-[1s]"
              />
            </div>

            <!-- Product Details -->
            <div class="flex-1 text-center md:text-left">
              <h3 class="font-serif text-2xl italic text-[#1a1208] mb-2">{{ item.name }}</h3>
              <p class="text-[13px] text-[#9a6642] font-bold tracking-widest uppercase mb-4">{{ item.price.toLocaleString() }} FCFA</p>
              
              <!-- Quantity Controls -->
              <div class="inline-flex items-center border border-[#e8ddd4] bg-[#faf8f5]">
                <button 
                  @click="updateQuantity(item.id, item.quantity - 1)"
                  class="px-4 py-2 text-[#1a1208] hover:bg-white transition-colors text-[12px]"
                >
                  －
                </button>
                <span class="w-10 text-center text-[12px] font-bold">
                  {{ item.quantity }}
                </span>
                <button 
                  @click="updateQuantity(item.id, item.quantity + 1)"
                  class="px-4 py-2 text-[#1a1208] hover:bg-white transition-colors text-[12px]"
                >
                  ＋
                </button>
              </div>
            </div>

            <!-- Price & Remove -->
            <div class="text-right flex flex-col items-center md:items-end justify-between self-stretch py-2">
              <p class="font-serif text-2xl text-[#1a1208]">
                {{ (item.price * item.quantity).toLocaleString() }} <span class="text-[14px] uppercase font-sans font-bold">FCFA</span>
              </p>
              <button 
                @click="removeFromCart(item.id)"
                class="text-[9px] font-bold uppercase tracking-widest text-[#1a1208]/40 hover:text-red-800 transition-colors border-b border-transparent hover:border-red-800 pt-4"
              >
                Retirer l'article
              </button>
            </div>
          </div>
        </div>

        <!-- Order Summary -->
        <aside class="lg:col-span-4" data-aos="fade-left">
          <div class="bg-white border border-[#e8ddd4] p-10 sticky top-32">
            <h2 class="font-serif text-3xl italic text-[#1a1208] mb-10">Résumé</h2>
            
            <div class="space-y-6 mb-10 pb-10 border-b border-[#e8ddd4]">
              <div class="flex justify-between text-[11px] font-bold uppercase tracking-widest">
                <span class="text-[#1a1208]/40">Articles</span>
                <span class="text-[#1a1208]">{{ totalItems }}</span>
              </div>
              <div class="flex justify-between text-[11px] font-bold uppercase tracking-widest">
                <span class="text-[#1a1208]/40">Sous-total</span>
                <span class="text-[#1a1208]">{{ getTotal().toLocaleString() }} FCFA</span>
              </div>
              <div class="flex justify-between text-[11px] font-bold uppercase tracking-widest">
                <span class="text-[#1a1208]/40">Livraison</span>
                <span class="text-[#1a1208]">{{ shipping.toLocaleString() }} FCFA</span>
              </div>
            </div>

            <div class="flex justify-between items-end mb-12">
              <span class="font-serif text-2xl italic">Total</span>
              <span class="font-serif text-3xl text-[#6b4226]">{{ (getTotal() + shipping).toLocaleString() }} FCFA</span>
            </div>

            <div class="space-y-4">
              <NuxtLink 
                to="/validation-commande"
                class="block w-full bg-[#1a1208] text-white text-center py-5 text-[10px] font-bold uppercase tracking-widest hover:bg-[#6b4226] transition-colors duration-300 shadow-xl"
              >
                Passer la Commande
              </NuxtLink>
              <NuxtLink 
                to="/boutique"
                class="block w-full border border-[#1a1208] text-[#1a1208] text-center py-5 text-[10px] font-bold uppercase tracking-widest hover:bg-[#faf8f5] transition-colors duration-300"
              >
                Continuer les Achats
              </NuxtLink>
            </div>

            <p class="mt-10 text-[10px] text-[#1a1208]/40 text-center leading-relaxed">
              Taxe incluse. Frais de port calculés lors du paiement.
            </p>
          </div>
        </aside>

      </div>
    </main>
  </div>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { useCart } from '~/composables/useCart'
import AOS from 'aos'
import 'aos/dist/aos.css'
import Breadcrumb from '@/components/layout/Breadcrumb.vue'

const { cart, removeFromCart, updateQuantity, getTotal } = useCart()

const shipping = 5000 // Prix en FCFA

const totalItems = computed(() => {
  return cart.value.reduce((total, item) => total + item.quantity, 0)
})

onMounted(() => {
  if (process.client) {
    AOS.init({
      duration: 1000,
      once: true,
      easing: 'ease-out-cubic'
    })
  }
})

useHead({
  title: 'Votre Panier | Le Masculin',
  meta: [
    { name: 'description', content: "Récapitulatif de vos articles sélectionnés chez Le Masculin." }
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
</style>

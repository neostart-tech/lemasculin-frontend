<template>
  <div class="page-wrapper bg-[#faf8f5] min-h-screen flex flex-col font-montserrat text-[#1a1208] overflow-x-hidden selection:bg-[#c6a47e] selection:text-white">
    
    <Breadcrumb title="Finalisation" pageName="Paiement" />

    <main class="relative z-10 w-full max-w-[1200px] mx-auto px-6 lg:px-12 pb-32 pt-16">
      
      <!-- Header Section -->
      <section class="mb-16" data-aos="fade-up">
        <p class="text-[9px] uppercase tracking-[0.4em] text-[#9a6642] mb-6 font-bold">Le Masculin</p>
        <h1 class="font-serif text-5xl md:text-6xl italic text-[#1a1208] leading-tight">Validation</h1>
        <div class="w-24 h-px bg-[#e8ddd4] mt-8"></div>
      </section>

      <!-- Empty Cart Redirect -->
      <div v-if="cart.length === 0" class="text-center py-20 bg-white border border-[#e8ddd4]" data-aos="fade-up">
        <p class="font-serif text-3xl italic text-[#1a1208]/40 mb-10">Votre panier est vide</p>
        <NuxtLink 
          to="/boutique"
          class="inline-flex items-center justify-center border border-[#6b4226] text-[#6b4226] hover:bg-[#6b4226] hover:text-white transition-colors duration-300 px-10 py-5 text-[10px] font-bold uppercase tracking-widest"
        >
          Retour à la Boutique
        </NuxtLink>
      </div>

      <!-- Checkout Form -->
      <div v-else class="grid grid-cols-1 lg:grid-cols-12 gap-16 items-start">
        
        <!-- Form Area -->
        <div class="lg:col-span-8" data-aos="fade-right">
          <form @submit.prevent="submitOrder" class="space-y-12">
            
            <!-- Personal Information -->
            <section class="bg-white border border-[#e8ddd4] p-10">
              <h2 class="font-serif text-3xl italic text-[#1a1208] mb-10 flex items-center gap-4">
                <span class="text-[14px] font-sans font-bold not-italic w-8 h-8 rounded-full border border-[#1a1208] flex items-center justify-center">1</span>
                Informations Personnelles
              </h2>
              <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div class="space-y-2">
                  <label class="text-[10px] font-bold uppercase tracking-widest text-[#1a1208]/60">Prénom</label>
                  <input 
                    v-model="form.firstName"
                    type="text"
                    required
                    class="w-full bg-[#faf8f5] border border-[#e8ddd4] px-5 py-4 text-[13px] font-medium outline-none focus:border-[#6b4226] transition-colors"
                  />
                </div>
                <div class="space-y-2">
                  <label class="text-[10px] font-bold uppercase tracking-widest text-[#1a1208]/60">Nom</label>
                  <input 
                    v-model="form.lastName"
                    type="text"
                    required
                    class="w-full bg-[#faf8f5] border border-[#e8ddd4] px-5 py-4 text-[13px] font-medium outline-none focus:border-[#6b4226] transition-colors"
                  />
                </div>
                <div class="md:col-span-2 space-y-2">
                  <label class="text-[10px] font-bold uppercase tracking-widest text-[#1a1208]/60">Email</label>
                  <input 
                    v-model="form.email"
                    type="email"
                    required
                    class="w-full bg-[#faf8f5] border border-[#e8ddd4] px-5 py-4 text-[13px] font-medium outline-none focus:border-[#6b4226] transition-colors"
                  />
                </div>
                <div class="md:col-span-2 space-y-2">
                  <label class="text-[10px] font-bold uppercase tracking-widest text-[#1a1208]/60">Téléphone</label>
                  <input 
                    v-model="form.phone"
                    type="tel"
                    required
                    class="w-full bg-[#faf8f5] border border-[#e8ddd4] px-5 py-4 text-[13px] font-medium outline-none focus:border-[#6b4226] transition-colors"
                  />
                </div>
              </div>
            </section>

            <!-- Shipping Address -->
            <section class="bg-white border border-[#e8ddd4] p-10">
              <h2 class="font-serif text-3xl italic text-[#1a1208] mb-10 flex items-center gap-4">
                <span class="text-[14px] font-sans font-bold not-italic w-8 h-8 rounded-full border border-[#1a1208] flex items-center justify-center">2</span>
                Adresse de Livraison
              </h2>
              <div class="space-y-8">
                <div class="space-y-2">
                  <label class="text-[10px] font-bold uppercase tracking-widest text-[#1a1208]/60">Adresse complète</label>
                  <input 
                    v-model="form.address"
                    type="text"
                    required
                    class="w-full bg-[#faf8f5] border border-[#e8ddd4] px-5 py-4 text-[13px] font-medium outline-none focus:border-[#6b4226] transition-colors"
                  />
                </div>
                <div class="grid grid-cols-1 md:grid-cols-3 gap-8">
                  <div class="space-y-2">
                    <label class="text-[10px] font-bold uppercase tracking-widest text-[#1a1208]/60">Code Postal</label>
                    <input 
                      v-model="form.zipCode"
                      type="text"
                      required
                      class="w-full bg-[#faf8f5] border border-[#e8ddd4] px-5 py-4 text-[13px] font-medium outline-none focus:border-[#6b4226] transition-colors"
                    />
                  </div>
                  <div class="md:col-span-2 space-y-2">
                    <label class="text-[10px] font-bold uppercase tracking-widest text-[#1a1208]/60">Ville</label>
                    <input 
                      v-model="form.city"
                      type="text"
                      required
                      class="w-full bg-[#faf8f5] border border-[#e8ddd4] px-5 py-4 text-[13px] font-medium outline-none focus:border-[#6b4226] transition-colors"
                    />
                  </div>
                </div>
              </div>
            </section>

            <!-- Payment Method -->
            <section class="bg-white border border-[#e8ddd4] p-10">
              <h2 class="font-serif text-3xl italic text-[#1a1208] mb-10 flex items-center gap-4">
                <span class="text-[14px] font-sans font-bold not-italic w-8 h-8 rounded-full border border-[#1a1208] flex items-center justify-center">3</span>
                Méthode de Paiement
              </h2>
              <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
                <label 
                  v-for="method in paymentMethods" 
                  :key="method.id"
                  class="relative group cursor-pointer"
                >
                  <input 
                    v-model="form.paymentMethod"
                    type="radio"
                    :value="method.id"
                    class="peer hidden"
                  />
                  <div class="border border-[#e8ddd4] p-6 text-center peer-checked:border-[#6b4226] peer-checked:bg-[#6b4226]/5 transition-all duration-300">
                    <span class="text-[10px] font-bold uppercase tracking-widest text-[#1a1208]">{{ method.name }}</span>
                  </div>
                </label>
              </div>
            </section>

            <!-- Terms -->
            <div class="flex items-center gap-4 px-4">
              <input 
                v-model="form.agreeTerms"
                type="checkbox"
                id="terms"
                class="w-4 h-4 border-[#e8ddd4] text-[#6b4226] focus:ring-[#6b4226]"
              />
              <label for="terms" class="text-[11px] font-medium text-[#1a1208]/60 leading-relaxed italic">
                J'accepte les conditions générales et la politique de confidentialité de la Maison Le Masculin.
              </label>
            </div>

            <!-- Submit Button -->
            <button 
              type="submit"
              :disabled="!form.agreeTerms || isSubmitting"
              class="w-full bg-[#1a1208] text-white py-6 text-[11px] font-bold uppercase tracking-widest hover:bg-[#6b4226] disabled:bg-[#e8ddd4] disabled:text-[#1a1208]/30 transition-all duration-500 shadow-2xl"
            >
              <span v-if="!isSubmitting">Confirmer le paiement — {{ (getTotal() + shipping).toLocaleString() }} FCFA</span>
              <span v-else class="flex items-center justify-center gap-3">
                <svg class="animate-spin h-4 w-4 text-white" viewBox="0 0 24 24">
                  <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" fill="none"></circle>
                  <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Traitement en cours...
              </span>
            </button>
          </form>
        </div>

        <!-- Order Summary -->
        <aside class="lg:col-span-4" data-aos="fade-left">
          <div class="bg-white border border-[#e8ddd4] p-10 sticky top-32">
            <h2 class="font-serif text-3xl italic text-[#1a1208] mb-10">Ma Commande</h2>
            
            <!-- Items -->
            <div class="space-y-6 mb-10 pb-10 border-b border-[#e8ddd4]">
              <div 
                v-for="item in cart" 
                :key="item.id"
                class="flex justify-between items-start"
              >
                <div class="pr-4">
                  <p class="text-[12px] font-bold text-[#1a1208] leading-tight mb-1">{{ item.name }}</p>
                  <p class="text-[10px] uppercase tracking-widest text-[#1a1208]/40">Quantité: {{ item.quantity }}</p>
                </div>
                <span class="text-[12px] font-bold text-[#1a1208]">{{ (item.price * item.quantity).toLocaleString() }} FCFA</span>
              </div>
            </div>

            <!-- Totals -->
            <div class="space-y-4 mb-10 pb-10 border-b border-[#e8ddd4]">
              <div class="flex justify-between text-[11px] font-bold tracking-widest text-[#1a1208]/40 uppercase">
                <span>Sous-total</span>
                <span>{{ getTotal().toLocaleString() }} FCFA</span>
              </div>
              <div class="flex justify-between text-[11px] font-bold tracking-widest text-[#1a1208]/40 uppercase">
                <span>Livraison</span>
                <span>{{ shipping.toLocaleString() }} FCFA</span>
              </div>
            </div>

            <div class="flex justify-between items-end">
              <span class="font-serif text-2xl italic">Total</span>
              <span class="font-serif text-3xl text-[#6b4226]">{{ (getTotal() + shipping).toLocaleString() }} FCFA</span>
            </div>

            <NuxtLink 
              to="/panier"
              class="block text-center mt-10 text-[9px] font-bold uppercase tracking-widest text-[#1a1208]/40 hover:text-[#1a1208] transition-colors border-b border-transparent hover:border-[#1a1208] inline-block"
            >
              Modifier mon panier
            </NuxtLink>
          </div>
        </aside>

      </div>
    </main>

    <!-- Success Modal -->
    <Transition name="fade">
      <div v-if="showSuccess" class="fixed inset-0 bg-[#1a1208]/95 backdrop-blur-sm flex items-center justify-center z-[100] px-6">
        <div class="bg-[#faf8f5] w-full max-w-xl p-16 text-center relative overflow-hidden" data-aos="zoom-in">
          <div class="absolute top-0 left-0 w-full h-1 bg-[#6b4226]"></div>
          
          <div class="w-20 h-20 rounded-full border border-[#e8ddd4] flex items-center justify-center mx-auto mb-10">
            <span class="text-3xl text-[#6b4226]">✦</span>
          </div>
          
          <h3 class="font-serif text-4xl italic text-[#1a1208] mb-6">Merci pour votre confiance.</h3>
          <p class="text-[13px] text-[#1a1208]/60 leading-relaxed mb-10 font-medium">
            Votre commande a été confirmée avec succès. <br>
            Un email récapitulatif a été envoyé à <strong class="text-[#1a1208]">{{ form.email }}</strong>.
          </p>
          
          <div class="bg-white border border-[#e8ddd4] p-6 mb-12">
            <p class="text-[9px] font-bold uppercase tracking-[0.3em] text-[#9a6642] mb-2">Numéro de Commande</p>
            <p class="font-mono text-xl font-bold text-[#1a1208]">#{{ orderNumber }}</p>
          </div>
          
          <NuxtLink 
            to="/"
            class="inline-block bg-[#1a1208] text-white px-12 py-5 text-[10px] font-bold uppercase tracking-widest hover:bg-[#6b4226] transition-colors duration-300"
          >
            Retour à l'Accueil
          </NuxtLink>
        </div>
      </div>
    </Transition>

  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useCart } from '~/composables/useCart'
import AOS from 'aos'
import 'aos/dist/aos.css'
import Breadcrumb from '@/components/layout/Breadcrumb.vue'

const { cart, getTotal, clearCart } = useCart()
const shipping = 5000 // Prix en FCFA
const isSubmitting = ref(false)
const showSuccess = ref(false)
const orderNumber = ref('')

const paymentMethods = [
  { id: 'card', name: 'Carte Bancaire' },
  { id: 'transfer', name: 'Virement' },
  { id: 'om', name: 'Orange Money' }
]

const form = ref({
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  address: '',
  zipCode: '',
  city: '',
  paymentMethod: 'card',
  agreeTerms: false
})

const submitOrder = async () => {
  isSubmitting.value = true
  
  // Simulation de traitement
  await new Promise(resolve => setTimeout(resolve, 2500))
  
  orderNumber.value = Math.random().toString(36).substring(2, 11).toUpperCase()
  showSuccess.value = true
  
  // Vider le panier
  clearCart()
  
  // Redirection automatique optionnelle après un délai
  // setTimeout(() => navigateTo('/'), 8000)
}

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
  title: 'Validation de Commande | Le Masculin',
  meta: [
    { name: 'description', content: "Finalisez votre achat en toute sécurité sur la boutique Le Masculin." }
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

.fade-enter-active, .fade-leave-active {
  transition: opacity 0.8s cubic-bezier(0.4, 0, 0.2, 1);
}
.fade-enter-from, .fade-leave-to {
  opacity: 0;
}
</style>

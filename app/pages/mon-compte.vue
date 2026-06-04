<template>
  <div>
    <!-- LOGIN FULLSCREEN -->
    <div v-if="!authStore.isAuthenticated" class="min-h-screen flex font-montserrat">
      <!-- Image Gauche -->
      <div class="hidden lg:block lg:w-1/2 relative bg-[#1a1208]">
        <img src="/barbershop-image.jpg" alt="Barbershop" class="absolute inset-0 w-full h-full object-cover opacity-60" />
        <div class="absolute inset-0 bg-gradient-to-t from-[#1a1208] to-transparent opacity-80"></div>
        <div class="absolute bottom-12 left-12 right-12 text-white">
          <h2 class="text-4xl md:text-5xl font-serif font-bold italic mb-4">L'Élégance<br/>au Quotidien.</h2>
          <p class="text-base text-white/70">Connectez-vous pour retrouver l'historique de vos soins et préparer votre prochaine visite.</p>
        </div>
        <NuxtLink to="/" class="absolute top-8 left-8 text-white text-[10px] uppercase tracking-widest font-bold hover:text-[#9a6642] transition-colors flex items-center gap-2">
          <Icon name="lucide:arrow-left" class="w-4 h-4" /> Retour au site
        </NuxtLink>
      </div>

      <!-- Formulaire Droite -->
      <div class="w-full lg:w-1/2 flex flex-col justify-center px-8 md:px-16 lg:px-24 bg-white relative">
        <NuxtLink to="/" class="lg:hidden absolute top-8 left-8 text-[#1a1208] text-[10px] uppercase tracking-widest font-bold hover:text-[#9a6642] transition-colors flex items-center gap-2">
          <Icon name="lucide:arrow-left" class="w-4 h-4" /> Retour
        </NuxtLink>
        
        <div class="max-w-md w-full mx-auto">
          <h2 class="text-4xl font-serif font-bold text-[#1a1208] italic mb-2">Bienvenue</h2>
          <p class="text-[#1a1208]/60 text-sm mb-12">Veuillez vous identifier pour accéder à votre espace personnel.</p>
          
          <form @submit.prevent="handleLogin" class="space-y-6">
            <div>
              <label class="block text-[10px] uppercase tracking-widest font-bold text-[#1a1208] mb-2">Téléphone ou Email</label>
              <input 
                v-model="loginForm.email" 
                type="text" 
                required
                class="w-full px-5 py-4 bg-[#faf8f5] border border-[#e8ddd4] focus:outline-none focus:border-[#9a6642] text-[#1a1208] transition-colors"
                placeholder="Votre identifiant"
              />
            </div>
            <div>
              <div class="flex items-center justify-between mb-2">
                <label class="block text-[10px] uppercase tracking-widest font-bold text-[#1a1208]">Mot de passe</label>
                <NuxtLink to="/mot-de-passe-oublie" class="text-[10px] uppercase tracking-widest font-bold text-[#9a6642] hover:text-[#1a1208] transition-colors">Oublié ?</NuxtLink>
              </div>
              <input 
                v-model="loginForm.password" 
                type="password" 
                required
                class="w-full px-5 py-4 bg-[#faf8f5] border border-[#e8ddd4] focus:outline-none focus:border-[#9a6642] text-[#1a1208] transition-colors"
                placeholder="••••••••"
              />
            </div>
            
            <button 
              type="submit" 
              :disabled="isLoading"
              class="w-full py-4 bg-[#1a1208] text-white text-[10px] uppercase tracking-widest font-bold hover:bg-[#9a6642] transition-colors disabled:opacity-50 mt-4"
            >
              <span v-if="isLoading" class="flex items-center justify-center gap-2">
                <Icon name="lucide:loader-2" class="w-4 h-4 animate-spin" /> Connexion...
              </span>
              <span v-else>Accéder à mon espace</span>
            </button>
          </form>
          
          <div class="mt-12 pt-8 border-t border-[#e8ddd4]">
            <p class="text-center text-[11px] text-[#1a1208]/60 leading-relaxed">
              Première visite ?<br/>Votre compte est créé automatiquement lors de votre première réservation. Utilisez votre numéro de téléphone comme mot de passe par défaut.
            </p>
          </div>
        </div>
      </div>
    </div>

    <!-- Espace Client (Connecté) -->
    <div v-else class="min-h-screen flex flex-col font-montserrat bg-[#faf8f5]">
      <Header />
      
      <div class="flex-grow pt-32 pb-20">
        <div class="max-w-4xl mx-auto px-4">
          <div class="text-center mb-12">
            <h1 class="text-4xl md:text-5xl font-serif font-bold text-[#1a1208] italic mb-4">Mon Espace</h1>
            <p class="text-[#1a1208]/70 max-w-lg mx-auto">
              Retrouvez l'historique de vos réservations, vos commandes et téléchargez vos reçus à tout moment.
            </p>
          </div>

          <div class="bg-white border border-[#e8ddd4] shadow-sm overflow-hidden">
            <div class="bg-[#1a1208] p-8 text-white flex justify-between items-center">
              <div>
                <p class="text-[10px] uppercase tracking-widest font-bold text-[#9a6642] mb-1">Bienvenue</p>
                <h2 class="text-2xl font-serif font-bold italic">{{ authStore.user?.name || 'Client' }}</h2>
              </div>
              <button @click="handleLogout" class="text-[10px] uppercase tracking-widest border border-white/20 px-4 py-2 hover:bg-white/10 transition-colors">
                Déconnexion
              </button>
            </div>
            
            <div class="p-8">
              <h3 class="text-xl font-serif font-bold text-[#1a1208] italic mb-6">Mes Réservations</h3>
              
              <div v-if="loadingReservations" class="text-center py-8 text-[#9a6642]">
                <Icon name="lucide:loader-2" class="w-8 h-8 animate-spin mx-auto" />
              </div>
              
              <div v-else-if="reservations.length === 0" class="text-center py-12 border-2 border-dashed border-[#e8ddd4]">
                <p class="text-[#1a1208]/60 mb-4">Vous n'avez aucune réservation pour le moment.</p>
                <NuxtLink to="/reservation" class="inline-block px-6 py-3 bg-[#1a1208] text-white text-[10px] uppercase tracking-widest font-bold hover:bg-[#9a6642] transition-colors">
                  Prendre rendez-vous
                </NuxtLink>
              </div>
              
              <div v-else class="space-y-4">
                <div 
                  v-for="res in reservations" 
                  :key="res.id"
                  class="flex flex-col sm:flex-row items-center justify-between p-4 border border-[#e8ddd4] hover:border-[#9a6642] transition-colors gap-4"
                >
                  <div class="flex-1 w-full">
                    <div class="flex items-center gap-3 mb-1">
                      <span class="text-[10px] uppercase tracking-widest font-bold text-[#9a6642]">Réf: RES-{{ res.id }}</span>
                      <span 
                        class="text-[9px] uppercase tracking-widest px-2 py-0.5"
                        :class="{
                          'bg-yellow-100 text-yellow-800': res.status === 'pending',
                          'bg-green-100 text-green-800': res.status === 'completed',
                          'bg-blue-100 text-blue-800': res.status === 'confirmed',
                          'bg-red-100 text-red-800': res.status === 'cancelled'
                        }"
                      >
                        {{ res.status }}
                      </span>
                    </div>
                    <p class="font-bold text-[#1a1208]">{{ res.service?.name || 'Prestation' }}</p>
                    <p class="text-sm text-[#1a1208]/70">Le {{ formatDate(res.reservation_date || res.scheduled_at) }}</p>
                  </div>
                  
                  <button 
                    @click="downloadReceipt(res)"
                    class="w-full sm:w-auto px-4 py-2 border border-[#1a1208] text-[#1a1208] text-[10px] uppercase tracking-widest font-bold hover:bg-[#1a1208] hover:text-white transition-colors flex items-center justify-center gap-2"
                  >
                    <Icon name="lucide:download" class="w-4 h-4" /> Reçu PDF
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <Footer />
    </div>

    <!-- Modèle de reçu caché -->
    <div style="display:none;">
      <div ref="receiptTemplate" class="p-8 bg-white text-[#1a1208] font-montserrat w-[400px]">
        <div class="text-center border-b border-[#e8ddd4] pb-6 mb-6">
          <h1 class="font-serif italic font-bold text-3xl mb-2">Le Masculin</h1>
          <p class="text-xs uppercase tracking-widest text-[#9a6642] font-bold">Reçu de Réservation</p>
        </div>
        
        <div class="space-y-4 mb-8">
          <p class="text-sm"><strong>Réf :</strong> RES-{{ activeReceipt?.id || '' }}</p>
          <p class="text-sm"><strong>Client :</strong> {{ authStore.user?.name || '' }}</p>
          <p class="text-sm"><strong>Prestation :</strong> {{ activeReceipt?.service?.name || '' }}</p>
          <p class="text-sm"><strong>Date :</strong> {{ formatDate(activeReceipt?.reservation_date || activeReceipt?.scheduled_at) }}</p>
          <p class="text-sm"><strong>Tarif :</strong> {{ activeReceipt?.total_price || activeReceipt?.service?.price || '0' }} FCFA</p>
        </div>
        
        <div class="flex justify-center border-t border-[#e8ddd4] pt-6">
          <img v-if="activeReceipt" :src="`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=RES-${activeReceipt.id}`" alt="QR Code" class="w-32 h-32" />
        </div>
        <p class="text-center text-[10px] text-gray-500 mt-4 italic">Veuillez présenter ce code à la caisse.</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useAuthStore } from '~/stores/auth'
import { useNuxtApp } from '#app'
import Header from '~/components/layout/Header.vue'
import Footer from '~/components/layout/Footer.vue'

definePageMeta({
  layout: false
})

const authStore = useAuthStore()
const isLoading = ref(false)
const loadingReservations = ref(false)
const reservations = ref([])

const loginForm = ref({
  email: '',
  password: ''
})

const handleLogin = async () => {
  isLoading.value = true
  try {
    await authStore.login({ email: loginForm.value.email, password: loginForm.value.password })
    fetchReservations()
  } catch(e) {
    if (import.meta.client) {
      const toastr = (await import('toastr')).default
      toastr.error('Identifiants incorrects', 'Erreur')
    }
  } finally {
    isLoading.value = false
  }
}

const handleLogout = () => {
  authStore.logout()
  reservations.value = []
}

const fetchReservations = async () => {
  if (!authStore.isAuthenticated) return
  loadingReservations.value = true
  try {
    const { $axios } = useNuxtApp()
    // Si endpoint specifique client:
    const res = await $axios.get('/client/reservations')
    reservations.value = res.data
  } catch(e) {
    console.error(e)
  } finally {
    loadingReservations.value = false
  }
}

onMounted(() => {
  if (authStore.isAuthenticated) {
    fetchReservations()
  }
})

const formatDate = (d) => {
  if (!d) return ''
  return new Date(d).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
}

// Receipt generation
const receiptTemplate = ref(null)
const activeReceipt = ref(null)

const downloadReceipt = async (reservation) => {
  if (!import.meta.client) return;
  activeReceipt.value = reservation;
  
  if (!window.html2pdf) {
    await new Promise((resolve) => {
      const script = document.createElement('script');
      script.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js';
      script.onload = resolve;
      document.head.appendChild(script);
    });
  }
  
  // Wait for vue to render the updated activeReceipt
  await new Promise(r => setTimeout(r, 100));
  
  const element = receiptTemplate.value;
  element.parentElement.style.display = 'block';
  
  const opt = {
    margin:       10,
    filename:     `recu-reservation-RES-${reservation.id}.pdf`,
    image:        { type: 'jpeg', quality: 0.98 },
    html2canvas:  { scale: 2 },
    jsPDF:        { unit: 'mm', format: 'a6', orientation: 'portrait' }
  };
  
  window.html2pdf().from(element).set(opt).save().then(() => {
    element.parentElement.style.display = 'none';
  });
};
</script>

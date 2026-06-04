<template>
  <div class="min-h-screen flex font-montserrat">
    <!-- Image Gauche -->
    <div class="hidden lg:block lg:w-1/2 relative bg-[#1a1208]">
      <img src="/barbershop-image.jpg" alt="Barbershop" class="absolute inset-0 w-full h-full object-cover opacity-60" />
      <div class="absolute inset-0 bg-gradient-to-t from-[#1a1208] to-transparent opacity-80"></div>
      <div class="absolute bottom-12 left-12 right-12 text-white">
        <h2 class="text-4xl md:text-5xl font-serif font-bold italic mb-4">L'Élégance<br/>au Quotidien.</h2>
        <p class="text-base text-white/70">Réinitialisez votre mot de passe pour retrouver l'accès à votre espace.</p>
      </div>
      <NuxtLink to="/mon-compte" class="absolute top-8 left-8 text-white text-[10px] uppercase tracking-widest font-bold hover:text-[#9a6642] transition-colors flex items-center gap-2">
        <Icon name="lucide:arrow-left" class="w-4 h-4" /> Retour à la connexion
      </NuxtLink>
    </div>

    <!-- Formulaire Droite -->
    <div class="w-full lg:w-1/2 flex flex-col justify-center px-8 md:px-16 lg:px-24 bg-white relative">
      <NuxtLink to="/mon-compte" class="lg:hidden absolute top-8 left-8 text-[#1a1208] text-[10px] uppercase tracking-widest font-bold hover:text-[#9a6642] transition-colors flex items-center gap-2">
        <Icon name="lucide:arrow-left" class="w-4 h-4" /> Retour
      </NuxtLink>
      
      <div class="max-w-md w-full mx-auto">
        <h2 class="text-3xl font-serif font-bold text-[#1a1208] italic mb-2">Nouveau mot de passe</h2>
        <p class="text-[#1a1208]/60 text-sm mb-12">Veuillez entrer votre nouveau mot de passe ci-dessous.</p>
        
        <div v-if="successMsg" class="p-4 bg-green-50 border border-green-200 text-green-800 text-sm mb-6 rounded-none text-center">
          <p class="mb-4">{{ successMsg }}</p>
          <NuxtLink to="/mon-compte" class="inline-block bg-[#1a1208] text-white px-6 py-3 text-[10px] uppercase tracking-widest font-bold hover:bg-[#9a6642] transition-colors">
            Se connecter
          </NuxtLink>
        </div>
        
        <form v-else @submit.prevent="handleReset" class="space-y-6">
          <div>
            <label class="block text-[10px] uppercase tracking-widest font-bold text-[#1a1208] mb-2">Nouveau mot de passe</label>
            <input 
              v-model="password" 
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
              <Icon name="lucide:loader-2" class="w-4 h-4 animate-spin" /> Enregistrement...
            </span>
            <span v-else>Mettre à jour</span>
          </button>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useNuxtApp } from '#app'
import { useRoute, useRouter } from 'vue-router'

definePageMeta({
  layout: false
})

const route = useRoute()
const router = useRouter()

const password = ref('')
const isLoading = ref(false)
const successMsg = ref('')

const token = ref('')
const email = ref('')

onMounted(() => {
  if (route.query.token && route.query.email) {
    token.value = route.query.token
    email.value = route.query.email
  } else {
    // Si pas de token, on redirige
    if (import.meta.client) {
      router.push('/mon-compte')
    }
  }
})

const handleReset = async () => {
  isLoading.value = true
  try {
    const { $axios } = useNuxtApp()
    await $axios.post('/auth/reset-password', { 
      email: email.value,
      token: token.value,
      password: password.value
    })
    successMsg.value = "Votre mot de passe a été mis à jour avec succès."
  } catch (e) {
    if (import.meta.client) {
      const toastr = (await import('toastr')).default
      toastr.error(e.response?.data?.message || 'Lien invalide ou expiré.', 'Erreur')
    }
  } finally {
    isLoading.value = false
  }
}
</script>

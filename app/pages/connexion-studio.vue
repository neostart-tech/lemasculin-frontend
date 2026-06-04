<template>
  <div class="min-h-screen bg-[#faf8f5] dark:bg-[#0a0a0a] flex items-center justify-center p-6 transition-colors duration-500 font-montserrat relative overflow-hidden">
    <!-- Decorative Elements -->
    <div class="absolute -top-32 -left-32 w-96 h-96 bg-[#9a6642]/10 rounded-full blur-3xl"></div>
    <div class="absolute -bottom-32 -right-32 w-96 h-96 bg-[#1a1208]/10 dark:bg-[#faf8f5]/5 rounded-full blur-3xl"></div>

    <div class="w-full max-w-md bg-white dark:bg-[#1a1410] rounded-2xl shadow-xl border border-[#e8ddd4] dark:border-[#9a6642]/20 overflow-hidden relative z-10">
      
      <!-- Logo Header -->
      <div class="bg-[#1a1208] p-8 text-center relative overflow-hidden">
        <div class="absolute top-0 right-0 w-24 h-24 bg-white/5 rounded-bl-full pointer-events-none"></div>
        <div class="w-16 h-16 bg-[#faf8f5] mx-auto rounded-full flex items-center justify-center mb-4">
          <span class="text-[#1a1208] font-serif italic font-bold text-3xl">L</span>
        </div>
        <h1 class="text-[#faf8f5] font-serif italic text-2xl tracking-wide">Le Bureau</h1>
        <p class="text-[#faf8f5]/60 text-xs uppercase tracking-widest mt-2">Espace Confidentiel</p>
      </div>

      <!-- Form -->
      <div class="p-8">
        <div v-if="authStore.error" class="mb-6 p-4 bg-red-50 dark:bg-red-900/20 border-l-4 border-red-500 text-red-700 dark:text-red-400 text-sm">
          {{ authStore.error }}
        </div>

        <form @submit.prevent="handleLogin" class="space-y-6">
          <div>
            <label class="block text-[10px] font-bold text-[#1a1208]/60 dark:text-[#faf8f5]/60 uppercase tracking-widest mb-2">Identifiant</label>
            <div class="relative">
              <Icon name="lucide:user" class="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#1a1208]/40 dark:text-[#faf8f5]/40" />
              <input 
                v-model="form.email" 
                type="email" 
                required 
                placeholder="votre@email.com"
                class="w-full pl-12 pr-4 py-3 bg-[#faf8f5] dark:bg-[#0a0a0a] border border-[#e8ddd4] dark:border-[#9a6642]/30 rounded-lg text-[#1a1208] dark:text-[#faf8f5] focus:outline-none focus:border-[#9a6642] dark:focus:border-[#9a6642] transition-colors"
              />
            </div>
          </div>

          <div>
            <label class="block text-[10px] font-bold text-[#1a1208]/60 dark:text-[#faf8f5]/60 uppercase tracking-widest mb-2">Mot de passe</label>
            <div class="relative">
              <Icon name="lucide:lock" class="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#1a1208]/40 dark:text-[#faf8f5]/40" />
              <input 
                v-model="form.password" 
                :type="showPassword ? 'text' : 'password'" 
                required 
                placeholder="••••••••"
                class="w-full pl-12 pr-12 py-3 bg-[#faf8f5] dark:bg-[#0a0a0a] border border-[#e8ddd4] dark:border-[#9a6642]/30 rounded-lg text-[#1a1208] dark:text-[#faf8f5] focus:outline-none focus:border-[#9a6642] dark:focus:border-[#9a6642] transition-colors"
              />
              <button type="button" @click="showPassword = !showPassword" class="absolute right-4 top-1/2 -translate-y-1/2 text-[#1a1208]/40 dark:text-[#faf8f5]/40 hover:text-[#9a6642] transition-colors">
                <Icon :name="showPassword ? 'lucide:eye-off' : 'lucide:eye'" class="w-4 h-4" />
              </button>
            </div>
          </div>

          <button 
            type="submit" 
            :disabled="authStore.loading"
            class="w-full py-4 bg-[#1a1208] dark:bg-[#faf8f5] text-white dark:text-[#1a1208] text-[11px] uppercase tracking-[0.2em] font-bold rounded-lg hover:bg-[#6b4226] dark:hover:bg-[#dcbfa6] transition-colors flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
          >
            <Icon v-if="authStore.loading" name="lucide:loader-2" class="w-4 h-4 animate-spin" />
            <span v-else>Accéder au Bureau</span>
          </button>
        </form>

        <div class="mt-8 text-center">
          <NuxtLink to="/" class="text-[10px] uppercase tracking-widest font-bold text-[#1a1208]/40 dark:text-[#faf8f5]/40 hover:text-[#9a6642] dark:hover:text-[#9a6642] transition-colors flex items-center justify-center gap-2">
            <Icon name="lucide:arrow-left" class="w-3 h-3" /> Retourner au site
          </NuxtLink>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { useAuthStore } from '~/stores/auth';

definePageMeta({
  layout: false // No layout, full screen page
})

const authStore = useAuthStore();
const showPassword = ref(false);

const form = ref({
  email: '',
  password: ''
});

const handleLogin = async () => {
  await authStore.login(form.value);
};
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

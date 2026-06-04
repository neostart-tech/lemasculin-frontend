<template>
  <div class="min-h-screen flex flex-col lg:grid lg:grid-cols-2 font-montserrat bg-[#faf8f5] dark:bg-[#0a0a0a]">
    
    <!-- Left Panel: Image Background -->
    <div class="hidden lg:flex relative bg-[#1a1208] overflow-hidden">
      <!-- Premium Barbershop Image from Unsplash -->
      <img 
        src="https://images.unsplash.com/photo-1585747860715-2ba37e788b70?q=80&w=2074&auto=format&fit=crop" 
        alt="Barbershop"
        class="absolute inset-0 w-full h-full object-cover"
      />

      <!-- FOOLPROOF OVERLAY (Inline style bypasses any Tailwind bug/cache) -->
      <div class="absolute inset-0 z-10" style="background-color: rgba(26, 18, 8, 0.88);"></div>

      <!-- Content over image -->
      <div class="relative z-20 flex flex-col items-center justify-center text-center px-12 xl:px-20 w-full h-full">
        
        <!-- Logo -->
        <div class="mb-10">
          <img src="/logo.png" alt="Le Masculin" class="w-40 xl:w-56 h-auto object-contain drop-shadow-2xl" />
        </div>

        <!-- Divider Line -->
        <div class="w-16 h-[1px] bg-white/20 mb-10"></div>

        <!-- Title -->
        <h2 class="text-white font-serif italic text-3xl xl:text-4xl font-light tracking-wide mb-6 drop-shadow-lg">
          L'Excellence au Quotidien
        </h2>

        <!-- Subtitle with accents -->
        <div class="flex items-center gap-4">
          <span class="w-8 h-[1px] bg-[#dcbfa6]/40"></span>
          <p class="text-[#dcbfa6] text-[10px] xl:text-xs uppercase tracking-[0.4em] font-bold drop-shadow-md">
            Espace d'Administration
          </p>
          <span class="w-8 h-[1px] bg-[#dcbfa6]/40"></span>
        </div>
        
        <!-- Bottom Quote -->
        <div class="absolute bottom-12 w-full px-12 text-center">
          <p class="text-white/40 text-xs xl:text-sm italic font-serif leading-relaxed tracking-wider drop-shadow-md">
            "L'élégance n'est pas de se faire remarquer, mais de s'en souvenir."
          </p>
        </div>
      </div>
    </div>

    <!-- Right Panel: Login Form -->
    <div class="w-full flex items-center justify-center p-8 sm:p-12 xl:p-16 relative">
      <div class="w-full max-w-md xl:max-w-lg">
        
        <!-- Mobile Logo (visible only on small screens) -->
        <div class="lg:hidden flex justify-center mb-10">
          <div class="w-24 h-24 bg-[#1a1208] rounded-full flex items-center justify-center p-4 drop-shadow-lg">
            <img src="/logo.png" alt="Le Masculin" class="w-full h-full object-contain" />
          </div>
        </div>

        <div class="mb-10 lg:mb-16">
          <h2 class="text-4xl font-serif font-bold text-[#1a1208] dark:text-[#faf8f5] italic mb-3">Bienvenue</h2>
          <p class="text-[#1a1208]/60 dark:text-[#faf8f5]/60 text-sm xl:text-base">Veuillez entrer vos identifiants pour accéder au bureau de gestion.</p>
        </div>

        <div v-if="authStore.error" class="mb-6 p-4 bg-red-50 dark:bg-red-900/20 border-l-4 border-red-500 text-red-700 dark:text-red-400 text-sm">
          {{ authStore.error }}
        </div>

        <form @submit.prevent="handleLogin" class="space-y-6">
          <div>
            <label class="block text-[10px] font-bold text-[#1a1208]/60 dark:text-[#faf8f5]/60 uppercase tracking-widest mb-2">Adresse E-mail</label>
            <div class="relative">
              <Icon name="lucide:user" class="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#1a1208]/40 dark:text-[#faf8f5]/40" />
              <input 
                v-model="form.email" 
                type="email" 
                required 
                placeholder="votre@email.com"
                class="w-full pl-12 pr-4 py-4 bg-transparent border-b-2 border-[#e8ddd4] dark:border-[#9a6642]/30 text-[#1a1208] dark:text-[#faf8f5] focus:outline-none focus:border-[#9a6642] dark:focus:border-[#9a6642] transition-colors"
              />
            </div>
          </div>

          <div>
            <div class="flex justify-between items-center mb-2">
              <label class="block text-[10px] font-bold text-[#1a1208]/60 dark:text-[#faf8f5]/60 uppercase tracking-widest">Mot de passe</label>
              <a href="#" @click.prevent="handleForgotPassword" class="text-[10px] text-[#9a6642] hover:text-[#1a1208] dark:hover:text-[#faf8f5] transition-colors">Oublié ?</a>
            </div>
            <div class="relative">
              <Icon name="lucide:lock" class="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#1a1208]/40 dark:text-[#faf8f5]/40" />
              <input 
                v-model="form.password" 
                :type="showPassword ? 'text' : 'password'" 
                required 
                placeholder="••••••••"
                class="w-full pl-12 pr-12 py-4 bg-transparent border-b-2 border-[#e8ddd4] dark:border-[#9a6642]/30 text-[#1a1208] dark:text-[#faf8f5] focus:outline-none focus:border-[#9a6642] dark:focus:border-[#9a6642] transition-colors"
              />
              <button type="button" @click="showPassword = !showPassword" class="absolute right-4 top-1/2 -translate-y-1/2 text-[#1a1208]/40 dark:text-[#faf8f5]/40 hover:text-[#9a6642] transition-colors">
                <Icon :name="showPassword ? 'lucide:eye-off' : 'lucide:eye'" class="w-4 h-4" />
              </button>
            </div>
          </div>

          <button 
            type="submit" 
            :disabled="authStore.loading"
            class="w-full py-4 mt-4 bg-[#1a1208] dark:bg-[#faf8f5] text-white dark:text-[#1a1208] text-[11px] uppercase tracking-[0.2em] font-bold hover:bg-[#9a6642] dark:hover:bg-[#dcbfa6] transition-colors duration-300 flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
          >
            <Icon v-if="authStore.loading" name="lucide:loader-2" class="w-4 h-4 animate-spin" />
            <span v-else>Se connecter</span>
          </button>
        </form>

        <div class="mt-12 text-center">
          <NuxtLink to="/" class="group text-[10px] uppercase tracking-widest font-bold text-[#1a1208]/40 dark:text-[#faf8f5]/40 hover:text-[#9a6642] dark:hover:text-[#9a6642] transition-colors inline-flex items-center gap-2">
            <Icon name="lucide:arrow-left" class="w-3 h-3 transition-transform group-hover:-translate-x-1" /> Retour au site
          </NuxtLink>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { useAuthStore } from '~/stores/auth';
import Swal from 'sweetalert2';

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

const handleForgotPassword = () => {
  Swal.fire({
    title: 'Mot de passe oublié ?',
    text: "Veuillez contacter l'administrateur principal pour réinitialiser vos accès sécurisés.",
    icon: 'info',
    confirmButtonColor: '#9a6642',
    confirmButtonText: 'Compris'
  })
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

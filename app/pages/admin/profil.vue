<template>
  <div class="space-y-6 max-w-4xl font-montserrat">
    <!-- Header -->
    <div>
      <h1 class="text-3xl font-serif italic font-bold text-[#1a1208] dark:text-[#faf8f5]">Mon Profil</h1>
      <p class="text-[#1a1208]/60 dark:text-[#faf8f5]/60 mt-1">Gérez vos informations personnelles et vos accès au bureau.</p>
    </div>

    <!-- Profile Form -->
    <div class="bg-white dark:bg-[#1a1410] border border-[#e8ddd4] dark:border-[#9a6642]/20 rounded-xl p-6 md:p-8">
      <form @submit.prevent="saveProfile" class="space-y-6">
        
        <div class="flex items-center gap-6 mb-8">
          <div class="w-24 h-24 bg-[#1a1208] dark:bg-[#faf8f5] rounded-full flex items-center justify-center text-white dark:text-[#1a1208] text-4xl font-serif italic">
            {{ authStore.user?.name?.charAt(0) || 'A' }}
          </div>
          <div>
            <h2 class="text-2xl font-bold text-[#1a1208] dark:text-[#faf8f5]">{{ authStore.user?.name || 'Administrateur' }}</h2>
            <p class="text-sm text-[#1a1208]/60 dark:text-[#faf8f5]/60 mt-1">{{ authStore.user?.email || 'admin@lemasculin.com' }}</p>
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div>
            <label class="block text-[10px] font-bold text-[#1a1208]/60 dark:text-[#faf8f5]/60 uppercase tracking-widest mb-2">Nom Complet</label>
            <input v-model="form.name" type="text" class="w-full px-2 py-3 bg-transparent border-b-2 border-[#e8ddd4] dark:border-[#9a6642]/30 text-[#1a1208] dark:text-[#faf8f5] focus:outline-none focus:border-[#9a6642] dark:focus:border-[#9a6642] transition-colors" />
          </div>
          <div>
            <label class="block text-[10px] font-bold text-[#1a1208]/60 dark:text-[#faf8f5]/60 uppercase tracking-widest mb-2">Adresse E-mail</label>
            <input v-model="form.email" type="email" class="w-full px-2 py-3 bg-transparent border-b-2 border-[#e8ddd4] dark:border-[#9a6642]/30 text-[#1a1208] dark:text-[#faf8f5] focus:outline-none focus:border-[#9a6642] dark:focus:border-[#9a6642] transition-colors" />
          </div>
        </div>

        <div class="pt-8 mt-8 border-t border-[#e8ddd4] dark:border-[#9a6642]/20">
          <h3 class="text-xl font-serif font-bold text-[#1a1208] dark:text-[#faf8f5] italic mb-6">Sécurité & Mot de passe</h3>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div>
              <label class="block text-[10px] font-bold text-[#1a1208]/60 dark:text-[#faf8f5]/60 uppercase tracking-widest mb-2">Nouveau mot de passe</label>
              <input v-model="form.password" type="password" placeholder="Laisser vide pour ne pas changer" class="w-full px-2 py-3 bg-transparent border-b-2 border-[#e8ddd4] dark:border-[#9a6642]/30 text-[#1a1208] dark:text-[#faf8f5] focus:outline-none focus:border-[#9a6642] dark:focus:border-[#9a6642] transition-colors" />
            </div>
            <div>
              <label class="block text-[10px] font-bold text-[#1a1208]/60 dark:text-[#faf8f5]/60 uppercase tracking-widest mb-2">Confirmer le mot de passe</label>
              <input v-model="form.password_confirmation" type="password" placeholder="••••••••" class="w-full px-2 py-3 bg-transparent border-b-2 border-[#e8ddd4] dark:border-[#9a6642]/30 text-[#1a1208] dark:text-[#faf8f5] focus:outline-none focus:border-[#9a6642] dark:focus:border-[#9a6642] transition-colors" />
            </div>
          </div>
        </div>

        <div class="flex justify-end pt-6 mt-6">
          <button type="submit" class="bg-[#1a1208] dark:bg-[#faf8f5] text-white dark:text-[#1a1208] px-8 py-4 text-[11px] uppercase tracking-[0.2em] font-bold hover:bg-[#9a6642] dark:hover:bg-[#dcbfa6] transition-colors duration-300">
            Enregistrer les modifications
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useAuthStore } from '~/stores/auth'

definePageMeta({ layout: 'dashboard' })

const authStore = useAuthStore()

const form = ref({
  name: '',
  email: '',
  password: '',
  password_confirmation: ''
})

onMounted(() => {
  if (authStore.user) {
    form.value.name = authStore.user.name || ''
    form.value.email = authStore.user.email || ''
  }
})

const saveProfile = async () => {
  if (form.value.password && form.value.password !== form.value.password_confirmation) {
    if (import.meta.client) {
      const toastr = (await import('toastr')).default;
      toastr.error('Les mots de passe ne correspondent pas.', 'Erreur');
    }
    return;
  }

  // Simulate save API request
  if (import.meta.client) {
    const toastr = (await import('toastr')).default;
    toastr.success('Profil mis à jour avec succès !', 'Succès');
    form.value.password = '';
    form.value.password_confirmation = '';
  }
}
</script>

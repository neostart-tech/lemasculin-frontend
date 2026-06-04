<template>
  <div class="space-y-8 font-montserrat min-w-0">
    <!-- Header -->
    <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
      <div>
        <h1 class="text-4xl font-serif font-bold text-[#1a1208] dark:text-[#faf8f5] mb-2 italic transition-colors">Paramètres</h1>
        <p class="text-[#1a1208]/60 dark:text-[#faf8f5]/60 text-sm transition-colors">Configuration globale du site.</p>
      </div>
    </div>

    <!-- Tabs -->
    <div class="flex gap-4 border-b border-[#e8ddd4] dark:border-[#9a6642]/20 overflow-x-auto pb-2">
      <button 
        v-for="tab in tabs" 
        :key="tab"
        @click="activeTab = tab"
        :class="[
          'px-4 py-2 font-bold text-sm uppercase tracking-widest transition-colors whitespace-nowrap',
          activeTab === tab 
            ? 'text-[#9a6642] border-b-2 border-[#9a6642]' 
            : 'text-[#1a1208]/40 dark:text-[#faf8f5]/40 hover:text-[#1a1208] dark:hover:text-[#faf8f5] border-b-2 border-transparent'
        ]"
      >
        {{ tab }}
      </button>
    </div>

    <!-- General Settings -->
    <div v-if="activeTab === 'Général'" class="bg-white dark:bg-[#1a1410] border border-[#e8ddd4] dark:border-[#9a6642]/20 rounded-xl shadow-sm p-6 transition-colors">
      <h2 class="text-xl font-serif font-bold text-[#1a1208] dark:text-[#faf8f5] mb-6 italic">Informations du Site</h2>
      <form @submit.prevent="saveSettings" class="space-y-6">
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div class="md:col-span-2 mb-4 flex items-center gap-6 p-4 bg-[#faf8f5] dark:bg-[#0a0a0a] border border-[#e8ddd4] dark:border-[#9a6642]/20 rounded-lg">
            <div class="relative w-24 h-24 flex-shrink-0 border-2 border-dashed border-[#e8ddd4] dark:border-[#9a6642]/30 rounded-xl flex items-center justify-center overflow-hidden hover:border-[#9a6642] cursor-pointer" @click="triggerLogoUpload" @dragover.prevent @drop.prevent="handleLogoDrop">
              <input type="file" ref="logoInput" @change="handleLogoSelect" accept="image/*" class="hidden" />
              <img v-if="logoPreview || settings.logo" :src="logoPreview || getFileUrl(settings.logo)" class="w-full h-full object-cover" />
              <div v-else class="text-center">
                <Icon name="lucide:image-plus" class="w-6 h-6 text-[#9a6642] mx-auto mb-1" />
                <span class="text-[9px] uppercase tracking-widest font-bold text-[#1a1208]/40 dark:text-[#faf8f5]/40">Logo</span>
              </div>
            </div>
            <div>
              <h3 class="text-sm font-bold text-[#1a1208] dark:text-[#faf8f5] uppercase tracking-widest mb-1">Logo de l'entreprise</h3>
              <p class="text-xs text-[#1a1208]/60 dark:text-[#faf8f5]/60 mb-2">Image recommandée en PNG transparent. Maximum 2MB.</p>
              <button type="button" @click="triggerLogoUpload" class="text-xs font-bold text-[#9a6642] hover:text-[#7a4e30] uppercase tracking-widest transition-colors">Changer l'image</button>
            </div>
          </div>
          <div>
            <label class="block text-sm font-medium text-[#1a1208] dark:text-[#faf8f5] mb-2">Nom du Site</label>
            <input v-model="settings.siteName" type="text" class="w-full px-4 py-3 border border-[#e8ddd4] dark:border-[#9a6642]/20 rounded-lg focus:outline-none focus:border-[#9a6642] bg-[#faf8f5] dark:bg-[#0a0a0a] text-[#1a1208] dark:text-[#faf8f5] transition-colors" />
          </div>
          <div>
            <label class="block text-sm font-medium text-[#1a1208] dark:text-[#faf8f5] mb-2">Email de Contact</label>
            <input v-model="settings.email" type="email" class="w-full px-4 py-3 border border-[#e8ddd4] dark:border-[#9a6642]/20 rounded-lg focus:outline-none focus:border-[#9a6642] bg-[#faf8f5] dark:bg-[#0a0a0a] text-[#1a1208] dark:text-[#faf8f5] transition-colors" />
          </div>
          <div>
            <label class="block text-sm font-medium text-[#1a1208] dark:text-[#faf8f5] mb-2">Téléphone</label>
            <input v-model="settings.phone" type="tel" class="w-full px-4 py-3 border border-[#e8ddd4] dark:border-[#9a6642]/20 rounded-lg focus:outline-none focus:border-[#9a6642] bg-[#faf8f5] dark:bg-[#0a0a0a] text-[#1a1208] dark:text-[#faf8f5] transition-colors" />
          </div>
          <div>
            <label class="block text-sm font-medium text-[#1a1208] dark:text-[#faf8f5] mb-2">Adresse</label>
            <input v-model="settings.address" type="text" class="w-full px-4 py-3 border border-[#e8ddd4] dark:border-[#9a6642]/20 rounded-lg focus:outline-none focus:border-[#9a6642] bg-[#faf8f5] dark:bg-[#0a0a0a] text-[#1a1208] dark:text-[#faf8f5] transition-colors" />
          </div>
        </div>
        <div class="flex justify-end pt-4 border-t border-[#e8ddd4] dark:border-[#9a6642]/20">
          <button type="submit" class="bg-[#1a1208] dark:bg-[#faf8f5] hover:bg-[#9a6642] dark:hover:bg-[#dcbfa6] text-white dark:text-[#1a1208] px-8 py-3 rounded-lg font-bold uppercase text-xs tracking-widest transition-colors flex items-center gap-2">
            <Icon v-if="parametreStore.loading" name="lucide:loader-2" class="w-4 h-4 animate-spin" />
            <span>Enregistrer</span>
          </button>
        </div>
      </form>
    </div>

    <!-- Shipping Settings -->
    <div v-if="activeTab === 'Livraison'" class="bg-white dark:bg-[#1a1410] border border-[#e8ddd4] dark:border-[#9a6642]/20 rounded-xl shadow-sm p-6 transition-colors">
      <h2 class="text-xl font-serif font-bold text-[#1a1208] dark:text-[#faf8f5] mb-6 italic">Paramètres de Livraison</h2>
      <form @submit.prevent="saveSettings" class="space-y-6">
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label class="block text-sm font-medium text-[#1a1208] dark:text-[#faf8f5] mb-2">Frais de Livraison (FCFA)</label>
            <input v-model.number="settings.shippingFee" type="number" class="w-full px-4 py-3 border border-[#e8ddd4] dark:border-[#9a6642]/20 rounded-lg focus:outline-none focus:border-[#9a6642] bg-[#faf8f5] dark:bg-[#0a0a0a] text-[#1a1208] dark:text-[#faf8f5] transition-colors" />
          </div>
          <div>
            <label class="block text-sm font-medium text-[#1a1208] dark:text-[#faf8f5] mb-2">Délai estimé (jours)</label>
            <input v-model.number="settings.shippingDays" type="number" class="w-full px-4 py-3 border border-[#e8ddd4] dark:border-[#9a6642]/20 rounded-lg focus:outline-none focus:border-[#9a6642] bg-[#faf8f5] dark:bg-[#0a0a0a] text-[#1a1208] dark:text-[#faf8f5] transition-colors" />
          </div>
        </div>
        <div class="flex justify-end pt-4 border-t border-[#e8ddd4] dark:border-[#9a6642]/20">
          <button type="submit" class="bg-[#1a1208] dark:bg-[#faf8f5] hover:bg-[#9a6642] dark:hover:bg-[#dcbfa6] text-white dark:text-[#1a1208] px-8 py-3 rounded-lg font-bold uppercase text-xs tracking-widest transition-colors flex items-center gap-2">
            <Icon v-if="parametreStore.loading" name="lucide:loader-2" class="w-4 h-4 animate-spin" />
            <span>Enregistrer</span>
          </button>
        </div>
      </form>
    </div>

    <!-- Payment Settings -->
    <div v-if="activeTab === 'Paiement'" class="bg-white dark:bg-[#1a1410] border border-[#e8ddd4] dark:border-[#9a6642]/20 rounded-xl shadow-sm p-6 transition-colors">
      <h2 class="text-xl font-serif font-bold text-[#1a1208] dark:text-[#faf8f5] mb-6 italic">Méthodes de Paiement</h2>
      <form @submit.prevent="saveSettings" class="space-y-4">
        <div v-for="method in paymentMethods" :key="method.id" class="flex flex-col sm:flex-row sm:items-center justify-between p-5 bg-[#faf8f5] dark:bg-[#0a0a0a] border border-[#e8ddd4] dark:border-[#9a6642]/20 rounded-lg transition-colors gap-4">
          <div>
            <p class="font-bold text-[#1a1208] dark:text-[#faf8f5]">{{ method.name }}</p>
            <p class="text-sm text-[#1a1208]/60 dark:text-[#faf8f5]/60 mt-1">{{ method.description }}</p>
          </div>
          <button 
            type="button"
            @click="togglePayment(method.id)"
            :class="[
              'px-6 py-2 rounded-lg font-bold uppercase text-xs tracking-widest transition-colors',
              settings[method.key] 
                ? 'bg-[#1a1208] dark:bg-[#faf8f5] text-white dark:text-[#1a1208] hover:bg-[#9a6642] dark:hover:bg-[#dcbfa6]' 
                : 'border border-[#1a1208]/20 dark:border-[#faf8f5]/20 text-[#1a1208]/60 dark:text-[#faf8f5]/60 hover:border-[#1a1208] dark:hover:border-[#faf8f5] hover:text-[#1a1208] dark:hover:text-[#faf8f5]'
            ]"
          >
            {{ settings[method.key] ? 'Activé' : 'Activer' }}
          </button>
        </div>
        <div class="flex justify-end pt-4 border-t border-[#e8ddd4] dark:border-[#9a6642]/20">
          <button type="submit" class="bg-[#1a1208] dark:bg-[#faf8f5] hover:bg-[#9a6642] dark:hover:bg-[#dcbfa6] text-white dark:text-[#1a1208] px-8 py-3 rounded-lg font-bold uppercase text-xs tracking-widest transition-colors flex items-center gap-2">
            <Icon v-if="parametreStore.loading" name="lucide:loader-2" class="w-4 h-4 animate-spin" />
            <span>Enregistrer</span>
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useParametreStore } from '~/stores/parametre';
import Swal from 'sweetalert2';
import { getFileUrl } from '~~/config';

definePageMeta({ layout: 'dashboard' })

const parametreStore = useParametreStore();

const activeTab = ref('Général')
const tabs = ['Général', 'Livraison', 'Paiement']

const settings = ref({
  siteName: 'Le Masculin',
  email: 'contact@lemasculin.com',
  phone: '+33 1 23 45 67 89',
  address: '123 Rue de Paris, 75000 Paris',
  shippingFee: 5000,
  shippingDays: 3,
  payment_cb: true,
  payment_mobile: true,
  payment_cod: false,
  logo: null
});

const paymentMethods = ref([
  { id: 1, key: 'payment_cb', name: 'Carte Bancaire', description: 'Visa, Mastercard, Amex' },
  { id: 2, key: 'payment_mobile', name: 'Mobile Money', description: 'Wave, Orange Money, Free' },
  { id: 3, key: 'payment_cod', name: 'Paiement à la livraison', description: 'Paiement en espèces au livreur' }
]);

const logoInput = ref(null);
const logoPreview = ref(null);

const triggerLogoUpload = () => {
  logoInput.value.click();
};

const handleLogoSelect = (e) => {
  const file = e.target.files[0];
  if (file) {
    settings.value.logo = file;
    logoPreview.value = URL.createObjectURL(file);
  }
};

const handleLogoDrop = (e) => {
  const file = e.dataTransfer.files[0];
  if (file && file.type.startsWith('image/')) {
    settings.value.logo = file;
    logoPreview.value = URL.createObjectURL(file);
  }
};

onMounted(async () => {
  await parametreStore.fetchSettings();
  if (parametreStore.settings && Object.keys(parametreStore.settings).length > 0) {
    settings.value = { ...settings.value, ...parametreStore.settings };
  }
});

const saveSettings = async () => {
  try {
    await parametreStore.saveSettings(settings.value);
    Swal.fire({
      icon: 'success',
      title: 'Enregistré',
      text: 'Les paramètres ont été mis à jour avec succès.',
      confirmButtonColor: '#9a6642',
      timer: 2000,
      showConfirmButton: false
    });
  } catch(e) {
    Swal.fire({
      icon: 'error',
      title: 'Erreur',
      text: 'Impossible de sauvegarder les paramètres.',
      confirmButtonColor: '#9a6642'
    });
  }
};

const togglePayment = (id) => {
  const method = paymentMethods.value.find(m => m.id === id);
  if (method) {
    settings.value[method.key] = !settings.value[method.key];
  }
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

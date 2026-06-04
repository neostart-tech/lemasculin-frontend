<template>
  <div class="space-y-8 font-montserrat">
    <!-- Header -->
    <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
      <div>
        <h1 class="text-4xl font-serif font-bold text-[#1a1208] dark:text-[#faf8f5] mb-2 italic">Vitrine Accueil (Services & Tarifs)</h1>
        <p class="text-[#1a1208]/60 dark:text-[#faf8f5]/60 text-sm">Personnalisez les sections "Nos Services" et "Nos Tarifs" affichées sur la page d'accueil du site.</p>
      </div>
      <button @click="submitForm" :disabled="isSubmitting" class="bg-[#1a1208] dark:bg-[#faf8f5] text-white dark:text-[#1a1208] px-8 py-3 text-[10px] uppercase tracking-widest font-bold hover:bg-[#9a6642] dark:hover:bg-[#dcbfa6] transition-colors duration-300 flex items-center gap-2 rounded-lg shadow-lg">
        <Icon v-if="isSubmitting" name="lucide:loader-2" class="w-4 h-4 animate-spin" />
        <Icon v-else name="lucide:save" class="w-4 h-4" />
        Mettre à jour
      </button>
    </div>

    <!-- Main Content Form -->
    <div class="bg-white dark:bg-[#1a1410] border border-[#e8ddd4] dark:border-[#9a6642]/20 rounded-xl shadow-sm overflow-hidden p-6 md:p-8">
      
      <!-- General Text -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-10 mb-12">
        <div class="space-y-6">
          <div>
            <label class="block text-[10px] uppercase tracking-widest font-bold text-[#1a1208]/60 dark:text-[#faf8f5]/60 mb-2">Sous-titre (Au-dessus du titre)</label>
            <input v-model="form.services_subtitle" type="text" class="w-full px-4 py-3 bg-[#faf8f5] dark:bg-[#0a0a0a] border border-[#e8ddd4] dark:border-[#9a6642]/20 rounded-lg focus:outline-none focus:border-[#9a6642] text-[#1a1208] dark:text-[#faf8f5]" placeholder="Ex: Savoir-Faire & Excellence" />
          </div>
          <div>
            <label class="block text-[10px] uppercase tracking-widest font-bold text-[#1a1208]/60 dark:text-[#faf8f5]/60 mb-2">Titre Principal</label>
            <input v-model="form.services_title" type="text" class="w-full px-4 py-3 bg-[#faf8f5] dark:bg-[#0a0a0a] border border-[#e8ddd4] dark:border-[#9a6642]/20 rounded-lg focus:outline-none focus:border-[#9a6642] text-[#1a1208] dark:text-[#faf8f5]" placeholder="Ex: Nos Services" />
          </div>
          <div>
            <label class="block text-[10px] uppercase tracking-widest font-bold text-[#1a1208]/60 dark:text-[#faf8f5]/60 mb-2">Description / Paragraphe</label>
            <textarea v-model="form.services_description" rows="4" class="w-full px-4 py-3 bg-[#faf8f5] dark:bg-[#0a0a0a] border border-[#e8ddd4] dark:border-[#9a6642]/20 rounded-lg focus:outline-none focus:border-[#9a6642] text-[#1a1208] dark:text-[#faf8f5]"></textarea>
          </div>
        </div>

        <!-- Center Image -->
        <div>
           <label class="block text-[10px] uppercase tracking-widest font-bold text-[#1a1208]/60 dark:text-[#faf8f5]/60 mb-2">Image Centrale (Cercle)</label>
           <div class="w-full max-w-[300px] aspect-square bg-[#faf8f5] dark:bg-[#0a0a0a] border-2 border-dashed border-[#e8ddd4] dark:border-[#9a6642]/30 rounded-full overflow-hidden flex flex-col items-center justify-center relative hover:bg-[#e8ddd4]/30 dark:hover:bg-[#9a6642]/10 transition-colors cursor-pointer group mx-auto shadow-inner" @click="$refs.fileInput.click()">
             <img v-if="previewImage" :src="previewImage" class="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
             <div v-else class="flex flex-col items-center p-4 text-center">
               <div class="w-12 h-12 bg-white dark:bg-[#1a1410] rounded-full shadow-sm flex items-center justify-center mb-3">
                 <Icon name="lucide:image-plus" class="w-6 h-6 text-[#9a6642]" />
               </div>
               <span class="text-xs font-bold text-[#1a1208] dark:text-[#faf8f5]">Cliquez pour ajouter</span>
             </div>
             <div v-if="previewImage" class="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
               <span class="text-white text-[10px] font-bold uppercase tracking-widest flex items-center gap-2">
                 <Icon name="lucide:refresh-cw" class="w-4 h-4" /> Changer l'image
               </span>
             </div>
           </div>
           <input type="file" ref="fileInput" @change="onFileChange" accept="image/*" class="hidden" />
           <p class="text-[10px] text-center mt-3 text-[#1a1208]/50 dark:text-[#faf8f5]/50">L'image sera automatiquement recadrée en cercle sur la page d'accueil.</p>
        </div>
      </div>



      <!-- Section TARIFS -->
      <div class="border-t border-[#e8ddd4] dark:border-[#9a6642]/20 pt-10 mt-12">
        <h3 class="text-2xl font-serif font-bold text-[#1a1208] dark:text-[#faf8f5] italic mb-2">Section Tarifs (Prix & Services)</h3>
        <p class="text-[#1a1208]/60 dark:text-[#faf8f5]/60 text-sm mb-8">Cette section s'affiche sur fond sombre sur la page d'accueil avec les 6 tarifs phares.</p>
        
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6 mb-10">
          <div>
            <label class="block text-[10px] uppercase tracking-widest font-bold text-[#1a1208]/60 dark:text-[#faf8f5]/60 mb-2">Sous-titre Tarifs</label>
            <input v-model="form.pricing_subtitle" type="text" class="w-full px-4 py-3 bg-[#faf8f5] dark:bg-[#0a0a0a] border border-[#e8ddd4] dark:border-[#9a6642]/20 rounded-lg focus:outline-none focus:border-[#9a6642] text-[#1a1208] dark:text-[#faf8f5]" placeholder="Ex: Prix & Services" />
          </div>
          <div>
            <label class="block text-[10px] uppercase tracking-widest font-bold text-[#1a1208]/60 dark:text-[#faf8f5]/60 mb-2">Titre Tarifs</label>
            <input v-model="form.pricing_title" type="text" class="w-full px-4 py-3 bg-[#faf8f5] dark:bg-[#0a0a0a] border border-[#e8ddd4] dark:border-[#9a6642]/20 rounded-lg focus:outline-none focus:border-[#9a6642] text-[#1a1208] dark:text-[#faf8f5]" placeholder="Ex: Nos Tarifs" />
          </div>
        </div>


      </div>

      <!-- Section EXPÉRIENCE ROYALE -->
      <div class="border-t border-[#e8ddd4] dark:border-[#9a6642]/20 pt-10 mt-12">
        <h3 class="text-2xl font-serif font-bold text-[#1a1208] dark:text-[#faf8f5] italic mb-2">Section "Expérience Royale" (Page Services)</h3>
        <p class="text-[#1a1208]/60 dark:text-[#faf8f5]/60 text-sm mb-8">Personnalisez le forfait premium affiché tout en bas de la page des prestations.</p>
        
        <div class="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
          <div>
            <label class="block text-[10px] uppercase tracking-widest font-bold text-[#1a1208]/60 dark:text-[#faf8f5]/60 mb-2">Sous-titre</label>
            <input v-model="form.royal_subtitle" type="text" class="w-full px-4 py-3 bg-[#faf8f5] dark:bg-[#0a0a0a] border border-[#e8ddd4] dark:border-[#9a6642]/20 rounded-lg focus:outline-none focus:border-[#9a6642] text-[#1a1208] dark:text-[#faf8f5]" placeholder="Ex: L'ultime privilège" />
          </div>
          <div>
            <label class="block text-[10px] uppercase tracking-widest font-bold text-[#1a1208]/60 dark:text-[#faf8f5]/60 mb-2">Titre (Ligne 1 - Blanc)</label>
            <input v-model="form.royal_title_1" type="text" class="w-full px-4 py-3 bg-[#faf8f5] dark:bg-[#0a0a0a] border border-[#e8ddd4] dark:border-[#9a6642]/20 rounded-lg focus:outline-none focus:border-[#9a6642] text-[#1a1208] dark:text-[#faf8f5]" placeholder="Ex: L'Expérience" />
          </div>
          <div>
            <label class="block text-[10px] uppercase tracking-widest font-bold text-[#1a1208]/60 dark:text-[#faf8f5]/60 mb-2">Titre (Ligne 2 - Bronze)</label>
            <input v-model="form.royal_title_2" type="text" class="w-full px-4 py-3 bg-[#faf8f5] dark:bg-[#0a0a0a] border border-[#e8ddd4] dark:border-[#9a6642]/20 rounded-lg focus:outline-none focus:border-[#9a6642] text-[#1a1208] dark:text-[#faf8f5]" placeholder="Ex: Royale" />
          </div>
        </div>
        
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <div>
            <label class="block text-[10px] uppercase tracking-widest font-bold text-[#1a1208]/60 dark:text-[#faf8f5]/60 mb-2">Prix (FCFA)</label>
            <input v-model="form.royal_price" type="text" class="w-full px-4 py-3 bg-[#faf8f5] dark:bg-[#0a0a0a] border border-[#e8ddd4] dark:border-[#9a6642]/20 rounded-lg focus:outline-none focus:border-[#9a6642] text-[#1a1208] dark:text-[#faf8f5]" placeholder="Ex: 45.000" />
          </div>
          <div>
            <label class="block text-[10px] uppercase tracking-widest font-bold text-[#1a1208]/60 dark:text-[#faf8f5]/60 mb-2">Mention (ex: TOUT INCLUS)</label>
            <input v-model="form.royal_features" type="text" class="w-full px-4 py-3 bg-[#faf8f5] dark:bg-[#0a0a0a] border border-[#e8ddd4] dark:border-[#9a6642]/20 rounded-lg focus:outline-none focus:border-[#9a6642] text-[#1a1208] dark:text-[#faf8f5]" placeholder="Ex: TOUT INCLUS" />
          </div>
        </div>

        <div>
          <label class="block text-[10px] uppercase tracking-widest font-bold text-[#1a1208]/60 dark:text-[#faf8f5]/60 mb-2">Description</label>
          <textarea v-model="form.royal_description" rows="3" class="w-full px-4 py-3 bg-[#faf8f5] dark:bg-[#0a0a0a] border border-[#e8ddd4] dark:border-[#9a6642]/20 rounded-lg focus:outline-none focus:border-[#9a6642] text-[#1a1208] dark:text-[#faf8f5]" placeholder="Votre description premium..."></textarea>
        </div>
      </div>

    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, reactive } from 'vue';
import { useParametreStore } from '~/stores/parametre';
import { getFileUrl } from '~~/config';

definePageMeta({ layout: 'dashboard' });

const parametreStore = useParametreStore();
const isSubmitting = ref(false);

const form = reactive({
  services_subtitle: 'Savoir-Faire & Excellence',
  services_title: 'Nos Services',
  services_description: 'L\'art du grooming masculin d\'exception. Découvrez nos rituels de soins sur-mesure conçus pour l\'homme moderne.',
  
  pricing_subtitle: 'Prix & Services',
  pricing_title: 'Nos Tarifs',

  royal_subtitle: "L'ultime privilège",
  royal_title_1: "L'Expérience",
  royal_title_2: "Royale",
  royal_description: "Notre signature absolue — coupe personnalisée, taille de barbe complète, soin du visage purifiant et massage crânien relaxant pour une déconnexion totale.",
  royal_price: "45.000",
  royal_features: "TOUT INCLUS"
});

const imageFile = ref(null);
const previewImage = ref('');

onMounted(async () => {
  await parametreStore.fetchSettings();
  if (parametreStore.settings) {
    if (parametreStore.settings.services_subtitle) form.services_subtitle = parametreStore.settings.services_subtitle;
    if (parametreStore.settings.services_title) form.services_title = parametreStore.settings.services_title;
    if (parametreStore.settings.services_description) form.services_description = parametreStore.settings.services_description;
    if (parametreStore.settings.services_image) previewImage.value = getFileUrl(parametreStore.settings.services_image);
    
    if (parametreStore.settings.pricing_subtitle) form.pricing_subtitle = parametreStore.settings.pricing_subtitle;
    if (parametreStore.settings.pricing_title) form.pricing_title = parametreStore.settings.pricing_title;
    
    if (parametreStore.settings.royal_subtitle) form.royal_subtitle = parametreStore.settings.royal_subtitle;
    if (parametreStore.settings.royal_title_1) form.royal_title_1 = parametreStore.settings.royal_title_1;
    if (parametreStore.settings.royal_title_2) form.royal_title_2 = parametreStore.settings.royal_title_2;
    if (parametreStore.settings.royal_description) form.royal_description = parametreStore.settings.royal_description;
    if (parametreStore.settings.royal_price) form.royal_price = parametreStore.settings.royal_price;
    if (parametreStore.settings.royal_features) form.royal_features = parametreStore.settings.royal_features;
    

  }
});

const onFileChange = (e) => {
  const file = e.target.files[0];
  if (file) {
    imageFile.value = file;
    const reader = new FileReader();
    reader.onload = (ev) => {
      previewImage.value = ev.target.result;
    };
    reader.readAsDataURL(file);
  }
};

const submitForm = async () => {
  isSubmitting.value = true;
  try {
    const payload = {
      services_subtitle: form.services_subtitle,
      services_title: form.services_title,
      services_description: form.services_description,
      
      pricing_subtitle: form.pricing_subtitle,
      pricing_title: form.pricing_title,

      royal_subtitle: form.royal_subtitle,
      royal_title_1: form.royal_title_1,
      royal_title_2: form.royal_title_2,
      royal_description: form.royal_description,
      royal_price: form.royal_price,
      royal_features: form.royal_features
    };
    
    if (imageFile.value) {
      payload.services_image = imageFile.value;
    }

    await parametreStore.saveSettings(payload);
    
    if (import.meta.client) {
      const toastr = (await import('toastr')).default;
      toastr.success('La vitrine a été mise à jour avec succès.', 'Enregistré');
    }
  } catch (error) {
    console.error(error);
    if (import.meta.client) {
      const toastr = (await import('toastr')).default;
      toastr.error('Une erreur est survenue lors de l\'enregistrement.', 'Erreur');
    }
  } finally {
    isSubmitting.value = false;
  }
};
</script>

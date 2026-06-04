<template>
  <div class="space-y-8 font-montserrat">
    <!-- Header -->
    <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
      <div>
        <h1 class="text-4xl font-serif font-bold text-[#1a1208] dark:text-[#faf8f5] mb-2 italic transition-colors">Bannières d'accueil</h1>
        <p class="text-[#1a1208]/60 dark:text-[#faf8f5]/60 text-sm transition-colors">Gérez l'image et le texte de la section principale du site.</p>
      </div>
      <button 
        @click="saveBanners" 
        :disabled="parametreStore.loading"
        class="bg-[#1a1208] dark:bg-[#faf8f5] text-white dark:text-[#1a1208] px-6 py-3 text-[10px] uppercase tracking-widest font-bold hover:bg-[#9a6642] dark:hover:bg-[#dcbfa6] transition-colors duration-300 flex items-center gap-2 disabled:opacity-50"
      >
        <Icon v-if="parametreStore.loading" name="lucide:loader-2" class="w-4 h-4 animate-spin" />
        <Icon v-else name="lucide:save" class="w-4 h-4" /> 
        Sauvegarder
      </button>
    </div>

    <!-- Content -->
    <div v-if="loadingInit" class="flex justify-center py-20">
      <Icon name="lucide:loader-2" class="w-8 h-8 animate-spin text-[#9a6642]" />
    </div>

    <div v-else class="grid grid-cols-1 lg:grid-cols-2 gap-8">
      
      <!-- Formulaire de la bannière Hero -->
      <div class="bg-white dark:bg-[#1a1410] border border-[#e8ddd4] dark:border-[#9a6642]/20 rounded-xl shadow-sm p-6 space-y-6">
        <h2 class="text-xl font-serif font-bold text-[#1a1208] dark:text-[#faf8f5] italic border-b border-[#e8ddd4] dark:border-[#9a6642]/20 pb-4">Configuration (Hero Banner)</h2>
        
        <div>
          <label class="block text-[10px] uppercase tracking-widest font-bold text-[#1a1208]/60 dark:text-[#faf8f5]/60 mb-2">Image de fond</label>
          <div 
            class="w-full h-48 border-2 border-dashed border-[#e8ddd4] dark:border-[#9a6642]/30 rounded-xl bg-[#faf8f5] dark:bg-[#0a0a0a] flex flex-col items-center justify-center relative hover:bg-[#e8ddd4]/30 dark:hover:bg-[#9a6642]/10 transition-colors cursor-pointer overflow-hidden group"
            @click="$refs.heroInput.click()"
          >
            <img v-if="previewImage" :src="previewImage" class="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
            <div v-else class="flex flex-col items-center">
              <div class="w-12 h-12 bg-white dark:bg-[#1a1410] rounded-full shadow-sm flex items-center justify-center mb-3">
                <Icon name="lucide:upload-cloud" class="w-6 h-6 text-[#9a6642]" />
              </div>
              <span class="text-sm font-bold text-[#1a1208] dark:text-[#faf8f5]">Cliquez ou glissez une image</span>
              <span class="text-[10px] text-[#1a1208]/50 dark:text-[#faf8f5]/50 mt-1 uppercase tracking-widest">PNG, JPG (Max 5MB)</span>
            </div>
            <div v-if="previewImage" class="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
               <span class="text-white text-xs font-bold uppercase tracking-widest flex items-center gap-2">
                 <Icon name="lucide:refresh-cw" class="w-4 h-4" /> Changer l'image
               </span>
            </div>
          </div>
          <input type="file" ref="heroInput" @change="onFileChange" accept="image/*" class="hidden" />
        </div>

        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="block text-[10px] uppercase tracking-widest font-bold text-[#1a1208]/60 dark:text-[#faf8f5]/60 mb-2">Sur-Titre (Badge)</label>
            <input v-model="form.hero_badge" type="text" class="w-full px-4 py-3 bg-[#faf8f5] dark:bg-[#0a0a0a] border border-[#e8ddd4] dark:border-[#9a6642]/20 rounded-lg focus:outline-none focus:border-[#9a6642] text-[#1a1208] dark:text-[#faf8f5]" placeholder="Ex: Bienvenue Chez" />
          </div>
          <div>
            <label class="block text-[10px] uppercase tracking-widest font-bold text-[#1a1208]/60 dark:text-[#faf8f5]/60 mb-2">Titre Principal</label>
            <input v-model="form.hero_title" type="text" class="w-full px-4 py-3 bg-[#faf8f5] dark:bg-[#0a0a0a] border border-[#e8ddd4] dark:border-[#9a6642]/20 rounded-lg focus:outline-none focus:border-[#9a6642] text-[#1a1208] dark:text-[#faf8f5]" placeholder="Ex: LE MASCULIN" />
          </div>
        </div>

        <div>
          <label class="block text-[10px] uppercase tracking-widest font-bold text-[#1a1208]/60 dark:text-[#faf8f5]/60 mb-2">Sous-titre / Description</label>
          <input v-model="form.hero_subtitle" type="text" class="w-full px-4 py-3 bg-[#faf8f5] dark:bg-[#0a0a0a] border border-[#e8ddd4] dark:border-[#9a6642]/20 rounded-lg focus:outline-none focus:border-[#9a6642] text-[#1a1208] dark:text-[#faf8f5]" placeholder="Ex: Excellence & Tradition" />
        </div>

        <div>
          <label class="block text-[10px] uppercase tracking-widest font-bold text-[#1a1208]/60 dark:text-[#faf8f5]/60 mb-2">Mots clés (séparés par des virgules)</label>
          <input v-model="form.hero_features" type="text" class="w-full px-4 py-3 bg-[#faf8f5] dark:bg-[#0a0a0a] border border-[#e8ddd4] dark:border-[#9a6642]/20 rounded-lg focus:outline-none focus:border-[#9a6642] text-[#1a1208] dark:text-[#faf8f5]" placeholder="Ex: Coupe, Barbe, Style, Élégance" />
        </div>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div class="flex flex-col justify-end">
            <label class="block text-[10px] uppercase tracking-widest font-bold text-[#1a1208]/60 dark:text-[#faf8f5]/60 mb-2">Texte Bouton Primaire</label>
            <input v-model="form.hero_button_text" type="text" class="w-full px-4 py-3 bg-[#faf8f5] dark:bg-[#0a0a0a] border border-[#e8ddd4] dark:border-[#9a6642]/20 rounded-lg focus:outline-none focus:border-[#9a6642] text-[#1a1208] dark:text-[#faf8f5]" placeholder="Ex: RÉSERVER" />
          </div>
          <div class="flex flex-col justify-end">
            <label class="block text-[10px] uppercase tracking-widest font-bold text-[#1a1208]/60 dark:text-[#faf8f5]/60 mb-2">Lien Bouton Primaire</label>
            <input v-model="form.hero_button_link" type="text" class="w-full px-4 py-3 bg-[#faf8f5] dark:bg-[#0a0a0a] border border-[#e8ddd4] dark:border-[#9a6642]/20 rounded-lg focus:outline-none focus:border-[#9a6642] text-[#1a1208] dark:text-[#faf8f5]" placeholder="Ex: /reservation" />
          </div>
          <div class="flex flex-col justify-end">
            <label class="block text-[10px] uppercase tracking-widest font-bold text-[#1a1208]/60 dark:text-[#faf8f5]/60 mb-2">Flèche</label>
            <select v-model="form.hero_button_icon" class="w-full px-4 py-3 bg-[#faf8f5] dark:bg-[#0a0a0a] border border-[#e8ddd4] dark:border-[#9a6642]/20 rounded-lg focus:outline-none focus:border-[#9a6642] text-[#1a1208] dark:text-[#faf8f5]">
              <option value="right">Droite (→)</option>
              <option value="down">Bas (↓)</option>
              <option value="none">Aucune</option>
            </select>
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div class="flex flex-col justify-end">
            <label class="block text-[10px] uppercase tracking-widest font-bold text-[#1a1208]/60 dark:text-[#faf8f5]/60 mb-2">Texte Bouton Secondaire</label>
            <input v-model="form.hero_button2_text" type="text" class="w-full px-4 py-3 bg-[#faf8f5] dark:bg-[#0a0a0a] border border-[#e8ddd4] dark:border-[#9a6642]/20 rounded-lg focus:outline-none focus:border-[#9a6642] text-[#1a1208] dark:text-[#faf8f5]" placeholder="Ex: SERVICES" />
          </div>
          <div class="flex flex-col justify-end">
            <label class="block text-[10px] uppercase tracking-widest font-bold text-[#1a1208]/60 dark:text-[#faf8f5]/60 mb-2">Lien Bouton Secondaire</label>
            <input v-model="form.hero_button2_link" type="text" class="w-full px-4 py-3 bg-[#faf8f5] dark:bg-[#0a0a0a] border border-[#e8ddd4] dark:border-[#9a6642]/20 rounded-lg focus:outline-none focus:border-[#9a6642] text-[#1a1208] dark:text-[#faf8f5]" placeholder="Ex: #services" />
          </div>
          <div class="flex flex-col justify-end">
            <label class="block text-[10px] uppercase tracking-widest font-bold text-[#1a1208]/60 dark:text-[#faf8f5]/60 mb-2">Flèche</label>
            <select v-model="form.hero_button2_icon" class="w-full px-4 py-3 bg-[#faf8f5] dark:bg-[#0a0a0a] border border-[#e8ddd4] dark:border-[#9a6642]/20 rounded-lg focus:outline-none focus:border-[#9a6642] text-[#1a1208] dark:text-[#faf8f5]">
              <option value="right">Droite (→)</option>
              <option value="down">Bas (↓)</option>
              <option value="none">Aucune</option>
            </select>
          </div>
        </div>

      </div>

      <!-- Prévisualisation -->
      <div class="bg-white dark:bg-[#1a1410] border border-[#e8ddd4] dark:border-[#9a6642]/20 rounded-xl shadow-sm p-6 flex flex-col h-full">
        <h2 class="text-xl font-serif font-bold text-[#1a1208] dark:text-[#faf8f5] italic border-b border-[#e8ddd4] dark:border-[#9a6642]/20 pb-4 mb-6">Prévisualisation en direct</h2>
        
        <div class="flex-1 relative rounded-xl overflow-hidden bg-[#0a0a0a] min-h-[500px] flex items-center justify-center text-center p-8">
          <!-- Background Image avec overlays comme sur le site -->
          <div class="absolute inset-0 z-0">
            <img v-if="previewImage" :src="previewImage" class="w-full h-full object-cover object-center opacity-90" />
            <div v-else class="w-full h-full bg-[#1a1208]"></div>
            
            <div class="absolute inset-0 bg-gradient-to-b from-[#0a0a0a]/50 via-[#0a0a0a]/20 to-[#0a0a0a]/80"></div>
            <div class="absolute inset-0 bg-black/30 backdrop-blur-[2px]"></div>
            <div class="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,rgba(0,0,0,0.4)_100%)]"></div>
          </div>

          <!-- Contenu -->
          <div class="relative z-10 flex flex-col items-center max-w-2xl mx-auto pt-10 scale-90">
            <div class="mb-6 overflow-hidden">
              <span class="text-[#c28c65] text-[9px] md:text-[10px] uppercase tracking-[0.6em] font-light block">
                {{ form.hero_badge || 'Bienvenue Chez' }}
              </span>
            </div>

            <h1 class="text-4xl md:text-5xl lg:text-6xl font-light text-white uppercase tracking-tight mb-6 drop-shadow-2xl leading-tight">
              {{ formatTitlePart(form.hero_title || 'LE MASCULIN', 0) }}
              <span class="text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-[#c28c65] to-amber-500 font-serif italic lowercase tracking-normal px-2 relative inline-block">
                {{ formatTitlePart(form.hero_title || 'LE MASCULIN', 1) }}
                <span class="absolute -bottom-3 left-0 w-full h-px bg-gradient-to-r from-transparent via-[#c28c65] to-transparent"></span>
              </span>
            </h1>

            <div class="flex flex-col items-center mb-10">
              <p class="text-amber-200/90 text-xs md:text-sm font-light tracking-[0.3em] mb-4 uppercase">
                {{ form.hero_subtitle || 'Excellence & Tradition' }}
              </p>
              <div class="w-16 h-[1px] bg-gradient-to-r from-transparent via-amber-500 to-transparent mb-4"></div>
              <p class="text-gray-300/80 text-[9px] md:text-xs font-light tracking-[0.5em] uppercase">
                <template v-for="(feature, index) in (form.hero_features ? form.hero_features.split(',') : ['Coupe', 'Barbe', 'Style', 'Élégance'])" :key="index">
                  {{ feature.trim() }}
                  <span v-if="index < (form.hero_features ? form.hero_features.split(',').length : 4) - 1" class="px-2 text-amber-500/60 text-sm leading-none relative top-0.5">•</span>
                </template>
              </p>
            </div>

            <div class="flex items-center justify-center gap-4">
              <div class="group relative px-8 py-3 bg-gradient-to-r from-[#8c5a3a] to-[#7a4c2f] text-white text-[10px] font-medium tracking-[0.2em] uppercase overflow-hidden cursor-default rounded-lg">
                <span class="absolute inset-0 w-full h-full -mt-1 opacity-30 bg-gradient-to-b from-transparent via-transparent to-black"></span>
                <span class="relative z-10 flex items-center justify-center gap-2">
                  {{ form.hero_button_text || 'RÉSERVER' }}
                  <svg v-if="(form.hero_button_icon || 'right') === 'right'" xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3"/>
                  </svg>
                  <svg v-else-if="form.hero_button_icon === 'down'" xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7"/>
                  </svg>
                </span>
              </div>
              <div class="px-8 py-3 border border-white/30 text-white text-[10px] font-medium tracking-[0.2em] uppercase flex items-center justify-center gap-2">
                {{ form.hero_button2_text || 'SERVICES' }}
                <svg v-if="(form.hero_button2_icon || 'down') === 'right'" xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3"/>
                </svg>
                <svg v-else-if="(form.hero_button2_icon || 'down') === 'down'" xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7"/>
                </svg>
              </div>
            </div>
          </div>
        </div>
      </div>

    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue';
import { useParametreStore } from '~/stores/parametre';
import { getFileUrl } from '~~/config';
import Swal from 'sweetalert2';

definePageMeta({ layout: 'dashboard' });

const parametreStore = useParametreStore();
const loadingInit = ref(true);

const form = reactive({
  hero_badge: '',
  hero_title: '',
  hero_subtitle: '',
  hero_features: '',
  hero_button_text: '',
  hero_button_link: '',
  hero_button_icon: 'right',
  hero_button2_text: '',
  hero_button2_link: '',
  hero_button2_icon: 'down',
});

const heroFile = ref(null);
const previewImage = ref('');

const formatTitlePart = (title, part) => {
  if (!title) return '';
  const words = title.trim().split(' ');
  if (words.length === 1) {
    return part === 0 ? '' : words[0];
  }
  if (part === 0) {
    return words.slice(0, -1).join(' ');
  } else {
    return words[words.length - 1];
  }
};

onMounted(async () => {
  await parametreStore.fetchSettings();
  if (parametreStore.settings) {
    form.hero_badge = parametreStore.settings.hero_badge || '';
    form.hero_title = parametreStore.settings.hero_title || '';
    form.hero_subtitle = parametreStore.settings.hero_subtitle || '';
    form.hero_features = parametreStore.settings.hero_features || '';
    form.hero_button_text = parametreStore.settings.hero_button_text || '';
    form.hero_button_link = parametreStore.settings.hero_button_link || '';
    form.hero_button_icon = parametreStore.settings.hero_button_icon || 'right';
    form.hero_button2_text = parametreStore.settings.hero_button2_text || '';
    form.hero_button2_link = parametreStore.settings.hero_button2_link || '';
    form.hero_button2_icon = parametreStore.settings.hero_button2_icon || 'down';
    
    if (parametreStore.settings.hero_image) {
      previewImage.value = getFileUrl(parametreStore.settings.hero_image);
    }
  }
  loadingInit.value = false;
});

const onFileChange = (e) => {
  const file = e.target.files[0];
  if (file) {
    heroFile.value = file;
    const reader = new FileReader();
    reader.onload = (e) => {
      previewImage.value = e.target.result;
    };
    reader.readAsDataURL(file);
  }
};

const saveBanners = async () => {
  try {
    const payload = {
      hero_badge: form.hero_badge,
      hero_title: form.hero_title,
      hero_subtitle: form.hero_subtitle,
      hero_features: form.hero_features,
      hero_button_text: form.hero_button_text,
      hero_button_link: form.hero_button_link,
      hero_button_icon: form.hero_button_icon,
      hero_button2_text: form.hero_button2_text,
      hero_button2_link: form.hero_button2_link,
      hero_button2_icon: form.hero_button2_icon,
    };
    if (heroFile.value) {
      payload.hero_image = heroFile.value;
    }
    
    await parametreStore.saveSettings(payload);
    if (import.meta.client) {
      const toastr = (await import('toastr')).default;
      toastr.success('La bannière a été mise à jour !', 'Succès');
    }
  } catch (error) {
    if (import.meta.client) {
      const toastr = (await import('toastr')).default;
      toastr.error('Impossible de sauvegarder la bannière.', 'Erreur');
    }
  }
};
</script>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;1,300;1,600&family=Montserrat:wght@300;400;500;600;700&display=swap');
.font-serif { font-family: 'Cormorant Garamond', Georgia, serif; }
.font-montserrat { font-family: 'Montserrat', sans-serif; }
</style>

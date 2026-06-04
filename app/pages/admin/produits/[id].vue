<template>
  <div class="space-y-8 font-montserrat min-w-0 max-w-5xl mx-auto">
    <!-- Header -->
    <div class="flex items-center justify-between">
      <div>
        <NuxtLink to="/admin/produits" class="text-[#9a6642] hover:text-[#7a4e30] flex items-center gap-2 mb-2 text-sm font-bold tracking-widest uppercase transition-colors">
          <Icon name="lucide:arrow-left" class="w-4 h-4" /> Retour
        </NuxtLink>
        <h1 class="text-4xl font-serif font-bold text-[#1a1208] dark:text-[#faf8f5] mb-2 italic">Éditer le Produit</h1>
        <p class="text-[#1a1208]/60 dark:text-[#faf8f5]/60 text-sm">Modifiez les informations de ce produit.</p>
      </div>
      <button 
        @click="submit"
        :disabled="produitStore.loading || pageLoading"
        class="bg-[#1a1208] dark:bg-[#faf8f5] text-white dark:text-[#1a1208] px-8 py-3 text-[10px] uppercase tracking-widest font-bold hover:bg-[#9a6642] dark:hover:bg-[#dcbfa6] transition-colors duration-300 flex items-center gap-2 rounded-lg disabled:opacity-50"
      >
        <Icon v-if="produitStore.loading" name="lucide:loader-2" class="w-4 h-4 animate-spin" />
        <Icon v-else name="lucide:save" class="w-4 h-4" /> 
        Enregistrer les modifications
      </button>
    </div>

    <!-- Main Form Grid -->
    <div v-if="!pageLoading" class="grid grid-cols-1 lg:grid-cols-3 gap-8">
      
      <!-- Left Column: Details -->
      <div class="lg:col-span-2 space-y-8">
        
        <!-- General Info -->
        <div class="bg-white dark:bg-[#1a1410] rounded-xl shadow-sm border border-[#e8ddd4] dark:border-[#9a6642]/20 p-8">
          <h2 class="text-xl font-serif font-bold text-[#1a1208] dark:text-[#faf8f5] mb-6 italic">Informations Générales</h2>
          <div class="space-y-6">
            <div>
              <label class="block text-sm font-bold text-[#1a1208] dark:text-[#faf8f5] mb-2 uppercase tracking-widest">Nom du produit <span class="text-red-500">*</span></label>
              <input v-model="form.name" type="text" class="w-full px-4 py-3 bg-[#faf8f5] dark:bg-[#0a0a0a] border border-[#e8ddd4] dark:border-[#9a6642]/20 rounded-lg focus:outline-none focus:border-[#9a6642] text-[#1a1208] dark:text-[#faf8f5] transition-colors" placeholder="Ex: Huile à barbe Premium" />
            </div>
            
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <div class="flex items-center justify-between mb-2">
                    <label class="block text-sm font-bold text-[#1a1208] dark:text-[#faf8f5] uppercase tracking-widest">SKU (Référence)</label>
                    <button @click.prevent="generateSKU" type="button" class="text-[10px] text-[#9a6642] font-bold uppercase tracking-widest hover:text-[#7a4e30] transition-colors flex items-center gap-1">
                      <Icon name="lucide:refresh-cw" class="w-3 h-3" /> Générer
                    </button>
                  </div>
                  <input v-model="form.sku" type="text" class="w-full px-4 py-3 bg-[#faf8f5] dark:bg-[#0a0a0a] border border-[#e8ddd4] dark:border-[#9a6642]/20 rounded-lg focus:outline-none focus:border-[#9a6642] text-[#1a1208] dark:text-[#faf8f5] transition-colors" placeholder="Ex: HUILE-001" />
                </div>
              <div>
                <label class="block text-sm font-bold text-[#1a1208] dark:text-[#faf8f5] mb-2 uppercase tracking-widest">Marque</label>
                <input v-model="form.brand" type="text" class="w-full px-4 py-3 bg-[#faf8f5] dark:bg-[#0a0a0a] border border-[#e8ddd4] dark:border-[#9a6642]/20 rounded-lg focus:outline-none focus:border-[#9a6642] text-[#1a1208] dark:text-[#faf8f5] transition-colors" placeholder="Ex: Proraso" />
              </div>
            </div>

            <div>
              <label class="block text-sm font-bold text-[#1a1208] dark:text-[#faf8f5] mb-2 uppercase tracking-widest">Description</label>
              <textarea v-model="form.description" rows="5" class="w-full px-4 py-3 bg-[#faf8f5] dark:bg-[#0a0a0a] border border-[#e8ddd4] dark:border-[#9a6642]/20 rounded-lg focus:outline-none focus:border-[#9a6642] text-[#1a1208] dark:text-[#faf8f5] transition-colors" placeholder="Décrivez votre produit en détail..."></textarea>
            </div>
          </div>
        </div>

        <!-- Pricing & Stock -->
        <div class="bg-white dark:bg-[#1a1410] rounded-xl shadow-sm border border-[#e8ddd4] dark:border-[#9a6642]/20 p-8">
          <h2 class="text-xl font-serif font-bold text-[#1a1208] dark:text-[#faf8f5] mb-6 italic">Prix & Inventaire</h2>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label class="block text-sm font-bold text-[#1a1208] dark:text-[#faf8f5] mb-2 uppercase tracking-widest">Prix (FCFA) <span class="text-red-500">*</span></label>
              <input v-model.number="form.price" type="number" class="w-full px-4 py-3 bg-[#faf8f5] dark:bg-[#0a0a0a] border border-[#e8ddd4] dark:border-[#9a6642]/20 rounded-lg focus:outline-none focus:border-[#9a6642] text-[#1a1208] dark:text-[#faf8f5] transition-colors" placeholder="0" />
            </div>
            <div>
              <label class="block text-sm font-bold text-[#1a1208] dark:text-[#faf8f5] mb-2 uppercase tracking-widest">Quantité en stock <span class="text-red-500">*</span></label>
              <input v-model.number="form.stock" type="number" class="w-full px-4 py-3 bg-[#faf8f5] dark:bg-[#0a0a0a] border border-[#e8ddd4] dark:border-[#9a6642]/20 rounded-lg focus:outline-none focus:border-[#9a6642] text-[#1a1208] dark:text-[#faf8f5] transition-colors" placeholder="0" />
            </div>
          </div>
        </div>

      </div>

      <!-- Right Column: Image & Status -->
      <div class="space-y-8">
        
        <!-- Image Upload Drag & Drop -->
        <div class="bg-white dark:bg-[#1a1410] rounded-xl shadow-sm border border-[#e8ddd4] dark:border-[#9a6642]/20 p-8">
          <h2 class="text-xl font-serif font-bold text-[#1a1208] dark:text-[#faf8f5] mb-6 italic">Image du Produit</h2>
          
          <div 
            @dragover.prevent="dragover = true"
            @dragleave.prevent="dragover = false"
            @drop.prevent="handleDrop"
            :class="[
              'relative flex flex-col items-center justify-center p-8 border-2 border-dashed rounded-xl transition-all duration-300 cursor-pointer overflow-hidden',
              dragover ? 'border-[#9a6642] bg-[#9a6642]/10' : 'border-[#e8ddd4] dark:border-[#9a6642]/30 hover:border-[#9a6642]',
              imagePreview ? 'border-none p-0' : ''
            ]"
            @click="triggerFileInput"
          >
            <input type="file" ref="fileInput" @change="handleFileSelect" accept="image/*" class="hidden" />
            
            <template v-if="imagePreview">
              <img :src="imagePreview" class="w-full h-auto object-cover rounded-xl" />
              <div class="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
                <span class="text-white font-bold tracking-widest uppercase text-xs">Changer l'image</span>
              </div>
            </template>
            <template v-else>
              <div class="w-16 h-16 mb-4 rounded-full bg-[#faf8f5] dark:bg-[#0a0a0a] flex items-center justify-center text-[#9a6642]">
                <Icon name="lucide:image-plus" class="w-8 h-8" />
              </div>
              <p class="text-[#1a1208] dark:text-[#faf8f5] font-bold text-center mb-1">Glissez une image ici</p>
              <p class="text-[#1a1208]/60 dark:text-[#faf8f5]/60 text-xs text-center">ou cliquez pour parcourir</p>
              <p class="text-[#1a1208]/40 dark:text-[#faf8f5]/40 text-[10px] mt-4 uppercase tracking-widest">PNG, JPG, WEBP (Max 5MB)</p>
            </template>
          </div>
          <button v-if="imagePreview" @click="removeImage" class="mt-4 w-full text-red-500 hover:text-red-600 text-xs font-bold uppercase tracking-widest text-center transition-colors">
            Supprimer l'image
          </button>
        </div>

        <!-- Organisation -->
        <div class="bg-white dark:bg-[#1a1410] rounded-xl shadow-sm border border-[#e8ddd4] dark:border-[#9a6642]/20 p-8">
          <h2 class="text-xl font-serif font-bold text-[#1a1208] dark:text-[#faf8f5] mb-6 italic">Organisation</h2>
          
          <div class="space-y-6">
            <div>
              <label class="block text-sm font-bold text-[#1a1208] dark:text-[#faf8f5] mb-2 uppercase tracking-widest">Statut</label>
              <select v-model="form.status" class="w-full px-4 py-3 bg-[#faf8f5] dark:bg-[#0a0a0a] border border-[#e8ddd4] dark:border-[#9a6642]/20 rounded-lg focus:outline-none focus:border-[#9a6642] text-[#1a1208] dark:text-[#faf8f5] transition-colors">
                <option value="actif">Actif (Visible sur la boutique)</option>
                <option value="brouillon">Brouillon (Caché)</option>
                <option value="rupture">Rupture de stock</option>
              </select>
            </div>

            <div>
              <label class="block text-sm font-bold text-[#1a1208] dark:text-[#faf8f5] mb-2 uppercase tracking-widest">Catégorie <span class="text-red-500">*</span></label>
              <Select
                v-model="form.category"
                :options="categorieStore.categories"
                optionLabel="name"
                optionValue="name"
                filter
                placeholder="Sélectionner une catégorie..."
                class="w-full"
              />
            </div>
          </div>
        </div>

      </div>

    </div>
    
    <!-- Loading State -->
    <div v-else class="flex items-center justify-center py-20">
      <Icon name="lucide:loader-2" class="w-10 h-10 text-[#9a6642] animate-spin" />
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useNuxtApp } from '#app';
import { useProduitStore } from '~/stores/produit';
import { useCategorieProduitStore } from '~/stores/categorieProduit';
import Swal from 'sweetalert2';

definePageMeta({ layout: 'dashboard' })

const router = useRouter();
const route = useRoute();
const { $axios } = useNuxtApp();
const produitStore = useProduitStore();
const categorieStore = useCategorieProduitStore();

const pageLoading = ref(true);

const form = ref({
  name: '',
  sku: '',
  brand: '',
  description: '',
  price: '',
  stock: '',
  status: 'actif',
  category: '',
  image: null
});

const dragover = ref(false);
const imagePreview = ref(null);
const fileInput = ref(null);

const generateSKU = () => {
  const prefix = form.value.name ? form.value.name.substring(0, 3).toUpperCase().replace(/[^A-Z]/g, 'PRD') : 'PRD';
  const randomStr = Math.random().toString(36).substring(2, 7).toUpperCase();
  form.value.sku = `${prefix}-${randomStr}`;
};

onMounted(async () => {
  try {
    await categorieStore.fetchCategories();
    
    // Load existing product
    const productId = route.params.id;
    const res = await $axios.get(`/stock/${productId}`);
    const product = res.data;
    
    form.value = {
      name: product.name || '',
      sku: product.sku || '',
      brand: product.brand || '',
      description: product.description || '',
      price: product.unit_price || product.price || '',
      stock: product.current_stock || product.stock || '',
      status: product.status || product.is_active ? 'actif' : 'brouillon',
      category: product.category || '',
      image: null // File object shouldn't be populated with URL
    };
    
    if (product.image) {
      imagePreview.value = product.image;
    }
  } catch (error) {
    Swal.fire({
      icon: 'error',
      title: 'Erreur',
      text: 'Impossible de charger les données du produit.',
      confirmButtonColor: '#9a6642'
    });
    router.push('/admin/produits');
  } finally {
    pageLoading.value = false;
  }
});

const categories = computed(() => {
  return categorieStore.categories.map(c => c.name || c);
});

const triggerFileInput = () => {
  fileInput.value.click();
};

const processFile = (file) => {
  if (file && file.type.startsWith('image/')) {
    form.value.image = file;
    const reader = new FileReader();
    reader.onload = e => imagePreview.value = e.target.result;
    reader.readAsDataURL(file);
  }
};

const handleFileSelect = (e) => {
  const file = e.target.files[0];
  processFile(file);
};

const handleDrop = (e) => {
  dragover.value = false;
  const file = e.dataTransfer.files[0];
  processFile(file);
};

const removeImage = () => {
  form.value.image = null;
  imagePreview.value = null;
  if (fileInput.value) fileInput.value.value = '';
};

const submit = async () => {
  if (!form.value.name || !form.value.price || !form.value.stock || !form.value.category) {
    Swal.fire({
      icon: 'warning',
      title: 'Attention',
      text: 'Veuillez remplir les champs obligatoires (*)',
      confirmButtonColor: '#9a6642'
    });
    return;
  }
  
  try {
    const productId = route.params.id;
    await produitStore.saveProduit(form.value, productId);
    await Swal.fire({
      icon: 'success',
      title: 'Enregistré !',
      text: 'Le produit a été mis à jour avec succès.',
      confirmButtonColor: '#9a6642',
      timer: 1500,
      showConfirmButton: false
    });
    router.push('/admin/produits');
  } catch (error) {
    Swal.fire({
      icon: 'error',
      title: 'Erreur',
      text: "Une erreur est survenue lors de l'enregistrement.",
      confirmButtonColor: '#9a6642'
    });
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

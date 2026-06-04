<template>
  <div class="space-y-8 font-montserrat">
    <!-- Header -->
    <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
      <div>
        <h1 class="text-4xl font-serif font-bold text-[#1a1208] dark:text-[#faf8f5] mb-2 italic transition-colors">Mouvements de Stock</h1>
        <p class="text-[#1a1208]/60 dark:text-[#faf8f5]/60 text-sm transition-colors">Gérez les entrées et les sorties de vos produits.</p>
      </div>
      <button @click="openModal" class="bg-[#1a1208] dark:bg-[#faf8f5] text-white dark:text-[#1a1208] px-6 py-3 text-[10px] uppercase tracking-widest font-bold hover:bg-[#9a6642] dark:hover:bg-[#dcbfa6] transition-colors duration-300 flex items-center gap-2">
        <Icon name="lucide:arrow-right-left" class="w-4 h-4" /> Nouveau Mouvement
      </button>
    </div>

    <!-- Stats -->
    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div class="bg-white dark:bg-[#1a1410] border border-[#e8ddd4] dark:border-[#9a6642]/20 rounded-xl p-6 flex items-center gap-4">
        <div class="w-12 h-12 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
          <Icon name="lucide:arrow-down-to-line" class="w-6 h-6 text-green-600 dark:text-green-400" />
        </div>
        <div>
          <p class="text-sm text-[#1a1208]/60 dark:text-[#faf8f5]/60 uppercase tracking-widest font-bold">Total Produits (Stock)</p>
          <p class="text-2xl font-bold text-[#1a1208] dark:text-[#faf8f5]">{{ totalStock }}</p>
        </div>
      </div>
      <div class="bg-white dark:bg-[#1a1410] border border-[#e8ddd4] dark:border-[#9a6642]/20 rounded-xl p-6 flex items-center gap-4">
        <div class="w-12 h-12 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
          <Icon name="lucide:alert-triangle" class="w-6 h-6 text-red-600 dark:text-red-400" />
        </div>
        <div>
          <p class="text-sm text-[#1a1208]/60 dark:text-[#faf8f5]/60 uppercase tracking-widest font-bold">Produits en Rupture</p>
          <p class="text-2xl font-bold text-red-600 dark:text-red-400">{{ ruptureStock }}</p>
        </div>
      </div>
    </div>

    <!-- Products Table -->
    <div class="bg-white dark:bg-[#1a1410] border border-[#e8ddd4] dark:border-[#9a6642]/20 rounded-xl shadow-sm overflow-hidden transition-colors">
      <div class="p-6 border-b border-[#e8ddd4] dark:border-[#9a6642]/20 flex flex-col sm:flex-row sm:justify-between sm:items-center bg-[#faf8f5] dark:bg-[#0a0a0a] transition-colors gap-4">
        <h2 class="text-lg font-serif font-bold text-[#1a1208] dark:text-[#faf8f5] italic">Inventaire Actuel</h2>
        <div class="flex gap-2">
          <input v-model="search" type="text" placeholder="Rechercher un produit..." class="px-4 py-2 border border-[#e8ddd4] dark:border-[#9a6642]/20 bg-white dark:bg-[#1a1410] text-sm focus:outline-none focus:border-[#9a6642] dark:focus:border-[#9a6642] text-[#1a1208] dark:text-[#faf8f5] transition-colors" />
        </div>
      </div>
      
      <div class="p-4">
        <vue3-datatable
          :rows="produitStore.produits"
          :columns="cols"
          :loading="produitStore.loading"
          :search="search"
          :sortable="true"
          class="alt-pagination"
        >
          <template #name="data">
            <div class="flex items-center gap-3">
              <div v-if="data.value.image" class="w-10 h-10 rounded-md bg-[#faf8f5] dark:bg-[#0a0a0a] border border-[#e8ddd4] dark:border-[#9a6642]/20 overflow-hidden shrink-0">
                <img :src="data.value.image" class="w-full h-full object-cover" />
              </div>
              <div v-else class="w-10 h-10 rounded-md bg-[#faf8f5] dark:bg-[#0a0a0a] border border-[#e8ddd4] dark:border-[#9a6642]/20 flex items-center justify-center shrink-0">
                <Icon name="lucide:package" class="w-5 h-5 text-[#9a6642]" />
              </div>
              <span class="font-bold">{{ data.value.name }}</span>
            </div>
          </template>

          <template #stock="data">
            <span :class="['px-2 py-1 rounded text-xs font-semibold', data.value.stock > 10 ? 'bg-green-100 text-green-800' : (data.value.stock > 0 ? 'bg-orange-100 text-orange-800' : 'bg-red-100 text-red-800')]">
              {{ data.value.stock }} unités
            </span>
          </template>

          <template #actions="data">
            <div class="flex justify-end gap-3">
              <button @click="openHistoryModal(data.value)" class="text-[#1a1208]/40 dark:text-[#faf8f5]/40 hover:text-[#9a6642] dark:hover:text-[#9a6642] transition-colors" title="Historique des mouvements">
                <Icon name="lucide:history" class="w-4 h-4" /> Historique
              </button>
            </div>
          </template>
        </vue3-datatable>
      </div>
    </div>

    <!-- Movement Modal -->
    <div v-if="isModalOpen" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1a1208]/80 backdrop-blur-sm transition-all duration-500">
      <div class="bg-white dark:bg-[#1a1410] rounded-xl shadow-2xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in duration-300">
        <div class="p-6 border-b border-[#e8ddd4] dark:border-[#9a6642]/20 flex justify-between items-center bg-[#faf8f5] dark:bg-[#0a0a0a]">
          <h3 class="text-2xl font-serif font-bold text-[#1a1208] dark:text-[#faf8f5] italic">Nouveau Mouvement</h3>
          <button @click="closeModal" class="text-[#1a1208]/40 dark:text-[#faf8f5]/40 hover:text-[#1a1208] dark:hover:text-[#faf8f5] transition-colors">
            <Icon name="lucide:x" class="w-6 h-6" />
          </button>
        </div>

        <form @submit.prevent="submitForm" class="p-6 space-y-6">
          <div>
            <label class="block text-[10px] uppercase tracking-widest font-bold text-[#1a1208]/60 dark:text-[#faf8f5]/60 mb-2">Produit *</label>
            <Select
              v-model="selectedProductModel"
              :options="produitStore.produits"
              filter
              placeholder="Sélectionner un produit..."
              class="w-full"
            >
              <template #value="slotProps">
                <div v-if="slotProps.value" class="flex items-center">
                  <div>{{ slotProps.value.name }}</div>
                </div>
                <span v-else>
                  {{ slotProps.placeholder }}
                </span>
              </template>
              <template #option="slotProps">
                <div class="flex items-center gap-2">
                  <span class="font-bold">{{ slotProps.option.name }}</span>
                  <span class="text-xs opacity-60">(Actuel: {{ slotProps.option.stock }})</span>
                </div>
              </template>
            </Select>
          </div>
          
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-[10px] uppercase tracking-widest font-bold text-[#1a1208]/60 dark:text-[#faf8f5]/60 mb-2">Type de mouvement *</label>
              <select v-model="form.type" required class="w-full px-4 py-3 bg-[#faf8f5] dark:bg-[#0a0a0a] border border-[#e8ddd4] dark:border-[#9a6642]/20 rounded-lg focus:outline-none focus:border-[#9a6642] text-[#1a1208] dark:text-[#faf8f5]">
                <option value="in">Entrée (+)</option>
                <option value="out">Sortie (-)</option>
              </select>
            </div>
            <div>
              <label class="block text-[10px] uppercase tracking-widest font-bold text-[#1a1208]/60 dark:text-[#faf8f5]/60 mb-2">Quantité *</label>
              <input v-model.number="form.quantity" type="number" min="1" required class="w-full px-4 py-3 bg-[#faf8f5] dark:bg-[#0a0a0a] border border-[#e8ddd4] dark:border-[#9a6642]/20 rounded-lg focus:outline-none focus:border-[#9a6642] text-[#1a1208] dark:text-[#faf8f5]" placeholder="ex: 10" />
            </div>
          </div>

          <div>
            <label class="block text-[10px] uppercase tracking-widest font-bold text-[#1a1208]/60 dark:text-[#faf8f5]/60 mb-2">Raison / Motif *</label>
            <input v-model="form.reason" type="text" required class="w-full px-4 py-3 bg-[#faf8f5] dark:bg-[#0a0a0a] border border-[#e8ddd4] dark:border-[#9a6642]/20 rounded-lg focus:outline-none focus:border-[#9a6642] text-[#1a1208] dark:text-[#faf8f5]" :placeholder="form.type === 'in' ? 'Ex: Réception commande fournisseur' : 'Ex: Vente boutique, Utilisation salon'" />
          </div>

          <div>
            <label class="block text-[10px] uppercase tracking-widest font-bold text-[#1a1208]/60 dark:text-[#faf8f5]/60 mb-2">Notes supplémentaires (Optionnel)</label>
            <textarea v-model="form.notes" rows="2" class="w-full px-4 py-3 bg-[#faf8f5] dark:bg-[#0a0a0a] border border-[#e8ddd4] dark:border-[#9a6642]/20 rounded-lg focus:outline-none focus:border-[#9a6642] text-[#1a1208] dark:text-[#faf8f5]"></textarea>
          </div>

          <div class="pt-6 border-t border-[#e8ddd4] dark:border-[#9a6642]/20 flex justify-end gap-4">
            <button type="button" @click="closeModal" class="px-6 py-3 border border-[#1a1208] dark:border-[#faf8f5] text-[#1a1208] dark:text-[#faf8f5] text-[10px] uppercase tracking-widest font-bold hover:bg-[#1a1208] hover:text-white dark:hover:bg-[#faf8f5] dark:hover:text-[#1a1208] transition-colors duration-300">
              Annuler
            </button>
            <button type="submit" :disabled="isSubmitting" class="px-6 py-3 bg-[#1a1208] dark:bg-[#faf8f5] text-white dark:text-[#1a1208] text-[10px] uppercase tracking-widest font-bold hover:bg-[#9a6642] dark:hover:bg-[#dcbfa6] transition-colors duration-300 flex items-center gap-2">
              <Icon v-if="isSubmitting" name="lucide:loader-2" class="w-4 h-4 animate-spin" />
              Enregistrer
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- History Modal -->
    <div v-if="isHistoryModalOpen" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1a1208]/80 backdrop-blur-sm transition-all duration-500">
      <div class="bg-white dark:bg-[#1a1410] rounded-xl shadow-2xl w-full max-w-3xl max-h-[80vh] flex flex-col overflow-hidden animate-in fade-in zoom-in duration-300">
        <div class="p-6 border-b border-[#e8ddd4] dark:border-[#9a6642]/20 flex justify-between items-center bg-[#faf8f5] dark:bg-[#0a0a0a]">
          <div>
            <h3 class="text-2xl font-serif font-bold text-[#1a1208] dark:text-[#faf8f5] italic">Historique : {{ selectedProduct?.name }}</h3>
            <p class="text-sm text-[#1a1208]/60 dark:text-[#faf8f5]/60">Stock actuel : {{ selectedProduct?.stock }}</p>
          </div>
          <button @click="isHistoryModalOpen = false" class="text-[#1a1208]/40 dark:text-[#faf8f5]/40 hover:text-[#1a1208] dark:hover:text-[#faf8f5] transition-colors">
            <Icon name="lucide:x" class="w-6 h-6" />
          </button>
        </div>

        <div class="p-6 overflow-y-auto bg-white dark:bg-[#1a1410]">
          <div v-if="loadingHistory" class="flex justify-center py-12">
            <Icon name="lucide:loader-2" class="w-8 h-8 text-[#9a6642] animate-spin" />
          </div>
          <div v-else-if="history.length === 0" class="text-center py-12 text-[#1a1208]/60 dark:text-[#faf8f5]/60 italic font-serif">
            Aucun mouvement enregistré pour ce produit.
          </div>
          <div v-else class="space-y-4">
            <div v-for="m in history" :key="m.id" class="flex items-center justify-between p-4 bg-[#faf8f5] dark:bg-[#0a0a0a] border border-[#e8ddd4] dark:border-[#9a6642]/20 rounded-lg">
              <div class="flex items-center gap-4">
                <div :class="['w-10 h-10 rounded-full flex items-center justify-center shrink-0', m.type === 'in' ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600']">
                  <Icon :name="m.type === 'in' ? 'lucide:arrow-down-to-line' : 'lucide:arrow-up-from-line'" class="w-5 h-5" />
                </div>
                <div>
                  <p class="font-bold text-[#1a1208] dark:text-[#faf8f5]">{{ m.reason }}</p>
                  <p class="text-xs text-[#1a1208]/60 dark:text-[#faf8f5]/60">{{ formatDate(m.created_at) }}</p>
                  <p v-if="m.notes" class="text-xs text-[#1a1208]/80 dark:text-[#faf8f5]/80 mt-1 italic">"{{ m.notes }}"</p>
                </div>
              </div>
              <div class="text-right">
                <span :class="['text-lg font-bold', m.type === 'in' ? 'text-green-600' : 'text-red-600']">
                  {{ m.type === 'in' ? '+' : '-' }}{{ m.quantity }}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

  </div>
</template>

<script setup>
import { ref, onMounted, reactive, computed } from 'vue';
import { useProduitStore } from '~/stores/produit';
import Vue3Datatable from '@bhplugin/vue3-datatable';
import '@bhplugin/vue3-datatable/dist/style.css';

definePageMeta({ layout: 'dashboard' });

const produitStore = useProduitStore();
const search = ref('');

const isModalOpen = ref(false);
const isHistoryModalOpen = ref(false);
const isSubmitting = ref(false);
const loadingHistory = ref(false);

const selectedProductModel = ref(null);
const selectedProduct = ref(null);
const history = ref([]);

import { watch } from 'vue';

const form = reactive({
  stock_item_id: null,
  type: 'in',
  quantity: 1,
  reason: '',
  notes: ''
});

watch(selectedProductModel, (val) => {
  form.stock_item_id = val ? val.id : null;
});

const cols = [
  { field: 'name', title: 'Produit' },
  { field: 'stock', title: 'Stock Actuel' },
  { field: 'actions', title: 'Actions', sort: false, headerClass: 'justify-end' },
];

onMounted(() => {
  produitStore.fetchProduits();
});

const totalStock = computed(() => {
  return produitStore.produits.reduce((acc, curr) => acc + (curr.stock || 0), 0);
});

const ruptureStock = computed(() => {
  return produitStore.produits.filter(p => p.stock <= 0).length;
});

const openModal = () => {
  form.stock_item_id = null;
  selectedProductModel.value = null;
  form.type = 'in';
  form.quantity = 1;
  form.reason = '';
  form.notes = '';
  isModalOpen.value = true;
};

const closeModal = () => {
  isModalOpen.value = false;
};

const openHistoryModal = async (product) => {
  selectedProduct.value = product;
  isHistoryModalOpen.value = true;
  loadingHistory.value = true;
  try {
    history.value = await produitStore.getProductMovements(product.id);
  } catch (error) {
    if (import.meta.client) {
      const toastr = (await import('toastr')).default;
      toastr.error('Impossible de charger l\'historique', 'Erreur');
    }
  } finally {
    loadingHistory.value = false;
  }
};

const submitForm = async () => {
  isSubmitting.value = true;
  try {
    await produitStore.recordMovement(form);
    closeModal();
    if (import.meta.client) {
      const toastr = (await import('toastr')).default;
      toastr.success(`Mouvement de stock enregistré.`, 'Succès');
    }
  } catch (error) {
    if (import.meta.client) {
      const toastr = (await import('toastr')).default;
      toastr.error(error.response?.data?.message || 'Erreur lors de l\'enregistrement', 'Erreur');
    }
  } finally {
    isSubmitting.value = false;
  }
};

const formatDate = (dateString) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toLocaleDateString('fr-FR', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit'
  });
};
</script>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;1,300;1,600&family=Montserrat:wght@300;400;500;600;700&display=swap');
.font-serif { font-family: 'Cormorant Garamond', Georgia, serif; }
.font-montserrat { font-family: 'Montserrat', sans-serif; }
</style>

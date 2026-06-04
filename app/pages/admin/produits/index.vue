<template>
  <div class="space-y-8 font-montserrat">
    <!-- Header -->
    <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
      <div>
        <h1 class="text-4xl font-serif font-bold text-[#1a1208] dark:text-[#faf8f5] mb-2 italic transition-colors">Produits</h1>
        <p class="text-[#1a1208]/60 dark:text-[#faf8f5]/60 text-sm transition-colors">Gérez votre catalogue de produits.</p>
      </div>
      <NuxtLink 
        to="/admin/produits/nouveau"
        class="bg-[#1a1208] dark:bg-[#faf8f5] text-white dark:text-[#1a1208] px-6 py-3 text-[10px] uppercase tracking-widest font-bold hover:bg-[#9a6642] dark:hover:bg-[#dcbfa6] transition-colors duration-300 flex items-center gap-2 rounded-lg"
      >
        <Icon name="lucide:plus" class="w-4 h-4" /> Ajouter Produit
      </NuxtLink>
    </div>

    <!-- Stats -->
    <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
      <div class="bg-white dark:bg-[#1a1410] border-l-4 border-[#9a6642] rounded-lg p-4 shadow-sm">
        <p class="text-[#1a1208]/60 dark:text-[#faf8f5]/60 text-sm">Total Produits</p>
        <p class="text-2xl font-bold text-[#9a6642]">{{ totalProducts }}</p>
      </div>
      <div class="bg-white dark:bg-[#1a1410] border-l-4 border-orange-500 rounded-lg p-4 shadow-sm">
        <p class="text-[#1a1208]/60 dark:text-[#faf8f5]/60 text-sm">Stock Faible</p>
        <p class="text-2xl font-bold text-orange-500">{{ lowStock }}</p>
      </div>
    </div>

    <!-- Content -->
    <div class="bg-white dark:bg-[#1a1410] border border-[#e8ddd4] dark:border-[#9a6642]/20 rounded-xl shadow-sm overflow-hidden transition-colors">
      <div class="p-6 border-b border-[#e8ddd4] dark:border-[#9a6642]/20 flex flex-col sm:flex-row sm:justify-between sm:items-center bg-[#faf8f5] dark:bg-[#0a0a0a] transition-colors gap-4">
        <h2 class="text-lg font-serif font-bold text-[#1a1208] dark:text-[#faf8f5] italic">Tous les produits</h2>
        <div class="flex gap-2">
          <input v-model="search" type="text" placeholder="Rechercher..." class="px-4 py-2 border border-[#e8ddd4] dark:border-[#9a6642]/20 bg-white dark:bg-[#1a1410] text-sm focus:outline-none focus:border-[#9a6642] dark:focus:border-[#9a6642] text-[#1a1208] dark:text-[#faf8f5] transition-colors" />
        </div>
      </div>
      
      <!-- Table using Vue3Datatable -->
      <div class="p-4">
        <vue3-datatable
          :rows="produitStore.produits"
          :columns="cols"
          :loading="produitStore.loading"
          :search="search"
          :sortable="true"
          class="alt-pagination"
        >
          <!-- Custom template for Name -->
          <template #name="data">
            <div class="flex items-center gap-3">
              <div v-if="data.value.image" class="w-10 h-10 rounded overflow-hidden flex-shrink-0 bg-gray-100">
                <img :src="data.value.image" class="w-full h-full object-cover" />
              </div>
              <div class="flex flex-col">
                <span class="font-bold">{{ data.value.name }}</span>
                <span v-if="data.value.brand" class="text-[10px] text-[#1a1208]/50 dark:text-[#faf8f5]/50">{{ data.value.brand }}</span>
              </div>
            </div>
          </template>

          <!-- Custom template for SKU -->
          <template #sku="data">
            <span class="text-xs text-[#1a1208]/60 dark:text-[#faf8f5]/60">{{ data.value.sku || 'N/A' }}</span>
          </template>

          <!-- Custom template for Price -->
          <template #price="data">
            <span class="text-[#9a6642] font-bold">{{ data.value.price }} FCFA</span>
          </template>
          
          <!-- Custom template for Stock -->
          <template #stock="data">
            <span :class="['px-2 py-1 rounded text-xs font-semibold', data.value.stock > 10 ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800']">
              {{ data.value.stock }}
            </span>
          </template>

          <!-- Custom template for Status -->
          <template #status="data">
            <span :class="['px-2 py-1 rounded text-[10px] uppercase tracking-wider font-bold', 
              data.value.status === 'actif' ? 'bg-green-100 text-green-800' : 
              data.value.status === 'rupture' ? 'bg-red-100 text-red-800' : 
              'bg-gray-100 text-gray-800'
            ]">
              {{ data.value.status || 'Actif' }}
            </span>
          </template>

          <!-- Custom template for Actions -->
          <template #actions="data">
            <div class="flex justify-end gap-3">
              <NuxtLink :to="`/admin/produits/${data.value.id}`" class="text-[#1a1208]/40 dark:text-[#faf8f5]/40 hover:text-[#9a6642] dark:hover:text-[#9a6642] transition-colors" title="Modifier">
                <Icon name="lucide:edit" class="w-4 h-4" />
              </NuxtLink>
              <button @click="deleteProduct(data.value.id)" class="text-[#1a1208]/40 dark:text-[#faf8f5]/40 hover:text-red-600 dark:hover:text-red-400 transition-colors" title="Supprimer">
                <Icon name="lucide:trash-2" class="w-4 h-4" />
              </button>
            </div>
          </template>
        </vue3-datatable>
      </div>
    </div>

    <!-- Modal removed since we use dedicated pages now -->
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue';
import { useProduitStore } from '~/stores/produit';
import { useCategorieProduitStore } from '~/stores/categorieProduit';
import Vue3Datatable from '@bhplugin/vue3-datatable';
import '@bhplugin/vue3-datatable/dist/style.css';
import Swal from 'sweetalert2';

definePageMeta({
  layout: 'dashboard'
})

const produitStore = useProduitStore();
const categorieStore = useCategorieProduitStore();

const search = ref('');

const cols = [
  { field: 'name', title: 'Produit' },
  { field: 'sku', title: 'SKU' },
  { field: 'category', title: 'Catégorie' },
  { field: 'price', title: 'Prix' },
  { field: 'stock', title: 'Stock' },
  { field: 'status', title: 'Statut' },
  { field: 'actions', title: 'Actions', sort: false, headerClass: 'justify-end' },
];

onMounted(async () => {
  await Promise.all([
    produitStore.fetchProduits(),
    categorieStore.fetchCategories()
  ]);
});

const categories = computed(() => {
  return categorieStore.categories.map(c => c.name || c);
});

const totalProducts = computed(() => produitStore.produits.length);
const lowStock = computed(() => produitStore.produits.filter(p => p.stock <= 10).length);

const deleteProduct = async (id) => {
  const result = await Swal.fire({
    title: 'Êtes-vous sûr ?',
    text: "Vous ne pourrez pas revenir en arrière !",
    icon: 'warning',
    showCancelButton: true,
    confirmButtonColor: '#9a6642',
    cancelButtonColor: '#1a1208',
    confirmButtonText: 'Oui, supprimer',
    cancelButtonText: 'Annuler',
    background: '#faf8f5',
    color: '#1a1208'
  });

  if (result.isConfirmed) {
    try {
      await produitStore.deleteProduit(id);
      Swal.fire({
        title: 'Supprimé !',
        text: 'Le produit a été supprimé avec succès.',
        icon: 'success',
        confirmButtonColor: '#9a6642',
        background: '#faf8f5',
        color: '#1a1208'
      });
    } catch(e) {
      produitStore.produits = produitStore.produits.filter(p => p.id !== id);
    }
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
.fade-enter-active, .fade-leave-active {
  transition: opacity 0.3s;
}
.fade-enter-from, .fade-leave-to {
  opacity: 0;
}
</style>

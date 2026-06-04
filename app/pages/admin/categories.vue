<template>
  <div class="space-y-8 font-montserrat">
    <!-- Header -->
    <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
      <div>
        <h1 class="text-4xl font-serif font-bold text-[#1a1208] dark:text-[#faf8f5] mb-2 italic transition-colors">Catégories Clients</h1>
        <p class="text-[#1a1208]/60 dark:text-[#faf8f5]/60 text-sm transition-colors">Gérez les statuts et avantages de vos clients.</p>
      </div>
      <button class="bg-[#1a1208] dark:bg-[#faf8f5] text-white dark:text-[#1a1208] px-6 py-3 text-[10px] uppercase tracking-widest font-bold hover:bg-[#9a6642] dark:hover:bg-[#dcbfa6] transition-colors duration-300 flex items-center gap-2">
        <Icon name="lucide:plus" class="w-4 h-4" /> Nouvelle Catégorie
      </button>
    </div>

    <!-- Content -->
    <div class="bg-white dark:bg-[#1a1410] border border-[#e8ddd4] dark:border-[#9a6642]/20 rounded-xl shadow-sm overflow-hidden transition-colors">
      <div class="p-6 border-b border-[#e8ddd4] dark:border-[#9a6642]/20 flex flex-col sm:flex-row sm:justify-between sm:items-center bg-[#faf8f5] dark:bg-[#0a0a0a] transition-colors gap-4">
        <h2 class="text-lg font-serif font-bold text-[#1a1208] dark:text-[#faf8f5] italic">Toutes les catégories</h2>
        <div class="flex gap-2">
          <input v-model="search" type="text" placeholder="Rechercher une catégorie..." class="px-4 py-2 border border-[#e8ddd4] dark:border-[#9a6642]/20 bg-white dark:bg-[#1a1410] text-sm focus:outline-none focus:border-[#9a6642] dark:focus:border-[#9a6642] text-[#1a1208] dark:text-[#faf8f5] placeholder:text-[#1a1208]/40 dark:placeholder:text-[#faf8f5]/40 transition-colors" />
        </div>
      </div>
      
      <!-- Table using Vue3Datatable -->
      <div class="p-4">
        <vue3-datatable
          :rows="categoryStore.categories"
          :columns="cols"
          :loading="categoryStore.loading"
          :search="search"
          :sortable="true"
          class="alt-pagination"
        >
          <!-- Custom template for Name -->
          <template #name="data">
            <span class="font-bold">{{ data.value.name }}</span>
          </template>

          <!-- Custom template for Discount -->
          <template #discount_percentage="data">
            <span class="text-[#9a6642] font-bold">{{ data.value.discount_percentage }}%</span>
          </template>
          
          <!-- Custom template for Status -->
          <template #is_active="data">
            <span :class="data.value.is_active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'" class="px-3 py-1 rounded-full text-xs font-medium">
              {{ data.value.is_active ? 'Actif' : 'Inactif' }}
            </span>
          </template>

          <!-- Custom template for Actions -->
          <template #actions="data">
            <div class="flex justify-end gap-3">
              <button class="text-[#1a1208]/40 dark:text-[#faf8f5]/40 hover:text-[#9a6642] dark:hover:text-[#9a6642] transition-colors" title="Modifier">
                <Icon name="lucide:edit" class="w-4 h-4" />
              </button>
              <button @click="deleteCategory(data.value.id)" class="text-[#1a1208]/40 dark:text-[#faf8f5]/40 hover:text-red-600 dark:hover:text-red-400 transition-colors" title="Supprimer">
                <Icon name="lucide:trash-2" class="w-4 h-4" />
              </button>
            </div>
          </template>
        </vue3-datatable>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useCategoryStore } from '~/stores/category';
import Vue3Datatable from '@bhplugin/vue3-datatable';
import '@bhplugin/vue3-datatable/dist/style.css';

definePageMeta({
  layout: 'dashboard'
})

const categoryStore = useCategoryStore();
const search = ref('');

const cols = [
  { field: 'name', title: 'Nom' },
  { field: 'description', title: 'Description' },
  { field: 'discount_percentage', title: 'Réduction' },
  { field: 'is_active', title: 'Statut' },
  { field: 'actions', title: 'Actions', sort: false, headerClass: 'justify-end' },
];

onMounted(() => {
  categoryStore.fetchCategories();
});

const deleteCategory = async (id) => {
  if (confirm('Êtes-vous sûr de vouloir supprimer cette catégorie ?')) {
    await categoryStore.deleteCategory(id);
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

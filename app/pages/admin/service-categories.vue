<template>
  <div class="space-y-8 font-montserrat">
    <!-- Header -->
    <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
      <div>
        <h1 class="text-4xl font-serif font-bold text-[#1a1208] dark:text-[#faf8f5] mb-2 italic transition-colors">Catégories de Services</h1>
        <p class="text-[#1a1208]/60 dark:text-[#faf8f5]/60 text-sm transition-colors">Gérez les catégories de prestations affichées sur le site.</p>
      </div>
      <button @click="openCreateModal" class="bg-[#1a1208] dark:bg-[#faf8f5] text-white dark:text-[#1a1208] px-6 py-3 text-[10px] uppercase tracking-widest font-bold hover:bg-[#9a6642] dark:hover:bg-[#dcbfa6] transition-colors duration-300 flex items-center gap-2">
        <Icon name="lucide:plus" class="w-4 h-4" /> Nouvelle Catégorie
      </button>
    </div>

    <!-- Content -->
    <div class="bg-white dark:bg-[#1a1410] border border-[#e8ddd4] dark:border-[#9a6642]/20 rounded-xl shadow-sm overflow-hidden transition-colors">
      <div class="p-6 border-b border-[#e8ddd4] dark:border-[#9a6642]/20 flex flex-col sm:flex-row sm:justify-between sm:items-center bg-[#faf8f5] dark:bg-[#0a0a0a] transition-colors gap-4">
        <h2 class="text-lg font-serif font-bold text-[#1a1208] dark:text-[#faf8f5] italic">Toutes les catégories</h2>
        <div class="flex gap-2">
          <input v-model="search" type="text" placeholder="Rechercher..." class="px-4 py-2 border border-[#e8ddd4] dark:border-[#9a6642]/20 bg-white dark:bg-[#1a1410] text-sm focus:outline-none focus:border-[#9a6642] dark:focus:border-[#9a6642] text-[#1a1208] dark:text-[#faf8f5] transition-colors" />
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

          <template #subtitle="data">
            <span class="text-[#1a1208]/60 dark:text-[#faf8f5]/60 italic">{{ data.value.subtitle }}</span>
          </template>

          <!-- Custom template for Order -->
          <template #order_index="data">
            <div class="flex items-center gap-3">
              <span class="font-bold w-4 text-center">{{ data.value.order_index }}</span>
              <div class="flex flex-col">
                <button @click="moveUp(data.value)" :disabled="isFirst(data.value)" class="text-[#1a1208]/40 dark:text-[#faf8f5]/40 hover:text-[#9a6642] dark:hover:text-[#9a6642] disabled:opacity-20 disabled:hover:text-[#1a1208]/40 dark:disabled:hover:text-[#faf8f5]/40 transition-colors">
                  <Icon name="lucide:chevron-up" class="w-4 h-4" />
                </button>
                <button @click="moveDown(data.value)" :disabled="isLast(data.value)" class="text-[#1a1208]/40 dark:text-[#faf8f5]/40 hover:text-[#9a6642] dark:hover:text-[#9a6642] disabled:opacity-20 disabled:hover:text-[#1a1208]/40 dark:disabled:hover:text-[#faf8f5]/40 transition-colors">
                  <Icon name="lucide:chevron-down" class="w-4 h-4" />
                </button>
              </div>
            </div>
          </template>

          <!-- Custom template for Actions -->
          <template #actions="data">
            <div class="flex justify-end gap-3">
              <button @click="openEditModal(data.value)" class="text-[#1a1208]/40 dark:text-[#faf8f5]/40 hover:text-[#9a6642] dark:hover:text-[#9a6642] transition-colors" title="Modifier">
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

    <!-- Modal Formulaire -->
    <div v-if="isModalOpen" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1a1208]/80 backdrop-blur-sm transition-all duration-500" @click="closeModal">
      <div class="bg-white dark:bg-[#1a1410] rounded-xl shadow-2xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in duration-300" @click.stop>
        <div class="p-6 border-b border-[#e8ddd4] dark:border-[#9a6642]/20 flex justify-between items-center bg-[#faf8f5] dark:bg-[#0a0a0a]">
          <div>
            <h3 class="text-2xl font-serif font-bold text-[#1a1208] dark:text-[#faf8f5] italic">{{ editMode ? 'Modifier la catégorie' : 'Nouvelle Catégorie' }}</h3>
          </div>
          <button @click="closeModal" class="text-[#1a1208]/40 dark:text-[#faf8f5]/40 hover:text-[#1a1208] dark:hover:text-[#faf8f5] transition-colors">
            <Icon name="lucide:x" class="w-6 h-6" />
          </button>
        </div>

        <form @submit.prevent="submitForm" class="p-6 space-y-6">
          <div>
            <label class="block text-[10px] uppercase tracking-widest font-bold text-[#1a1208]/60 dark:text-[#faf8f5]/60 mb-2">Nom de la catégorie *</label>
            <input v-model="form.name" type="text" required class="w-full px-4 py-3 bg-[#faf8f5] dark:bg-[#0a0a0a] border border-[#e8ddd4] dark:border-[#9a6642]/20 rounded-lg focus:outline-none focus:border-[#9a6642] text-[#1a1208] dark:text-[#faf8f5]" placeholder="ex: Coiffure & Coupe" />
          </div>
          
          <div>
            <label class="block text-[10px] uppercase tracking-widest font-bold text-[#1a1208]/60 dark:text-[#faf8f5]/60 mb-2">Sous-titre *</label>
            <input v-model="form.subtitle" type="text" class="w-full px-4 py-3 bg-[#faf8f5] dark:bg-[#0a0a0a] border border-[#e8ddd4] dark:border-[#9a6642]/20 rounded-lg focus:outline-none focus:border-[#9a6642] text-[#1a1208] dark:text-[#faf8f5]" placeholder="ex: Précision & Style" />
          </div>



          <div class="flex items-center gap-2 pt-2">
            <input v-model="form.is_active" type="checkbox" id="is_active" class="w-4 h-4 accent-[#9a6642]" />
            <label for="is_active" class="text-sm text-[#1a1208] dark:text-[#faf8f5]">Catégorie active</label>
          </div>

          <div class="pt-6 border-t border-[#e8ddd4] dark:border-[#9a6642]/20 flex justify-end gap-4">
            <button type="button" @click="closeModal" class="px-6 py-3 border border-[#1a1208] dark:border-[#faf8f5] text-[#1a1208] dark:text-[#faf8f5] text-[10px] uppercase tracking-widest font-bold hover:bg-[#1a1208] hover:text-white dark:hover:bg-[#faf8f5] dark:hover:text-[#1a1208] transition-colors duration-300">
              Annuler
            </button>
            <button type="submit" :disabled="isSubmitting" class="px-6 py-3 bg-[#1a1208] dark:bg-[#faf8f5] text-white dark:text-[#1a1208] text-[10px] uppercase tracking-widest font-bold hover:bg-[#9a6642] dark:hover:bg-[#dcbfa6] transition-colors duration-300 flex items-center gap-2">
              <Icon v-if="isSubmitting" name="lucide:loader-2" class="w-4 h-4 animate-spin" />
              {{ editMode ? 'Enregistrer' : 'Créer' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, reactive } from 'vue';
import { useServiceCategoryStore } from '~/stores/serviceCategory';
import Vue3Datatable from '@bhplugin/vue3-datatable';
import '@bhplugin/vue3-datatable/dist/style.css';
import Swal from 'sweetalert2';

definePageMeta({
  layout: 'dashboard'
})

const categoryStore = useServiceCategoryStore();
const search = ref('');

const isModalOpen = ref(false);
const editMode = ref(false);
const isSubmitting = ref(false);
const currentId = ref(null);

const form = reactive({
  name: '',
  subtitle: '',
  order_index: 0,
  is_active: true
});

const cols = [
  { field: 'name', title: 'Catégorie' },
  { field: 'subtitle', title: 'Sous-titre' },
  { field: 'order_index', title: 'Ordre' },
  { field: 'actions', title: 'Actions', sort: false, headerClass: 'justify-end' },
];

onMounted(() => {
  categoryStore.fetchCategories();
});

const openCreateModal = () => {
  editMode.value = false;
  currentId.value = null;
  form.name = '';
  form.subtitle = '';
  const maxOrder = categoryStore.categories.reduce((max, cat) => Math.max(max, cat.order_index || 0), -1);
  form.order_index = maxOrder + 1;
  form.is_active = true;
  isModalOpen.value = true;
};

const openEditModal = (item) => {
  editMode.value = true;
  currentId.value = item.id;
  form.name = item.name;
  form.subtitle = item.subtitle || '';
  form.order_index = item.order_index || 0;
  form.is_active = item.is_active !== false;
  isModalOpen.value = true;
};

const closeModal = () => {
  isModalOpen.value = false;
};

const submitForm = async () => {
  isSubmitting.value = true;
  try {
    if (editMode.value) {
      await categoryStore.updateCategory(currentId.value, form);
    } else {
      await categoryStore.createCategory(form);
    }
    closeModal();
    if (import.meta.client) {
      const toastr = (await import('toastr')).default;
      toastr.success(`La catégorie a été ${editMode.value ? 'modifiée' : 'créée'}.`, 'Succès');
    }
  } catch (error) {
    if (import.meta.client) {
      const toastr = (await import('toastr')).default;
      toastr.error('Une erreur est survenue.', 'Erreur');
    }
  } finally {
    isSubmitting.value = false;
  }
};

const deleteCategory = async (id) => {
  const result = await Swal.fire({
    title: 'Êtes-vous sûr ?',
    text: "Cette action est irréversible !",
    icon: 'warning',
    showCancelButton: true,
    confirmButtonColor: '#1a1208',
    cancelButtonColor: '#d33',
    confirmButtonText: 'Oui, supprimer !',
    cancelButtonText: 'Annuler'
  });

  if (result.isConfirmed) {
    try {
      await categoryStore.deleteCategory(id);
      if (import.meta.client) {
        const toastr = (await import('toastr')).default;
        toastr.success('La catégorie a été supprimée.', 'Succès');
      }
    } catch (e) {
      if (import.meta.client) {
        const toastr = (await import('toastr')).default;
        toastr.error('Erreur lors de la suppression', 'Erreur');
      }
    }
  }
};

const isFirst = (item) => {
  const sorted = [...categoryStore.categories].sort((a, b) => a.order_index - b.order_index);
  return sorted.length > 0 && sorted[0].id === item.id;
};

const isLast = (item) => {
  const sorted = [...categoryStore.categories].sort((a, b) => a.order_index - b.order_index);
  return sorted.length > 0 && sorted[sorted.length - 1].id === item.id;
};

const reorder = async (fromIndex, toIndex) => {
  const sorted = [...categoryStore.categories].sort((a, b) => a.order_index - b.order_index);
  const item = sorted.splice(fromIndex, 1)[0];
  sorted.splice(toIndex, 0, item);
  
  // Re-index all to be sequential
  try {
    const promises = sorted.map((cat, index) => {
      if (cat.order_index !== index) {
        cat.order_index = index;
        return categoryStore.updateCategory(cat.id, { ...cat, order_index: index });
      }
      return Promise.resolve();
    });
    await Promise.all(promises);
    await categoryStore.fetchCategories();
  } catch (error) {
    if (import.meta.client) {
      const toastr = (await import('toastr')).default;
      toastr.error('Erreur lors de la réorganisation', 'Erreur');
    }
  }
};

const moveUp = (item) => {
  const sorted = [...categoryStore.categories].sort((a, b) => a.order_index - b.order_index);
  const index = sorted.findIndex(c => c.id === item.id);
  if (index > 0) reorder(index, index - 1);
};

const moveDown = (item) => {
  const sorted = [...categoryStore.categories].sort((a, b) => a.order_index - b.order_index);
  const index = sorted.findIndex(c => c.id === item.id);
  if (index !== -1 && index < sorted.length - 1) reorder(index, index + 1);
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

<template>
  <div class="space-y-8 font-montserrat">
    <!-- Header -->
    <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
      <div>
        <h1 class="text-4xl font-serif font-bold text-[#1a1208] dark:text-[#faf8f5] mb-2 italic transition-colors">Services</h1>
        <p class="text-[#1a1208]/60 dark:text-[#faf8f5]/60 text-sm transition-colors">Catalogue des prestations.</p>
      </div>
      <button @click="openCreateModal" class="bg-[#1a1208] dark:bg-[#faf8f5] text-white dark:text-[#1a1208] px-6 py-3 text-[10px] uppercase tracking-widest font-bold hover:bg-[#9a6642] dark:hover:bg-[#dcbfa6] transition-colors duration-300 flex items-center gap-2">
        <Icon name="lucide:plus" class="w-4 h-4" /> Nouveau Service
      </button>
    </div>

    <!-- Content -->
    <div class="bg-white dark:bg-[#1a1410] border border-[#e8ddd4] dark:border-[#9a6642]/20 rounded-xl shadow-sm overflow-hidden transition-colors">
      <div class="p-6 border-b border-[#e8ddd4] dark:border-[#9a6642]/20 flex flex-col sm:flex-row sm:justify-between sm:items-center bg-[#faf8f5] dark:bg-[#0a0a0a] transition-colors gap-4">
        <h2 class="text-lg font-serif font-bold text-[#1a1208] dark:text-[#faf8f5] italic">Toutes les prestations</h2>
        <div class="flex gap-2">
          <input v-model="search" type="text" placeholder="Rechercher..." class="px-4 py-2 border border-[#e8ddd4] dark:border-[#9a6642]/20 bg-white dark:bg-[#1a1410] text-sm focus:outline-none focus:border-[#9a6642] dark:focus:border-[#9a6642] text-[#1a1208] dark:text-[#faf8f5] transition-colors" />
        </div>
      </div>
      
      <!-- Table using Vue3Datatable -->
      <div class="p-4">
        <vue3-datatable
          :rows="serviceStore.services"
          :columns="cols"
          :loading="serviceStore.loading"
          :search="search"
          :sortable="true"
          class="alt-pagination"
        >
          <!-- Custom template for Name -->
          <template #name="data">
            <span class="font-bold">{{ data.value.name }}</span>
          </template>

          <!-- Custom template for Price -->
          <template #price="data">
            <span class="text-[#9a6642] font-bold">{{ data.value.price }} FCFA</span>
          </template>
          
          <!-- Custom template for Duration -->
          <template #duration_minutes="data">
            <span class="text-[#1a1208]/60 dark:text-[#faf8f5]/60">{{ data.value.duration_minutes }} min</span>
          </template>

          <!-- Custom template for Actions -->
          <template #actions="data">
            <div class="flex justify-end gap-3">
              <button @click="openEditModal(data.value)" class="text-[#1a1208]/40 dark:text-[#faf8f5]/40 hover:text-[#9a6642] dark:hover:text-[#9a6642] transition-colors" title="Modifier">
                <Icon name="lucide:edit" class="w-4 h-4" />
              </button>
              <button @click="deleteService(data.value.id)" class="text-[#1a1208]/40 dark:text-[#faf8f5]/40 hover:text-red-600 dark:hover:text-red-400 transition-colors" title="Supprimer">
                <Icon name="lucide:trash-2" class="w-4 h-4" />
              </button>
            </div>
          </template>
        </vue3-datatable>
      </div>
    </div>

    <!-- Modal Formulaire -->
    <div v-if="isModalOpen" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1a1208]/80 backdrop-blur-sm transition-all duration-500">
      <div class="bg-white dark:bg-[#1a1410] rounded-xl shadow-2xl w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in duration-300">
        <div class="p-6 md:p-8 border-b border-[#e8ddd4] dark:border-[#9a6642]/20 flex justify-between items-center bg-[#faf8f5] dark:bg-[#0a0a0a]">
          <div>
            <h3 class="text-2xl font-serif font-bold text-[#1a1208] dark:text-[#faf8f5] italic">{{ editMode ? 'Modifier la prestation' : 'Nouvelle Prestation' }}</h3>
            <p class="text-[10px] uppercase tracking-widest text-[#1a1208]/60 dark:text-[#faf8f5]/60 mt-1 font-bold">Catalogue complet</p>
          </div>
          <button @click="closeModal" class="text-[#1a1208]/40 dark:text-[#faf8f5]/40 hover:text-[#1a1208] dark:hover:text-[#faf8f5] transition-colors">
            <Icon name="lucide:x" class="w-6 h-6" />
          </button>
        </div>

        <form @submit.prevent="submitForm" class="p-6 md:p-8 space-y-6">
          <!-- Nom & Prix -->
          <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label class="block text-[10px] uppercase tracking-widest font-bold text-[#1a1208]/60 dark:text-[#faf8f5]/60 mb-2">Nom de la prestation *</label>
              <input v-model="form.name" type="text" required class="w-full px-4 py-3 bg-[#faf8f5] dark:bg-[#0a0a0a] border border-[#e8ddd4] dark:border-[#9a6642]/20 rounded-lg focus:outline-none focus:border-[#9a6642] text-[#1a1208] dark:text-[#faf8f5]" placeholder="ex: Coupe Signature" />
            </div>
            <div>
              <label class="block text-[10px] uppercase tracking-widest font-bold text-[#1a1208]/60 dark:text-[#faf8f5]/60 mb-2">Prix (FCFA) *</label>
              <input v-model="form.price" type="number" required min="0" class="w-full px-4 py-3 bg-[#faf8f5] dark:bg-[#0a0a0a] border border-[#e8ddd4] dark:border-[#9a6642]/20 rounded-lg focus:outline-none focus:border-[#9a6642] text-[#1a1208] dark:text-[#faf8f5]" placeholder="15000" />
            </div>
          </div>

          <!-- Catégorie (Dynamic Select) -->
          <div class="grid grid-cols-1 gap-6">
            <div>
              <label class="block text-[10px] uppercase tracking-widest font-bold text-[#1a1208]/60 dark:text-[#faf8f5]/60 mb-2">Catégorie</label>
              <Select
                v-model="selectedCategory"
                :options="categoryStore.categories"
                filter
                placeholder="Sélectionnez une catégorie..."
                class="w-full"
                @change="onCategoryChange"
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
                  <div class="flex flex-col">
                    <span class="font-bold">{{ slotProps.option.name }}</span>
                    <span class="text-xs opacity-60">{{ slotProps.option.subtitle }}</span>
                  </div>
                </template>
              </Select>
            </div>
          </div>

          <!-- Durée & Description -->
          <div class="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div class="md:col-span-1">
              <label class="block text-[10px] uppercase tracking-widest font-bold text-[#1a1208]/60 dark:text-[#faf8f5]/60 mb-2">Durée (min) *</label>
              <input v-model="form.duration_minutes" type="number" required min="1" class="w-full px-4 py-3 bg-[#faf8f5] dark:bg-[#0a0a0a] border border-[#e8ddd4] dark:border-[#9a6642]/20 rounded-lg focus:outline-none focus:border-[#9a6642] text-[#1a1208] dark:text-[#faf8f5]" placeholder="45" />
            </div>
            <div class="md:col-span-3">
              <label class="block text-[10px] uppercase tracking-widest font-bold text-[#1a1208]/60 dark:text-[#faf8f5]/60 mb-2">Description pour le site</label>
              <textarea v-model="form.description" rows="2" class="w-full px-4 py-3 bg-[#faf8f5] dark:bg-[#0a0a0a] border border-[#e8ddd4] dark:border-[#9a6642]/20 rounded-lg focus:outline-none focus:border-[#9a6642] text-[#1a1208] dark:text-[#faf8f5] resize-none" placeholder="Description affichée sur la page publique..."></textarea>
            </div>
          </div>

          <div class="flex items-center gap-2 pt-4">
            <input v-model="form.is_active" type="checkbox" id="is_active" class="w-4 h-4 accent-[#9a6642]" />
            <label for="is_active" class="text-sm text-[#1a1208] dark:text-[#faf8f5]">Prestation active (visible par les clients)</label>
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
import { useServiceStore } from '~/stores/service';
import { useServiceCategoryStore } from '~/stores/serviceCategory';
import Vue3Datatable from '@bhplugin/vue3-datatable';
import '@bhplugin/vue3-datatable/dist/style.css';
import Swal from 'sweetalert2';

definePageMeta({
  layout: 'dashboard'
})

const serviceStore = useServiceStore();
const categoryStore = useServiceCategoryStore();
const search = ref('');

const isModalOpen = ref(false);
const editMode = ref(false);
const isSubmitting = ref(false);
const currentId = ref(null);
const selectedCategory = ref('');

const form = reactive({
  name: '',
  price: '',
  duration_minutes: '',
  description: '',
  category_name: '',
  category_subtitle: '',
  is_active: true
});

const cols = [
  { field: 'name', title: 'Prestation' },
  { field: 'category_name', title: 'Catégorie' },
  { field: 'price', title: 'Prix' },
  { field: 'duration_minutes', title: 'Durée' },
  { field: 'actions', title: 'Actions', sort: false, headerClass: 'justify-end' },
];

onMounted(() => {
  serviceStore.fetchServices();
  categoryStore.fetchCategories();
});

const onCategoryChange = () => {
  if (selectedCategory.value) {
    form.category_name = selectedCategory.value.name;
    form.category_subtitle = selectedCategory.value.subtitle;
  }
};

const openCreateModal = () => {
  editMode.value = false;
  currentId.value = null;
  form.name = '';
  form.price = '';
  form.duration_minutes = '';
  form.description = '';
  form.category_name = '';
  form.category_subtitle = '';
  form.is_active = true;
  selectedCategory.value = '';
  isModalOpen.value = true;
};

const openEditModal = (item) => {
  editMode.value = true;
  currentId.value = item.id;
  form.name = item.name;
  form.price = item.price;
  form.duration_minutes = item.duration_minutes;
  form.description = item.description || '';
  form.category_name = item.category_name || '';
  form.category_subtitle = item.category_subtitle || '';
  form.is_active = item.is_active !== false;
  
  // Find matching category
  const matchingCat = categoryStore.categories.find(c => c.name === item.category_name);
  if (matchingCat) {
    selectedCategory.value = matchingCat;
  } else {
    selectedCategory.value = '';
  }
  
  isModalOpen.value = true;
};

const closeModal = () => {
  isModalOpen.value = false;
};

const submitForm = async () => {
  isSubmitting.value = true;
  try {
    if (editMode.value) {
      await serviceStore.updateService(currentId.value, form);
    } else {
      await serviceStore.createService(form);
    }
    closeModal();
    if (import.meta.client) {
      const toastr = (await import('toastr')).default;
      toastr.success(`La prestation a été ${editMode.value ? 'modifiée' : 'créée'}.`, 'Succès');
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

const deleteService = async (id) => {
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
      await serviceStore.deleteService(id);
      Swal.fire(
        'Supprimé !',
        'La prestation a été supprimée.',
        'success'
      );
    } catch (e) {
      if (import.meta.client) {
        const toastr = (await import('toastr')).default;
        toastr.error('Erreur lors de la suppression', 'Erreur');
      }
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
</style>

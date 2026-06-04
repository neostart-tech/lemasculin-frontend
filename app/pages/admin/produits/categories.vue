<template>
  <div class="space-y-8 font-montserrat">
    <!-- Header -->
    <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
      <div>
        <h1 class="text-4xl font-serif font-bold text-[#1a1208] dark:text-[#faf8f5] mb-2 italic transition-colors">Catégories de Produits</h1>
        <p class="text-[#1a1208]/60 dark:text-[#faf8f5]/60 text-sm transition-colors">Gérez les familles de produits de votre catalogue.</p>
      </div>
      <button @click="openAddModal" class="bg-[#1a1208] dark:bg-[#faf8f5] text-white dark:text-[#1a1208] px-6 py-3 text-[10px] uppercase tracking-widest font-bold hover:bg-[#9a6642] dark:hover:bg-[#dcbfa6] transition-colors duration-300 flex items-center gap-2 rounded-lg">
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
          :rows="categorieStore.categories"
          :columns="cols"
          :loading="categorieStore.loading"
          :search="search"
          :sortable="true"
          class="alt-pagination"
        >
          <!-- Custom template for Name -->
          <template #name="data">
            <span class="font-bold text-[#9a6642] uppercase tracking-wider text-xs">{{ data.value.name }}</span>
          </template>

          <template #description="data">
            <span class="text-sm text-[#1a1208]/70 dark:text-[#faf8f5]/70">{{ data.value.description || 'Aucune description' }}</span>
          </template>

          <!-- Custom template for Actions -->
          <template #actions="data">
            <div class="flex justify-end gap-3">
              <button @click="editCategory(data.value)" class="text-[#1a1208]/40 dark:text-[#faf8f5]/40 hover:text-[#9a6642] dark:hover:text-[#9a6642] transition-colors" title="Modifier">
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

    <!-- Modal with click-outside -->
    <Teleport to="body">
      <Transition name="fade">
        <div v-if="showModal" @click.self="showModal = false" class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div class="bg-white dark:bg-[#1a1410] rounded-xl shadow-lg w-full max-w-md flex flex-col">
            <div class="flex items-center justify-between p-6 border-b border-[#e8ddd4] dark:border-[#9a6642]/20">
              <h2 class="text-xl font-serif font-bold text-[#1a1208] dark:text-[#faf8f5] italic">{{ editingId ? 'Éditer la catégorie' : 'Nouvelle catégorie' }}</h2>
              <button @click="showModal = false" class="text-[#1a1208]/40 hover:text-[#9a6642] dark:text-[#faf8f5]/40 transition-colors">
                <Icon name="lucide:x" class="w-5 h-5" />
              </button>
            </div>
            
            <form @submit.prevent="saveCategory" class="p-6 space-y-5">
              <div>
                <label class="block text-sm font-bold text-[#1a1208] dark:text-[#faf8f5] mb-2 uppercase tracking-widest">Nom <span class="text-red-500">*</span></label>
                <input v-model="form.name" type="text" required class="w-full px-4 py-3 bg-[#faf8f5] dark:bg-[#0a0a0a] border border-[#e8ddd4] dark:border-[#9a6642]/20 rounded-lg focus:outline-none focus:border-[#9a6642] text-[#1a1208] dark:text-[#faf8f5] transition-colors" placeholder="Ex: Huiles à Barbe" />
              </div>

              <div>
                <label class="block text-sm font-bold text-[#1a1208] dark:text-[#faf8f5] mb-2 uppercase tracking-widest">Description</label>
                <textarea v-model="form.description" rows="3" class="w-full px-4 py-3 bg-[#faf8f5] dark:bg-[#0a0a0a] border border-[#e8ddd4] dark:border-[#9a6642]/20 rounded-lg focus:outline-none focus:border-[#9a6642] text-[#1a1208] dark:text-[#faf8f5] transition-colors" placeholder="Courte description de cette famille..."></textarea>
              </div>

              <div class="flex gap-3 pt-2">
                <button type="submit" :disabled="categorieStore.loading" class="flex-1 bg-[#1a1208] dark:bg-[#faf8f5] text-white dark:text-[#1a1208] py-3 text-[10px] uppercase tracking-widest font-bold hover:bg-[#9a6642] dark:hover:bg-[#dcbfa6] transition-colors duration-300 rounded-lg disabled:opacity-50 flex justify-center items-center">
                  <Icon v-if="categorieStore.loading" name="lucide:loader-2" class="w-4 h-4 animate-spin mr-2" />
                  {{ editingId ? 'Mettre à jour' : 'Créer' }}
                </button>
                <button type="button" @click="showModal = false" class="flex-1 border border-[#e8ddd4] dark:border-[#9a6642]/20 text-[#1a1208] dark:text-[#faf8f5] py-3 text-[10px] uppercase tracking-widest font-bold hover:bg-[#faf8f5] dark:hover:bg-[#1a1410] transition-colors duration-300 rounded-lg">
                  Annuler
                </button>
              </div>
            </form>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useCategorieProduitStore } from '~/stores/categorieProduit';
import Vue3Datatable from '@bhplugin/vue3-datatable';
import '@bhplugin/vue3-datatable/dist/style.css';
import Swal from 'sweetalert2';

definePageMeta({ layout: 'dashboard' })

const categorieStore = useCategorieProduitStore();
const search = ref('');
const showModal = ref(false);
const editingId = ref(null);

const form = ref({
  name: '',
  description: ''
});

const cols = [
  { field: 'name', title: 'Nom de la Catégorie' },
  { field: 'description', title: 'Description' },
  { field: 'actions', title: 'Actions', sort: false, headerClass: 'justify-end' },
];

onMounted(() => {
  categorieStore.fetchCategories();
});

const openAddModal = () => {
  editingId.value = null;
  form.value = { name: '', description: '' };
  showModal.value = true;
};

const editCategory = (cat) => {
  editingId.value = cat.id;
  form.value = { name: cat.name, description: cat.description || '' };
  showModal.value = true;
};

const saveCategory = async () => {
  try {
    await categorieStore.saveCategory(form.value, editingId.value);
    Swal.fire({
      icon: 'success',
      title: 'Enregistré !',
      text: 'La catégorie a été enregistrée.',
      confirmButtonColor: '#9a6642',
      timer: 1500,
      showConfirmButton: false
    });
    showModal.value = false;
  } catch (error) {
    Swal.fire({
      icon: 'error',
      title: 'Erreur',
      text: "Impossible d'enregistrer la catégorie.",
      confirmButtonColor: '#9a6642'
    });
  }
};

const deleteCategory = async (id) => {
  const result = await Swal.fire({
    title: 'Êtes-vous sûr ?',
    text: "Cette action est irréversible !",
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
      await categorieStore.deleteCategory(id);
      Swal.fire({
        title: 'Supprimée !',
        text: 'La catégorie a été supprimée avec succès.',
        icon: 'success',
        confirmButtonColor: '#9a6642',
        background: '#faf8f5',
        color: '#1a1208'
      });
    } catch(e) {
      Swal.fire('Erreur', 'Impossible de supprimer cette catégorie.', 'error');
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

<template>
  <div class="space-y-8 font-montserrat">
    <!-- Header -->
    <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
      <div>
        <h1 class="text-4xl font-serif font-bold text-[#1a1208] dark:text-[#faf8f5] mb-2 italic">Pages Statiques</h1>
        <p class="text-[#1a1208]/60 dark:text-[#faf8f5]/60 text-sm">Gérez le contenu des pages de votre site.</p>
      </div>
      <button @click="openCreateModal" class="bg-[#1a1208] dark:bg-[#faf8f5] text-white dark:text-[#1a1208] px-6 py-3 text-[10px] uppercase tracking-widest font-bold hover:bg-[#9a6642] dark:hover:bg-[#dcbfa6] transition-colors duration-300 flex items-center gap-2">
        <Icon name="lucide:file-plus" class="w-4 h-4" /> Créer une page
      </button>
    </div>

    <!-- Content Table -->
    <div class="bg-white dark:bg-[#1a1410] border border-[#e8ddd4] dark:border-[#9a6642]/20 rounded-xl shadow-sm overflow-hidden">
      <div class="p-6 border-b border-[#e8ddd4] dark:border-[#9a6642]/20 flex flex-col sm:flex-row sm:justify-between sm:items-center bg-[#faf8f5] dark:bg-[#0a0a0a]">
        <h2 class="text-lg font-serif font-bold text-[#1a1208] dark:text-[#faf8f5] italic">Liste des pages</h2>
        <div class="flex gap-2">
          <input v-model="search" type="text" placeholder="Rechercher..." class="px-4 py-2 border border-[#e8ddd4] dark:border-[#9a6642]/20 bg-white dark:bg-[#1a1410] text-sm focus:outline-none focus:border-[#9a6642] dark:focus:border-[#9a6642] text-[#1a1208] dark:text-[#faf8f5]" />
        </div>
      </div>
      
      <div class="p-4">
        <vue3-datatable
          :rows="pageStore.pages"
          :columns="cols"
          :loading="pageStore.loading"
          :search="search"
          :sortable="true"
          class="alt-pagination"
        >
          <template #title="data">
            <span class="font-bold text-[#1a1208] dark:text-[#faf8f5]">{{ data.value.title }}</span>
            <div class="text-[10px] text-[#1a1208]/50 dark:text-[#faf8f5]/50 mt-1">/{{ data.value.slug }}</div>
          </template>

          <template #is_active="data">
            <span :class="data.value.is_active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'" class="px-3 py-1 rounded-full text-[10px] uppercase font-bold tracking-wider">
              {{ data.value.is_active ? 'Actif' : 'Brouillon' }}
            </span>
          </template>

          <template #updated_at="data">
            <span class="text-xs text-[#1a1208]/70 dark:text-[#faf8f5]/70">
              {{ new Date(data.value.updated_at).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) }}
            </span>
          </template>

          <template #actions="data">
            <div class="flex justify-end gap-3">
              <button @click="openEditModal(data.value)" class="text-[#1a1208]/40 dark:text-[#faf8f5]/40 hover:text-[#9a6642] dark:hover:text-[#9a6642] transition-colors" title="Modifier">
                <Icon name="lucide:edit" class="w-4 h-4" />
              </button>
              <button @click="deletePage(data.value.id)" class="text-[#1a1208]/40 dark:text-[#faf8f5]/40 hover:text-red-600 dark:hover:text-red-400 transition-colors" title="Supprimer">
                <Icon name="lucide:trash-2" class="w-4 h-4" />
              </button>
            </div>
          </template>
        </vue3-datatable>
      </div>
    </div>

    <!-- Create/Edit Modal -->
    <div v-if="showModal" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" @click.self="closeModal">
      <div class="bg-white dark:bg-[#1a1410] rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto border border-[#e8ddd4] dark:border-[#9a6642]/20">
        <div class="p-6 border-b border-[#e8ddd4] dark:border-[#9a6642]/20 flex justify-between items-center bg-[#faf8f5] dark:bg-[#0a0a0a]">
          <h3 class="text-2xl font-serif font-bold text-[#1a1208] dark:text-[#faf8f5] italic">{{ editMode ? 'Modifier la page' : 'Nouvelle page' }}</h3>
          <button @click="closeModal" class="text-[#1a1208]/40 hover:text-[#1a1208] dark:text-[#faf8f5]/40 dark:hover:text-[#faf8f5] transition-colors">
            <Icon name="lucide:x" class="w-6 h-6" />
          </button>
        </div>
        
        <form @submit.prevent="submitForm" class="p-6 space-y-6">
          <div>
            <label class="block text-[10px] uppercase tracking-widest font-bold text-[#1a1208]/60 dark:text-[#faf8f5]/60 mb-2">Titre de la page</label>
            <input v-model="form.title" type="text" required class="w-full px-4 py-3 bg-[#faf8f5] dark:bg-[#0a0a0a] border border-[#e8ddd4] dark:border-[#9a6642]/20 rounded-lg focus:outline-none focus:border-[#9a6642] text-[#1a1208] dark:text-[#faf8f5]" placeholder="Ex: À propos de nous" />
          </div>

          <div>
            <label class="block text-[10px] uppercase tracking-widest font-bold text-[#1a1208]/60 dark:text-[#faf8f5]/60 mb-2">Contenu HTML</label>
            <textarea v-model="form.content" rows="10" required class="w-full px-4 py-3 bg-[#faf8f5] dark:bg-[#0a0a0a] border border-[#e8ddd4] dark:border-[#9a6642]/20 rounded-lg focus:outline-none focus:border-[#9a6642] text-[#1a1208] dark:text-[#faf8f5]" placeholder="<h1>Titre</h1><p>Votre texte ici...</p>"></textarea>
          </div>
          
          <div class="flex items-center gap-3">
            <input v-model="form.is_active" type="checkbox" id="isActive" class="w-4 h-4 text-[#9a6642] bg-[#faf8f5] border-[#e8ddd4] rounded focus:ring-[#9a6642]" />
            <label for="isActive" class="text-sm font-bold text-[#1a1208] dark:text-[#faf8f5]">Publier la page (Visible)</label>
          </div>

          <div class="pt-4 border-t border-[#e8ddd4] dark:border-[#9a6642]/20 flex justify-end gap-4">
            <button type="button" @click="closeModal" class="px-6 py-3 text-[10px] uppercase tracking-widest font-bold text-[#1a1208] dark:text-[#faf8f5] hover:bg-[#faf8f5] dark:hover:bg-[#0a0a0a] rounded-lg transition-colors">
              Annuler
            </button>
            <button type="submit" :disabled="isSubmitting" class="bg-[#1a1208] dark:bg-[#faf8f5] text-white dark:text-[#1a1208] px-6 py-3 text-[10px] uppercase tracking-widest font-bold hover:bg-[#9a6642] dark:hover:bg-[#dcbfa6] rounded-lg transition-colors disabled:opacity-50 flex items-center gap-2">
              <Icon v-if="isSubmitting" name="lucide:loader-2" class="w-4 h-4 animate-spin" />
              {{ editMode ? 'Mettre à jour' : 'Créer' }}
            </button>
          </div>
        </form>
      </div>
    </div>

  </div>
</template>

<script setup>
import { ref, onMounted, reactive } from 'vue';
import { useSitePageStore } from '~/stores/sitePage';
import Vue3Datatable from '@bhplugin/vue3-datatable';
import '@bhplugin/vue3-datatable/dist/style.css';
import Swal from 'sweetalert2';

definePageMeta({ layout: 'dashboard' });

const pageStore = useSitePageStore();
const search = ref('');

const cols = [
  { field: 'title', title: 'Titre' },
  { field: 'is_active', title: 'Statut' },
  { field: 'updated_at', title: 'Dernière modif.', type: 'date' },
  { field: 'actions', title: 'Actions', sort: false, headerClass: 'justify-end' },
];

onMounted(() => {
  pageStore.fetchPages();
});

// Modal State
const showModal = ref(false);
const editMode = ref(false);
const isSubmitting = ref(false);
const currentId = ref(null);

const form = reactive({
  title: '',
  content: '',
  is_active: true
});

const openCreateModal = () => {
  editMode.value = false;
  currentId.value = null;
  form.title = '';
  form.content = '';
  form.is_active = true;
  showModal.value = true;
};

const openEditModal = (page) => {
  editMode.value = true;
  currentId.value = page.id;
  form.title = page.title;
  form.content = page.content;
  form.is_active = page.is_active;
  showModal.value = true;
};

const closeModal = () => {
  showModal.value = false;
};

const submitForm = async () => {
  isSubmitting.value = true;
  try {
    if (editMode.value) {
      await pageStore.updatePage(currentId.value, form);
      if (import.meta.client) {
        const toastr = (await import('toastr')).default;
        toastr.success('La page a été mise à jour.', 'Succès');
      }
    } else {
      await pageStore.createPage(form);
      if (import.meta.client) {
        const toastr = (await import('toastr')).default;
        toastr.success('La page a été créée.', 'Succès');
      }
    }
    closeModal();
  } catch (error) {
    if (import.meta.client) {
      const toastr = (await import('toastr')).default;
      toastr.error('Une erreur est survenue.', 'Erreur');
    }
  } finally {
    isSubmitting.value = false;
  }
};

const deletePage = async (id) => {
  const result = await Swal.fire({
    title: 'Êtes-vous sûr ?',
    text: "Cette page sera supprimée définitivement.",
    icon: 'warning',
    showCancelButton: true,
    confirmButtonColor: '#d33',
    cancelButtonColor: '#3085d6',
    confirmButtonText: 'Oui, supprimer !',
    cancelButtonText: 'Annuler'
  });

  if (result.isConfirmed) {
    try {
      await pageStore.deletePage(id);
      if (import.meta.client) {
        const toastr = (await import('toastr')).default;
        toastr.success('La page a été supprimée.', 'Supprimé !');
      }
    } catch (error) {
      if (import.meta.client) {
        const toastr = (await import('toastr')).default;
        toastr.error('Impossible de supprimer la page.', 'Erreur');
      }
    }
  }
};
</script>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;1,300;1,600&family=Montserrat:wght@300;400;500;600;700&display=swap');
.font-serif { font-family: 'Cormorant Garamond', Georgia, serif; }
.font-montserrat { font-family: 'Montserrat', sans-serif; }
</style>

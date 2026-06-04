<template>
  <div class="space-y-8 font-montserrat">
    <!-- Header -->
    <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
      <div>
        <h1 class="text-4xl font-serif font-bold text-[#1a1208] dark:text-[#faf8f5] mb-2 italic">Témoignages</h1>
        <p class="text-[#1a1208]/60 dark:text-[#faf8f5]/60 text-sm">Gérez les avis de vos clients pour rassurer vos futurs visiteurs.</p>
      </div>
      <button @click="openCreateModal" class="bg-[#1a1208] dark:bg-[#faf8f5] text-white dark:text-[#1a1208] px-6 py-3 text-[10px] uppercase tracking-widest font-bold hover:bg-[#9a6642] dark:hover:bg-[#dcbfa6] transition-colors duration-300 flex items-center gap-2">
        <Icon name="lucide:message-square-plus" class="w-4 h-4" /> Ajouter un avis
      </button>
    </div>

    <!-- Content Table -->
    <div class="bg-white dark:bg-[#1a1410] border border-[#e8ddd4] dark:border-[#9a6642]/20 rounded-xl shadow-sm overflow-hidden">
      <div class="p-6 border-b border-[#e8ddd4] dark:border-[#9a6642]/20 flex flex-col sm:flex-row sm:justify-between sm:items-center bg-[#faf8f5] dark:bg-[#0a0a0a]">
        <h2 class="text-lg font-serif font-bold text-[#1a1208] dark:text-[#faf8f5] italic">Liste des témoignages</h2>
        <div class="flex gap-2">
          <input v-model="search" type="text" placeholder="Rechercher..." class="px-4 py-2 border border-[#e8ddd4] dark:border-[#9a6642]/20 bg-white dark:bg-[#1a1410] text-sm focus:outline-none focus:border-[#9a6642] dark:focus:border-[#9a6642] text-[#1a1208] dark:text-[#faf8f5]" />
        </div>
      </div>
      
      <div class="p-4">
        <vue3-datatable
          :rows="testimonialStore.testimonials"
          :columns="cols"
          :loading="testimonialStore.loading"
          :search="search"
          :sortable="true"
          class="alt-pagination"
        >
          <template #client_name="data">
            <span class="font-bold text-[#1a1208] dark:text-[#faf8f5]">{{ data.value.client_name }}</span>
            <div v-if="data.value.client_job" class="text-[10px] text-[#1a1208]/50 dark:text-[#faf8f5]/50 mt-1 uppercase">{{ data.value.client_job }}</div>
          </template>

          <template #rating="data">
            <div class="flex gap-1 text-[#9a6642]">
              <Icon v-for="i in 5" :key="i" :name="i <= data.value.rating ? 'lucide:star' : 'lucide:star'" :class="i <= data.value.rating ? 'fill-current' : 'text-gray-300 dark:text-gray-700'" class="w-3 h-3" />
            </div>
          </template>

          <template #is_active="data">
            <span :class="data.value.is_active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'" class="px-3 py-1 rounded-full text-[10px] uppercase font-bold tracking-wider">
              {{ data.value.is_active ? 'Visible' : 'Masqué' }}
            </span>
          </template>

          <template #created_at="data">
            <span class="text-xs text-[#1a1208]/70 dark:text-[#faf8f5]/70">
              {{ new Date(data.value.created_at).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) }}
            </span>
          </template>

          <template #actions="data">
            <div class="flex justify-end gap-3">
              <button @click="openEditModal(data.value)" class="text-[#1a1208]/40 dark:text-[#faf8f5]/40 hover:text-[#9a6642] dark:hover:text-[#9a6642] transition-colors" title="Modifier">
                <Icon name="lucide:edit" class="w-4 h-4" />
              </button>
              <button @click="deleteTestimonial(data.value.id)" class="text-[#1a1208]/40 dark:text-[#faf8f5]/40 hover:text-red-600 dark:hover:text-red-400 transition-colors" title="Supprimer">
                <Icon name="lucide:trash-2" class="w-4 h-4" />
              </button>
            </div>
          </template>
        </vue3-datatable>
      </div>
    </div>

    <!-- Create/Edit Modal -->
    <div v-if="showModal" class="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-0 bg-black/20 backdrop-blur-sm" @click.self="closeModal">
      <div class="bg-white dark:bg-[#1a1410] rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden border border-[#e8ddd4] dark:border-[#9a6642]/20 flex flex-col transform transition-all">
        <!-- Modal Header -->
        <div class="px-8 py-6 border-b border-[#e8ddd4] dark:border-[#9a6642]/20 flex justify-between items-center bg-[#faf8f5] dark:bg-[#0a0a0a]">
          <h3 class="text-3xl font-serif font-bold text-[#1a1208] dark:text-[#faf8f5] italic tracking-wide">{{ editMode ? 'Modifier l\'avis' : 'Nouvel avis' }}</h3>
          <button @click="closeModal" class="text-[#1a1208]/40 hover:text-[#9a6642] dark:text-[#faf8f5]/40 dark:hover:text-[#9a6642] transition-colors rounded-full hover:bg-black/5 dark:hover:bg-white/5 p-2">
            <Icon name="lucide:x" class="w-5 h-5" />
          </button>
        </div>
        
        <!-- Modal Body (Scrollable) -->
        <div class="overflow-y-auto custom-scrollbar p-8">
          <form @submit.prevent="submitForm" class="space-y-8">
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div class="space-y-2">
                <label class="block text-[11px] uppercase tracking-[0.2em] font-bold text-[#1a1208]/70 dark:text-[#faf8f5]/70">Nom du client <span class="text-red-500">*</span></label>
                <input v-model="form.client_name" type="text" required class="w-full px-5 py-3.5 bg-transparent border border-[#e8ddd4] dark:border-[#9a6642]/30 rounded-lg focus:outline-none focus:border-[#9a6642] focus:ring-1 focus:ring-[#9a6642] text-[#1a1208] dark:text-[#faf8f5] transition-all placeholder:text-[#1a1208]/30 dark:placeholder:text-[#faf8f5]/30" placeholder="Ex: Jean Dupont" />
              </div>
              <div class="space-y-2">
                <label class="block text-[11px] uppercase tracking-[0.2em] font-bold text-[#1a1208]/70 dark:text-[#faf8f5]/70">Profession <span class="text-[#1a1208]/40 dark:text-[#faf8f5]/40 font-normal lowercase tracking-normal">(Optionnel)</span></label>
                <input v-model="form.client_job" type="text" class="w-full px-5 py-3.5 bg-transparent border border-[#e8ddd4] dark:border-[#9a6642]/30 rounded-lg focus:outline-none focus:border-[#9a6642] focus:ring-1 focus:ring-[#9a6642] text-[#1a1208] dark:text-[#faf8f5] transition-all placeholder:text-[#1a1208]/30 dark:placeholder:text-[#faf8f5]/30" placeholder="Ex: CEO, Développeur..." />
              </div>
            </div>

            <div class="space-y-2">
              <label class="block text-[11px] uppercase tracking-[0.2em] font-bold text-[#1a1208]/70 dark:text-[#faf8f5]/70">Avis / Contenu <span class="text-red-500">*</span></label>
              <textarea v-model="form.content" rows="4" required class="w-full px-5 py-4 bg-transparent border border-[#e8ddd4] dark:border-[#9a6642]/30 rounded-lg focus:outline-none focus:border-[#9a6642] focus:ring-1 focus:ring-[#9a6642] text-[#1a1208] dark:text-[#faf8f5] transition-all resize-none placeholder:text-[#1a1208]/30 dark:placeholder:text-[#faf8f5]/30" placeholder="Le client raconte son expérience chez Le Masculin..."></textarea>
            </div>
            
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-6 bg-[#faf8f5] dark:bg-[#0a0a0a] p-6 rounded-xl border border-[#e8ddd4]/50 dark:border-[#9a6642]/10">
              <div class="space-y-3">
                <label class="block text-[11px] uppercase tracking-[0.2em] font-bold text-[#1a1208]/70 dark:text-[#faf8f5]/70">Note sur 5</label>
                <div class="flex gap-1.5">
                   <Icon 
                     v-for="i in 5" 
                     :key="i" 
                     name="lucide:star" 
                     @click="form.rating = i"
                     class="w-7 h-7 cursor-pointer transition-all hover:scale-110"
                     :class="i <= form.rating ? 'text-[#9a6642] fill-current drop-shadow-sm' : 'text-[#e8ddd4] dark:text-gray-800'"
                   />
                </div>
              </div>

              <div class="flex items-center gap-3">
                <div class="relative flex items-center">
                  <input v-model="form.is_active" type="checkbox" id="isActiveTestimonial" class="peer sr-only" />
                  <div class="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-[#9a6642] cursor-pointer" @click="form.is_active = !form.is_active"></div>
                </div>
                <label for="isActiveTestimonial" class="text-sm font-semibold text-[#1a1208] dark:text-[#faf8f5] cursor-pointer select-none">
                  Afficher publiquement
                </label>
              </div>
            </div>

            <!-- Modal Footer inside Form for proper submission -->
            <div class="pt-8 mt-4 border-t border-[#e8ddd4] dark:border-[#9a6642]/20 flex flex-col-reverse sm:flex-row justify-end gap-4">
              <button type="button" @click="closeModal" class="px-8 py-3.5 text-[11px] uppercase tracking-[0.15em] font-bold text-[#1a1208]/60 dark:text-[#faf8f5]/60 hover:text-[#1a1208] dark:hover:text-[#faf8f5] hover:bg-[#faf8f5] dark:hover:bg-[#1a1410] rounded-lg transition-all text-center">
                Annuler
              </button>
              <button type="submit" :disabled="isSubmitting" class="bg-[#1a1208] dark:bg-[#faf8f5] text-white dark:text-[#1a1208] px-8 py-3.5 text-[11px] uppercase tracking-[0.15em] font-bold hover:bg-[#9a6642] dark:hover:bg-[#dcbfa6] rounded-lg transition-all shadow-md disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3 min-w-[160px]">
                <Icon v-if="isSubmitting" name="lucide:loader-2" class="w-4 h-4 animate-spin" />
                <span v-else>{{ editMode ? 'Mettre à jour' : 'Ajouter l\'avis' }}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>

  </div>
</template>

<script setup>
import { ref, onMounted, reactive } from 'vue';
import { useTestimonialStore } from '~/stores/testimonial';
import Vue3Datatable from '@bhplugin/vue3-datatable';
import '@bhplugin/vue3-datatable/dist/style.css';
import Swal from 'sweetalert2';

definePageMeta({ layout: 'dashboard' });

const testimonialStore = useTestimonialStore();
const search = ref('');

const cols = [
  { field: 'client_name', title: 'Client' },
  { field: 'rating', title: 'Note' },
  { field: 'is_active', title: 'Visibilité' },
  { field: 'created_at', title: 'Date d\'ajout', type: 'date' },
  { field: 'actions', title: 'Actions', sort: false, headerClass: 'justify-end' },
];

onMounted(() => {
  testimonialStore.fetchTestimonials();
});

// Modal State
const showModal = ref(false);
const editMode = ref(false);
const isSubmitting = ref(false);
const currentId = ref(null);

const form = reactive({
  client_name: '',
  client_job: '',
  content: '',
  rating: 5,
  is_active: true
});

const openCreateModal = () => {
  editMode.value = false;
  currentId.value = null;
  form.client_name = '';
  form.client_job = '';
  form.content = '';
  form.rating = 5;
  form.is_active = true;
  showModal.value = true;
};

const openEditModal = (item) => {
  editMode.value = true;
  currentId.value = item.id;
  form.client_name = item.client_name;
  form.client_job = item.client_job;
  form.content = item.content;
  form.rating = item.rating;
  form.is_active = item.is_active;
  showModal.value = true;
};

const closeModal = () => {
  showModal.value = false;
};

const submitForm = async () => {
  isSubmitting.value = true;
  try {
    if (editMode.value) {
      await testimonialStore.updateTestimonial(currentId.value, form);
      if (import.meta.client) {
        const toastr = (await import('toastr')).default;
        toastr.success('Le témoignage a été mis à jour.', 'Succès');
      }
    } else {
      await testimonialStore.createTestimonial(form);
      if (import.meta.client) {
        const toastr = (await import('toastr')).default;
        toastr.success('Le témoignage a été ajouté.', 'Succès');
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

const deleteTestimonial = async (id) => {
  const result = await Swal.fire({
    title: 'Êtes-vous sûr ?',
    text: "Ce témoignage sera supprimé définitivement.",
    icon: 'warning',
    showCancelButton: true,
    confirmButtonColor: '#d33',
    cancelButtonColor: '#3085d6',
    confirmButtonText: 'Oui, supprimer !',
    cancelButtonText: 'Annuler'
  });

  if (result.isConfirmed) {
    try {
      await testimonialStore.deleteTestimonial(id);
      if (import.meta.client) {
        const toastr = (await import('toastr')).default;
        toastr.success('Le témoignage a été supprimé.', 'Supprimé !');
      }
    } catch (error) {
      if (import.meta.client) {
        const toastr = (await import('toastr')).default;
        toastr.error('Impossible de supprimer le témoignage.', 'Erreur');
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

<template>
  <div class="space-y-8 font-montserrat">
    <!-- Header -->
    <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
      <div>
        <h1 class="text-4xl font-serif font-bold text-[#1a1208] dark:text-[#faf8f5] mb-2 italic">
          {{ isFormVisible ? (editMode ? 'Modifier l\'article' : 'Nouvel Article') : 'Articles de Blog' }}
        </h1>
        <p class="text-[#1a1208]/60 dark:text-[#faf8f5]/60 text-sm">
          {{ isFormVisible ? 'Rédigez votre contenu avec style.' : 'Gérez vos actualités, conseils mode et coiffure.' }}
        </p>
      </div>
      <button v-if="!isFormVisible" @click="openCreateModal" class="bg-[#1a1208] dark:bg-[#faf8f5] text-white dark:text-[#1a1208] px-6 py-3 text-[10px] uppercase tracking-widest font-bold hover:bg-[#9a6642] dark:hover:bg-[#dcbfa6] transition-colors duration-300 flex items-center gap-2">
        <Icon name="lucide:pen-tool" class="w-4 h-4" /> Rédiger un article
      </button>
      <button v-else @click="closeModal" class="border border-[#1a1208] dark:border-[#faf8f5] text-[#1a1208] dark:text-[#faf8f5] px-6 py-3 text-[10px] uppercase tracking-widest font-bold hover:bg-[#1a1208] hover:text-white dark:hover:bg-[#faf8f5] dark:hover:text-[#1a1208] transition-colors duration-300 flex items-center gap-2">
        <Icon name="lucide:arrow-left" class="w-4 h-4" /> Retour aux articles
      </button>
    </div>

    <!-- Content Table -->
    <div v-if="!isFormVisible" class="bg-white dark:bg-[#1a1410] border border-[#e8ddd4] dark:border-[#9a6642]/20 rounded-xl shadow-sm overflow-hidden">
      <div class="p-6 border-b border-[#e8ddd4] dark:border-[#9a6642]/20 flex flex-col sm:flex-row sm:justify-between sm:items-center bg-[#faf8f5] dark:bg-[#0a0a0a]">
        <h2 class="text-lg font-serif font-bold text-[#1a1208] dark:text-[#faf8f5] italic">Tous les articles</h2>
        <div class="flex gap-2">
          <input v-model="search" type="text" placeholder="Rechercher..." class="px-4 py-2 border border-[#e8ddd4] dark:border-[#9a6642]/20 bg-white dark:bg-[#1a1410] text-sm focus:outline-none focus:border-[#9a6642] dark:focus:border-[#9a6642] text-[#1a1208] dark:text-[#faf8f5]" />
        </div>
      </div>
      
      <div class="p-4">
        <vue3-datatable
          :rows="postStore.posts"
          :columns="cols"
          :loading="postStore.loading"
          :search="search"
          :sortable="true"
          class="alt-pagination"
        >
          <template #thumbnail="data">
            <div class="w-12 h-12 rounded-lg bg-gray-100 overflow-hidden flex items-center justify-center border border-[#e8ddd4] dark:border-[#9a6642]/20">
              <img v-if="data.value.thumbnail" :src="getFileUrl(data.value.thumbnail)" class="w-full h-full object-cover" />
              <Icon v-else name="lucide:image" class="w-4 h-4 text-gray-400" />
            </div>
          </template>

          <template #title="data">
            <span class="font-bold text-[#1a1208] dark:text-[#faf8f5]">{{ data.value.title }}</span>
            <div class="text-[10px] text-[#1a1208]/50 dark:text-[#faf8f5]/50 mt-1 uppercase">{{ data.value.slug }}</div>
          </template>

          <template #is_published="data">
            <span :class="data.value.is_published ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'" class="px-3 py-1 rounded-full text-[10px] uppercase font-bold tracking-wider">
              {{ data.value.is_published ? 'Publié' : 'Brouillon' }}
            </span>
          </template>

          <template #created_at="data">
            <span class="text-xs text-[#1a1208]/70 dark:text-[#faf8f5]/70">
              {{ new Date(data.value.created_at).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) }}
            </span>
          </template>

          <template #actions="data">
            <div class="flex justify-end gap-3">
              <NuxtLink :to="`/admin/post/${data.value.slug}`" class="text-[#1a1208]/40 dark:text-[#faf8f5]/40 hover:text-blue-600 dark:hover:text-blue-400 transition-colors" title="Détails de l'article">
                <Icon name="lucide:eye" class="w-4 h-4" />
              </NuxtLink>
              <button @click.stop="openEditModal(data.value)" class="text-[#1a1208]/40 dark:text-[#faf8f5]/40 hover:text-[#9a6642] dark:hover:text-[#9a6642] transition-colors" title="Modifier">
                <Icon name="lucide:edit" class="w-4 h-4" />
              </button>
              <button @click.stop="deletePost(data.value.id)" class="text-[#1a1208]/40 dark:text-[#faf8f5]/40 hover:text-red-600 dark:hover:text-red-400 transition-colors" title="Supprimer">
                <Icon name="lucide:trash-2" class="w-4 h-4" />
              </button>
            </div>
          </template>
        </vue3-datatable>
      </div>
    </div>

    <!-- Full Page Create/Edit Form -->
    <div v-else-if="isFormVisible" class="bg-white dark:bg-[#1a1410] rounded-xl shadow-sm border border-[#e8ddd4] dark:border-[#9a6642]/20 p-6 md:p-10">
      <form @submit.prevent="submitForm" class="space-y-8">
        
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-10">
          
          <!-- Colonne Gauche : Contenu principal -->
          <div class="lg:col-span-2 space-y-6">
            <div>
              <label class="block text-[10px] uppercase tracking-widest font-bold text-[#1a1208]/60 dark:text-[#faf8f5]/60 mb-2">Titre de l'article</label>
              <input v-model="form.title" type="text" required class="w-full px-4 py-4 bg-[#faf8f5] dark:bg-[#0a0a0a] border border-[#e8ddd4] dark:border-[#9a6642]/20 rounded-xl focus:outline-none focus:border-[#9a6642] text-xl font-serif italic text-[#1a1208] dark:text-[#faf8f5]" placeholder="Ex: Les tendances coupes 2026..." />
            </div>

            <div>
              <label class="block text-[10px] uppercase tracking-widest font-bold text-[#1a1208]/60 dark:text-[#faf8f5]/60 mb-2">Contenu Complet</label>
              <div class="bg-white dark:bg-[#0a0a0a] border border-[#e8ddd4] dark:border-[#9a6642]/20 rounded-xl overflow-hidden min-h-[400px]">
                <ClientOnly>
                  <QuillEditor v-model:content="form.content" contentType="html" theme="snow" class="min-h-[400px] text-[#1a1208] dark:text-[#faf8f5]" placeholder="Écrivez votre chef-d'œuvre ici..." />
                </ClientOnly>
              </div>
            </div>
          </div>

          <!-- Colonne Droite : Paramètres -->
          <div class="space-y-8 border-t lg:border-t-0 lg:border-l border-[#e8ddd4] dark:border-[#9a6642]/20 pt-8 lg:pt-0 lg:pl-10">
            <div>
               <label class="block text-[10px] uppercase tracking-widest font-bold text-[#1a1208]/60 dark:text-[#faf8f5]/60 mb-2">Miniature (Couverture)</label>
               <div class="w-full aspect-video bg-[#faf8f5] dark:bg-[#0a0a0a] border-2 border-dashed border-[#e8ddd4] dark:border-[#9a6642]/30 rounded-xl overflow-hidden flex flex-col items-center justify-center relative hover:bg-[#e8ddd4]/30 dark:hover:bg-[#9a6642]/10 transition-colors cursor-pointer group" @click="$refs.fileInput.click()">
                 <img v-if="previewImage" :src="previewImage" class="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                 <div v-else class="flex flex-col items-center p-4 text-center">
                   <div class="w-12 h-12 bg-white dark:bg-[#1a1410] rounded-full shadow-sm flex items-center justify-center mb-3">
                     <Icon name="lucide:image-plus" class="w-6 h-6 text-[#9a6642]" />
                   </div>
                   <span class="text-xs font-bold text-[#1a1208] dark:text-[#faf8f5]">Cliquez pour ajouter</span>
                 </div>
                 <div v-if="previewImage" class="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                   <span class="text-white text-[10px] font-bold uppercase tracking-widest flex items-center gap-2">
                     <Icon name="lucide:refresh-cw" class="w-4 h-4" /> Changer l'image
                   </span>
                 </div>
               </div>
               <input type="file" ref="fileInput" @change="onFileChange" accept="image/*" class="hidden" />
            </div>

            <div>
               <label class="block text-[10px] uppercase tracking-widest font-bold text-[#1a1208]/60 dark:text-[#faf8f5]/60 mb-2">Résumé (Extrait court)</label>
               <textarea v-model="form.excerpt" rows="5" class="w-full px-4 py-3 bg-[#faf8f5] dark:bg-[#0a0a0a] border border-[#e8ddd4] dark:border-[#9a6642]/20 rounded-lg focus:outline-none focus:border-[#9a6642] text-sm text-[#1a1208] dark:text-[#faf8f5]" placeholder="En quelques mots de quoi parle cet article..."></textarea>
            </div>
            
            <div class="bg-[#faf8f5] dark:bg-[#0a0a0a] border border-[#e8ddd4] dark:border-[#9a6642]/20 p-4 rounded-xl flex flex-col gap-4">
              <label class="block text-[10px] uppercase tracking-widest font-bold text-[#1a1208]/60 dark:text-[#faf8f5]/60">Visibilité</label>
              <div class="flex items-center gap-3">
                <input v-model="form.is_published" type="checkbox" id="isPublished" class="w-5 h-5 text-[#9a6642] bg-white border-[#e8ddd4] rounded focus:ring-[#9a6642]" />
                <label for="isPublished" class="text-sm font-bold text-[#1a1208] dark:text-[#faf8f5]">Publier publiquement</label>
              </div>
              <p class="text-[10px] text-[#1a1208]/50 dark:text-[#faf8f5]/50 leading-relaxed">
                Si décoché, l'article sera sauvegardé comme brouillon et ne sera pas visible par les visiteurs.
              </p>
            </div>

            <div class="pt-6">
              <button type="submit" :disabled="isSubmitting" class="w-full bg-[#1a1208] dark:bg-[#faf8f5] text-white dark:text-[#1a1208] px-6 py-4 text-xs uppercase tracking-[0.2em] font-bold hover:bg-[#9a6642] dark:hover:bg-[#dcbfa6] rounded-xl transition-colors duration-500 disabled:opacity-50 flex items-center justify-center gap-2 shadow-lg">
                <Icon v-if="isSubmitting" name="lucide:loader-2" class="w-5 h-5 animate-spin" />
                <Icon v-else name="lucide:send" class="w-5 h-5" />
                {{ editMode ? 'Mettre à jour l\'article' : 'Publier l\'article' }}
              </button>
            </div>
          </div>
          
        </div>
      </form>
    </div>

  </div>
</template>

<script setup>
import { ref, onMounted, reactive } from 'vue';
import { usePostStore } from '~/stores/post';
import { getFileUrl } from '~~/config';
import Vue3Datatable from '@bhplugin/vue3-datatable';
import '@bhplugin/vue3-datatable/dist/style.css';
import Swal from 'sweetalert2';
import { QuillEditor } from '@vueup/vue-quill';
import '@vueup/vue-quill/dist/vue-quill.snow.css';

definePageMeta({ layout: 'dashboard' });

const postStore = usePostStore();
const search = ref('');

const cols = [
  { field: 'thumbnail', title: 'Image', sort: false },
  { field: 'title', title: 'Titre de l\'article' },
  { field: 'is_published', title: 'Statut' },
  { field: 'created_at', title: 'Date de création', type: 'date' },
  { field: 'actions', title: 'Actions', sort: false, headerClass: 'justify-end' },
];

onMounted(() => {
  postStore.fetchPosts();
});

// View State
const isFormVisible = ref(false);
const editMode = ref(false);
const isSubmitting = ref(false);
const currentId = ref(null);

const form = reactive({
  title: '',
  excerpt: '',
  content: '',
  is_published: true
});

const thumbnailFile = ref(null);
const previewImage = ref('');

const onFileChange = (e) => {
  const file = e.target.files[0];
  if (file) {
    thumbnailFile.value = file;
    const reader = new FileReader();
    reader.onload = (ev) => {
      previewImage.value = ev.target.result;
    };
    reader.readAsDataURL(file);
  }
};

const openCreateModal = () => {
  editMode.value = false;
  currentId.value = null;
  form.title = '';
  form.excerpt = '';
  form.content = '';
  form.is_published = true;
  thumbnailFile.value = null;
  previewImage.value = '';
  isFormVisible.value = true;
};

const openEditModal = (item) => {
  editMode.value = true;
  currentId.value = item.id;
  form.title = item.title;
  form.excerpt = item.excerpt;
  form.content = item.content;
  form.is_published = item.is_published;
  
  thumbnailFile.value = null;
  previewImage.value = item.thumbnail ? getFileUrl(item.thumbnail) : '';
  isFormVisible.value = true;
};

const closeModal = () => {
  isFormVisible.value = false;
};

const submitForm = async () => {
  isSubmitting.value = true;
  try {
    const formData = new FormData();
    formData.append('title', form.title);
    formData.append('excerpt', form.excerpt || '');
    formData.append('content', form.content);
    formData.append('is_published', form.is_published ? '1' : '0');
    
    if (thumbnailFile.value) {
      formData.append('thumbnail', thumbnailFile.value);
    }

    if (editMode.value) {
      await postStore.updatePost(currentId.value, formData);
      if (import.meta.client) {
        const toastr = (await import('toastr')).default;
        toastr.success('L\'article a été mis à jour.', 'Succès');
      }
    } else {
      await postStore.createPost(formData);
      if (import.meta.client) {
        const toastr = (await import('toastr')).default;
        toastr.success('L\'article a été publié.', 'Succès');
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

const deletePost = async (id) => {
  const result = await Swal.fire({
    title: 'Êtes-vous sûr ?',
    text: "Cet article sera supprimé définitivement.",
    icon: 'warning',
    showCancelButton: true,
    confirmButtonColor: '#d33',
    cancelButtonColor: '#3085d6',
    confirmButtonText: 'Oui, supprimer !',
    cancelButtonText: 'Annuler'
  });

  if (result.isConfirmed) {
    try {
      await postStore.deletePost(id);
      if (import.meta.client) {
        const toastr = (await import('toastr')).default;
        toastr.success('L\'article a été supprimé.', 'Supprimé !');
      }
    } catch (error) {
      if (import.meta.client) {
        const toastr = (await import('toastr')).default;
        toastr.error('Impossible de supprimer l\'article.', 'Erreur');
      }
    }
  }
};
</script>

<style>
@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;1,300;1,600&family=Montserrat:wght@300;400;500;600;700&display=swap');
.font-serif { font-family: 'Cormorant Garamond', Georgia, serif; }
.font-montserrat { font-family: 'Montserrat', sans-serif; }

/* Custom Quill Styling */
.ql-toolbar.ql-snow {
  border: none !important;
  border-bottom: 1px solid rgba(154, 102, 66, 0.2) !important;
  background-color: transparent !important;
  padding: 12px !important;
  font-family: 'Montserrat', sans-serif !important;
}
.ql-container.ql-snow {
  border: none !important;
  font-family: 'Montserrat', sans-serif !important;
  font-size: 1rem !important;
}
.ql-editor {
  min-height: 400px;
  padding: 1.5rem !important;
}
.dark .ql-toolbar.ql-snow .ql-stroke {
  stroke: #faf8f5 !important;
}
.dark .ql-toolbar.ql-snow .ql-fill {
  fill: #faf8f5 !important;
}
.dark .ql-toolbar.ql-snow .ql-picker {
  color: #faf8f5 !important;
}
</style>

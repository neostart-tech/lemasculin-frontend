<template>
  <div class="space-y-8 font-montserrat">
    <!-- Header -->
    <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
      <div>
        <div class="flex items-center gap-3 mb-2">
          <NuxtLink to="/admin/blog" class="text-[#1a1208]/40 hover:text-[#9a6642] dark:text-[#faf8f5]/40 dark:hover:text-[#9a6642] transition-colors">
            <Icon name="lucide:arrow-left" class="w-6 h-6" />
          </NuxtLink>
          <h1 class="text-4xl font-serif font-bold text-[#1a1208] dark:text-[#faf8f5] italic">Détails de l'article</h1>
        </div>
        <p class="text-[#1a1208]/60 dark:text-[#faf8f5]/60 text-sm ml-9">Toutes les informations sur la publication sélectionnée.</p>
      </div>
      
      <div class="flex gap-4">
        <NuxtLink :to="`/blog/${post?.slug}`" target="_blank" v-if="post?.is_published" class="border border-[#1a1208] dark:border-[#faf8f5] text-[#1a1208] dark:text-[#faf8f5] px-6 py-3 text-[10px] uppercase tracking-widest font-bold hover:bg-[#1a1208] hover:text-white dark:hover:bg-[#faf8f5] dark:hover:text-[#1a1208] transition-colors duration-300 flex items-center gap-2">
          <Icon name="lucide:external-link" class="w-4 h-4" /> Voir sur le site
        </NuxtLink>
      </div>
    </div>

    <!-- Loading State -->
    <div v-if="postStore.loading || !post" class="flex justify-center items-center py-40">
      <Icon name="lucide:loader-2" class="w-8 h-8 animate-spin text-[#9a6642]" />
    </div>

    <!-- Layout Details -->
    <div v-else class="grid grid-cols-1 lg:grid-cols-3 gap-8">
      
      <!-- Colonne Principale -->
      <div class="lg:col-span-2 space-y-8">
        
        <!-- En-tête Article -->
        <div class="bg-white dark:bg-[#1a1410] rounded-xl shadow-sm border border-[#e8ddd4] dark:border-[#9a6642]/20 overflow-hidden">
          <div class="aspect-[21/9] w-full relative bg-gray-100 dark:bg-black/20">
            <img v-if="post.thumbnail" :src="getFileUrl(post.thumbnail)" class="w-full h-full object-cover" />
            <div v-else class="absolute inset-0 flex items-center justify-center">
               <Icon name="lucide:image" class="w-16 h-16 text-gray-300 dark:text-gray-700" />
            </div>
          </div>
          <div class="p-8">
            <div class="flex justify-between items-start mb-6">
              <h2 class="text-3xl font-serif font-bold text-[#1a1208] dark:text-[#faf8f5] italic">{{ post.title }}</h2>
            </div>
            
            <div class="bg-[#faf8f5] dark:bg-[#0a0a0a] p-6 rounded-xl border border-[#e8ddd4] dark:border-[#9a6642]/20 mb-8">
              <h3 class="text-[10px] uppercase tracking-widest font-bold text-[#1a1208]/60 dark:text-[#faf8f5]/60 mb-2">Résumé (Extrait)</h3>
              <p class="text-sm text-[#1a1208] dark:text-[#faf8f5] italic">{{ post.excerpt || 'Aucun résumé défini.' }}</p>
            </div>

            <div>
              <h3 class="text-[10px] uppercase tracking-widest font-bold text-[#1a1208]/60 dark:text-[#faf8f5]/60 mb-4">Contenu Complet</h3>
              <div class="article-preview-content text-[#1a1208]/80 dark:text-[#faf8f5]/80 text-sm leading-relaxed border-l-4 border-[#9a6642] pl-6 py-2" v-html="post.content"></div>
            </div>
          </div>
        </div>
      </div>

      <!-- Colonne Latérale (Informations techniques) -->
      <div class="space-y-8">
        
        <!-- Statut & Méta -->
        <div class="bg-white dark:bg-[#1a1410] rounded-xl shadow-sm border border-[#e8ddd4] dark:border-[#9a6642]/20 p-6">
          <h3 class="text-[10px] uppercase tracking-widest font-bold text-[#1a1208]/60 dark:text-[#faf8f5]/60 mb-6">Informations de publication</h3>
          
          <div class="space-y-6">
            <div class="flex items-center justify-between pb-4 border-b border-[#e8ddd4] dark:border-[#9a6642]/20">
              <span class="text-sm text-[#1a1208]/70 dark:text-[#faf8f5]/70">Statut</span>
              <span :class="post.is_published ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'" class="px-3 py-1 rounded-full text-[10px] uppercase font-bold tracking-wider">
                {{ post.is_published ? 'Publié' : 'Brouillon' }}
              </span>
            </div>
            
            <div class="flex items-center justify-between pb-4 border-b border-[#e8ddd4] dark:border-[#9a6642]/20">
              <span class="text-sm text-[#1a1208]/70 dark:text-[#faf8f5]/70">Slug URL</span>
              <span class="text-xs font-mono text-[#1a1208] dark:text-[#faf8f5] bg-[#faf8f5] dark:bg-[#0a0a0a] px-2 py-1 rounded">{{ post.slug }}</span>
            </div>

            <div>
              <span class="block text-[10px] uppercase tracking-widest font-bold text-[#1a1208]/60 dark:text-[#faf8f5]/60 mb-2">Lien public</span>
              <a :href="`/blog/${post.slug}`" target="_blank" class="text-xs text-blue-600 dark:text-blue-400 hover:underline break-all">
                {{ windowDomain }}/blog/{{ post.slug }}
              </a>
            </div>
          </div>
        </div>

        <!-- Dates -->
        <div class="bg-white dark:bg-[#1a1410] rounded-xl shadow-sm border border-[#e8ddd4] dark:border-[#9a6642]/20 p-6">
          <h3 class="text-[10px] uppercase tracking-widest font-bold text-[#1a1208]/60 dark:text-[#faf8f5]/60 mb-6">Historique</h3>
          
          <div class="space-y-6">
            <div class="flex flex-col gap-1">
              <span class="text-[10px] uppercase tracking-widest font-bold text-[#1a1208]/40 dark:text-[#faf8f5]/40 flex items-center gap-2">
                <Icon name="lucide:calendar-plus" class="w-3 h-3" /> Création
              </span>
              <span class="text-sm font-medium text-[#1a1208] dark:text-[#faf8f5]">
                {{ new Date(post.created_at).toLocaleString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }) }}
              </span>
            </div>
            
            <div class="flex flex-col gap-1">
              <span class="text-[10px] uppercase tracking-widest font-bold text-[#1a1208]/40 dark:text-[#faf8f5]/40 flex items-center gap-2">
                <Icon name="lucide:calendar-clock" class="w-3 h-3" /> Dernière modification
              </span>
              <span class="text-sm font-medium text-[#1a1208] dark:text-[#faf8f5]">
                {{ new Date(post.updated_at).toLocaleString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }) }}
              </span>
            </div>
          </div>
        </div>

      </div>

    </div>
  </div>
</template>

<script setup>
import { onMounted, computed, ref } from 'vue';
import { useRoute } from 'vue-router';
import { usePostStore } from '~/stores/post';
import { getFileUrl } from '~~/config';

definePageMeta({ layout: 'dashboard' });

const route = useRoute();
const postStore = usePostStore();
const windowDomain = ref('');

onMounted(async () => {
  if (postStore.posts.length === 0) {
    await postStore.fetchPosts();
  }
  if (import.meta.client) {
    windowDomain.value = window.location.origin;
  }
});

const post = computed(() => {
  const param = route.params.slug || route.params.id;
  return postStore.posts.find(p => p.slug === param);
});
</script>

<style>
/* Styles pour le rendu HTML du preview admin */
.article-preview-content {
  font-family: 'Montserrat', sans-serif;
}
.article-preview-content h1, .article-preview-content h2, .article-preview-content h3 {
  font-family: 'Cormorant Garamond', Georgia, serif;
  font-style: italic;
  font-weight: 700;
  margin-top: 1.5rem;
  margin-bottom: 0.75rem;
}
.dark .article-preview-content h1, .dark .article-preview-content h2, .dark .article-preview-content h3 {
  color: #faf8f5;
}
.article-preview-content h1 { font-size: 2rem; }
.article-preview-content h2 { font-size: 1.75rem; }
.article-preview-content h3 { font-size: 1.5rem; }
.article-preview-content p {
  margin-bottom: 1rem;
}
.article-preview-content a {
  color: #9a6642;
  text-decoration: underline;
}
.article-preview-content strong {
  font-weight: 700;
}
.article-preview-content ul {
  list-style-type: disc;
  padding-left: 1.5rem;
  margin-bottom: 1rem;
}
.article-preview-content ol {
  list-style-type: decimal;
  padding-left: 1.5rem;
  margin-bottom: 1rem;
}
.article-preview-content blockquote {
  border-left: 4px solid #9a6642;
  padding-left: 1rem;
  font-style: italic;
  font-size: 1.1rem;
  opacity: 0.8;
  margin-bottom: 1rem;
}
.article-preview-content img {
  border-radius: 0.5rem;
  margin-top: 1.5rem;
  margin-bottom: 1.5rem;
  max-width: 100%;
}
</style>

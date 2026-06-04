<template>
  <div class="font-sans bg-[#fafafa] text-gray-900 min-h-screen pt-32 pb-20">
    <div class="container mx-auto px-6 lg:px-12">
      <!-- En-tête -->
      <div class="text-center mb-16" data-aos="fade-up">
        <h1 class="text-5xl md:text-7xl font-serif font-bold text-[#1a1208] italic mb-4">Le Journal</h1>
        <p class="text-[#1a1208]/60 max-w-2xl mx-auto uppercase tracking-[0.2em] text-xs">Actualités, conseils et tendances par Le Masculin</p>
      </div>

      <!-- Liste des articles -->
      <div v-if="postStore.loading" class="flex justify-center items-center py-20">
        <Icon name="lucide:loader-2" class="w-8 h-8 animate-spin text-[#9a6642]" />
      </div>
      
      <div v-else-if="publishedPosts.length === 0" class="text-center py-20 text-[#1a1208]/50 font-serif italic text-xl">
        Aucun article n'a été publié pour le moment.
      </div>

      <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        <NuxtLink 
          v-for="post in publishedPosts" 
          :key="post.id" 
          :to="`/blog/${post.slug}`"
          class="group bg-white border border-[#e8ddd4] rounded-xl overflow-hidden hover:shadow-2xl transition-all duration-500 hover:-translate-y-1"
          data-aos="fade-up"
        >
          <div class="aspect-video overflow-hidden relative">
             <img :src="post.thumbnail ? getFileUrl(post.thumbnail) : '/barberShop_img.jpg'" class="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
             <div class="absolute inset-0 bg-black/10 group-hover:bg-transparent transition-colors duration-500"></div>
          </div>
          <div class="p-8">
            <p class="text-[#9a6642] text-[10px] uppercase tracking-widest font-bold mb-3">
              {{ new Date(post.created_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) }}
            </p>
            <h3 class="text-2xl font-serif font-bold text-[#1a1208] mb-4 group-hover:text-[#9a6642] transition-colors line-clamp-2 leading-tight">
              {{ post.title }}
            </h3>
            <p class="text-sm text-[#1a1208]/70 line-clamp-3 mb-6 leading-relaxed">
              {{ post.excerpt || 'Découvrez cet article en cliquant pour lire la suite...' }}
            </p>
            <span class="text-[#1a1208] text-[10px] uppercase tracking-[0.2em] font-bold flex items-center gap-2 group-hover:text-[#9a6642] transition-colors">
              Lire l'article <Icon name="lucide:arrow-right" class="w-4 h-4 group-hover:translate-x-2 transition-transform" />
            </span>
          </div>
        </NuxtLink>
      </div>
    </div>
  </div>
</template>

<script setup>
import { onMounted, computed } from 'vue';
import { usePostStore } from '~/stores/post';
import { getFileUrl } from '~~/config';
import AOS from 'aos';
import 'aos/dist/aos.css';

definePageMeta({ layout: 'default' });

const postStore = usePostStore();

onMounted(() => {
  postStore.fetchPosts();
  if (import.meta.client) {
    AOS.init({ once: true, offset: 50 });
  }
});

const publishedPosts = computed(() => {
  return postStore.posts.filter(p => p.is_published);
});

useHead({
  title: 'Le Journal | Le Masculin',
});
</script>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;1,300;1,600&family=Montserrat:wght@300;400;500;600;700&display=swap');
.font-serif { font-family: 'Cormorant Garamond', Georgia, serif; }
</style>

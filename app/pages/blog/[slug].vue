<template>
  <div class="font-sans bg-[#fafafa] text-gray-900 min-h-screen pt-32 pb-20">
    <div v-if="postStore.loading && !post" class="flex justify-center items-center py-40">
      <Icon name="lucide:loader-2" class="w-8 h-8 animate-spin text-[#9a6642]" />
    </div>

    <div v-else-if="!post" class="container mx-auto px-6 text-center py-40">
      <h1 class="text-4xl font-serif font-bold text-[#1a1208] italic mb-4">Article introuvable</h1>
      <NuxtLink to="/blog" class="inline-block mt-6 border border-[#1a1208] text-[#1a1208] px-8 py-4 text-[10px] uppercase tracking-widest font-bold hover:bg-[#1a1208] hover:text-white transition-colors duration-300">
        Retour au journal
      </NuxtLink>
    </div>

    <article v-else class="container mx-auto px-6 lg:px-12 max-w-4xl">
      <!-- En-tête de l'article -->
      <div class="text-center mb-12" data-aos="fade-up">
        <NuxtLink to="/blog" class="inline-flex items-center gap-2 text-[10px] uppercase tracking-widest font-bold text-[#1a1208]/50 hover:text-[#9a6642] transition-colors mb-8">
          <Icon name="lucide:arrow-left" class="w-3 h-3" /> Retour au journal
        </NuxtLink>
        <p class="text-[#9a6642] text-[10px] uppercase tracking-[0.2em] font-bold mb-4">
          Publié le {{ new Date(post.created_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) }}
        </p>
        <h1 class="text-4xl md:text-6xl font-serif font-bold text-[#1a1208] italic leading-tight mb-8">
          {{ post.title }}
        </h1>
      </div>

      <!-- Image de couverture -->
      <div class="mb-16 rounded-2xl overflow-hidden shadow-2xl" data-aos="fade-up" data-aos-delay="100">
        <img :src="post.thumbnail ? getFileUrl(post.thumbnail) : '/barberShop_img.jpg'" class="w-full aspect-[21/9] object-cover" :alt="post.title" />
      </div>

      <!-- Contenu de l'article (Rendu Quill HTML) -->
      <div class="article-content mx-auto text-[#1a1208]/80 leading-relaxed text-lg" data-aos="fade-up" data-aos-delay="200" v-html="post.content">
      </div>
      
      <!-- Footer de l'article -->
      <div class="mt-20 pt-16 border-t border-[#e8ddd4] text-center" data-aos="fade-up">
         <h3 class="text-3xl font-serif italic font-bold text-[#1a1208] mb-6">Prêt à changer de style ?</h3>
         <p class="text-sm text-[#1a1208]/60 mb-8 max-w-md mx-auto">Confiez votre prochaine coupe à nos experts et profitez d'un service haut de gamme.</p>
         <NuxtLink to="/reservation" class="inline-block bg-[#1a1208] text-white px-10 py-4 text-[10px] uppercase tracking-[0.2em] font-bold hover:bg-[#9a6642] transition-colors duration-300">
           Prendre rendez-vous
         </NuxtLink>
      </div>
    </article>
  </div>
</template>

<script setup>
import { onMounted, computed, watch } from 'vue';
import { useRoute } from 'vue-router';
import { usePostStore } from '~/stores/post';
import { getFileUrl } from '~~/config';
import AOS from 'aos';
import 'aos/dist/aos.css';

definePageMeta({ layout: 'default' });

const route = useRoute();
const postStore = usePostStore();

onMounted(async () => {
  if (postStore.posts.length === 0) {
    await postStore.fetchPosts();
  }
  if (import.meta.client) {
    AOS.init({ once: true, offset: 50 });
  }
});

const post = computed(() => {
  return postStore.posts.find(p => p.slug === route.params.slug && p.is_published);
});

useHead(() => ({
  title: post.value ? `${post.value.title} | Le Masculin` : 'Article introuvable | Le Masculin',
}));
</script>

<style>
@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;1,300;1,600&family=Montserrat:wght@300;400;500;600;700&display=swap');

.font-serif { font-family: 'Cormorant Garamond', Georgia, serif; }

/* Styles pour le rendu HTML généré par Quill */
.article-content {
  font-family: 'Montserrat', sans-serif;
}
.article-content h1, .article-content h2, .article-content h3 {
  font-family: 'Cormorant Garamond', Georgia, serif;
  font-style: italic;
  font-weight: 700;
  color: #1a1208;
  margin-top: 2rem;
  margin-bottom: 1rem;
}
.article-content h1 { font-size: 2.5rem; }
.article-content h2 { font-size: 2rem; }
.article-content h3 { font-size: 1.75rem; }
.article-content p {
  margin-bottom: 1.5rem;
}
.article-content a {
  color: #9a6642;
  text-decoration: underline;
  transition: color 0.3s ease;
}
.article-content a:hover {
  color: #1a1208;
}
.article-content strong {
  font-weight: 700;
  color: #1a1208;
}
.article-content ul {
  list-style-type: disc;
  padding-left: 1.5rem;
  margin-bottom: 1.5rem;
}
.article-content ol {
  list-style-type: decimal;
  padding-left: 1.5rem;
  margin-bottom: 1.5rem;
}
.article-content blockquote {
  border-left: 4px solid #9a6642;
  padding-left: 1rem;
  font-style: italic;
  font-family: 'Cormorant Garamond', Georgia, serif;
  font-size: 1.25rem;
  color: #1a1208;
  opacity: 0.8;
  margin-bottom: 1.5rem;
}
.article-content img {
  border-radius: 1rem;
  margin-top: 2rem;
  margin-bottom: 2rem;
  box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05);
}
</style>

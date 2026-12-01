<script setup lang="ts">
import { formatArticleDate, isReadable } from '~/utils/articles'

// Les trois derniers articles publiés (ceux de l'admin, page « Conseils »). Aucune carte vide : sans article, la section n'apparaît pas.
const { articles } = useArticles()
const latest = computed(() => articles.value.slice(0, 3))
</script>

<template>
  <section v-if="latest.length" class="sx-section sx-advice" aria-labelledby="sx-advice-title">
    <div class="container">
      <div class="sx-head">
        <p class="eyebrow">Le Journal</p>
        <h2 id="sx-advice-title">Actualités, articles <em>et tendances.</em></h2>
      </div>

      <div class="article-grid sx-advice-grid">
        <article v-for="article in latest" :key="article.id" class="article-card article-linked">
          <img class="article-photo" :src="article.image" :alt="article.image_alt" loading="lazy">
          <p class="service-category">{{ article.category }}</p>
          <h3>{{ article.title }}</h3>
          <p v-if="article.published_at" class="article-date">{{ formatArticleDate(article.published_at) }}</p>
          <p>{{ article.excerpt }}</p>
          <NuxtLink v-if="isReadable(article)" :to="`/conseils/${article.slug}`" class="text-link article-link">
            Lire l’article<span class="sr-only"> : {{ article.title }}</span>
          </NuxtLink>
        </article>
      </div>

      <p class="sx-advice-more">
        <NuxtLink to="/conseils" class="button button-secondary">Voir tout le journal</NuxtLink>
      </p>
    </div>
  </section>
</template>

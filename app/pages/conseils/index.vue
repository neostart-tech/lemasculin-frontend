<script setup lang="ts">
import { formatArticleDate, isReadable } from '~/utils/articles'

const { articles } = useArticles()

const featured = computed(() => articles.value[0] ?? null)
const others = computed(() => articles.value.slice(1))

useSeoMeta({ title: 'Journal', description: 'Actualités, articles et tendances par Le Masculin.' })
</script>

<template>
  <div>
    <section class="page-hero page-hero-compact">
      <div class="container page-hero-grid">
        <div>
          <p class="eyebrow">À propos</p>
          <h1>Le Journal</h1>
          <p>Actualités, articles et tendances par Le Masculin.</p>
        </div>
        <img class="page-hero-photo" src="/images/masculin/fauteuils-1320.webp" alt="Postes de coiffure du salon Le Masculin">
      </div>
    </section>

    <section class="section section-after-compact">
      <div class="container">
        <p v-if="!featured" class="articles-empty">Aucun article n’a été publié pour le moment.</p>

        <template v-else>
          <article class="featured-article article-linked">
            <img :src="featured.image" :alt="featured.image_alt">
            <div>
              <p class="service-category">{{ featured.category }}</p>
              <h2>{{ featured.title }}</h2>
              <p v-if="featured.published_at" class="article-date">{{ formatArticleDate(featured.published_at) }}</p>
              <p>{{ featured.excerpt }}</p>
              <NuxtLink v-if="isReadable(featured)" :to="`/conseils/${featured.slug}`" class="text-link article-link">
                Lire le article<span class="sr-only"> : {{ featured.title }}</span>
              </NuxtLink>
            </div>
          </article>

          <div v-if="others.length" class="article-grid article-grid-secondary">
            <article v-for="article in others" :key="article.id" class="article-card article-linked">
              <img class="article-photo" :src="article.image" :alt="article.image_alt">
              <p class="service-category">{{ article.category }}</p>
              <h2>{{ article.title }}</h2>
              <p v-if="article.published_at" class="article-date">{{ formatArticleDate(article.published_at) }}</p>
              <p>{{ article.excerpt }}</p>
              <NuxtLink v-if="isReadable(article)" :to="`/conseils/${article.slug}`" class="text-link article-link">
                Lire le article<span class="sr-only"> : {{ article.title }}</span>
              </NuxtLink>
            </article>
          </div>
        </template>
      </div>
    </section>
  </div>
</template>

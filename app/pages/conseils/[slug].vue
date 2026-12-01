<script setup lang="ts">
import { formatArticleDate } from '~/utils/articles'

const route = useRoute()
const slug = String(route.params.slug ?? '')
const { article, state, done } = useArticle(slug)

const dateLabel = computed(() => formatArticleDate(article.value?.published_at))

// Un article absent répond 404 dès le serveur : on attend la lecture (côté serveur seulement) avant de choisir le statut.
if (import.meta.server) {
  if (done) await done
  if (state.value === 'missing') {
    const event = useRequestEvent()
    if (event) setResponseStatus(event, 404)
  }
}

useSeoMeta({
  title: () => article.value?.title ?? 'Article',
  description: () => article.value?.excerpt ?? 'Actualités et articles du Masculin.',
  ogTitle: () => article.value?.title ?? 'Article',
  ogDescription: () => article.value?.excerpt ?? 'Actualités et articles du Masculin.'
})

function reload() {
  window.location.reload()
}
</script>

<template>
  <div>
    <section class="section reading">
      <div class="container reading-wrap">
        <NuxtLink to="/conseils" class="reading-back">← Tous les articles</NuxtLink>

        <p v-if="state === 'loading'" class="reading-status" role="status">Chargement de l’article…</p>

        <div v-else-if="state === 'error'" class="reading-status" role="alert">
          <h1 class="reading-title">Cet article n’est pas disponible pour le moment.</h1>
          <p>Le chargement a échoué. Réessayez dans un instant.</p>
          <button type="button" class="button button-primary" @click="reload">Réessayer</button>
        </div>

        <div v-else-if="state === 'missing' || !article" class="reading-status">
          <h1 class="reading-title">Article introuvable</h1>
          <p>Cet article n’existe pas ou n’est plus affiché.</p>
          <NuxtLink to="/conseils" class="button button-primary">Voir tous les articles</NuxtLink>
        </div>

        <article v-else>
          <header class="reading-head">
            <p class="eyebrow">{{ article.category }}</p>
            <h1 class="reading-title">{{ article.title }}</h1>
            <p v-if="dateLabel" class="reading-date">{{ dateLabel }}</p>
            <p class="reading-lead">{{ article.excerpt }}</p>
          </header>

          <img class="reading-photo" :src="article.image" :alt="article.image_alt">

          <ArticleBody :body="article.body" />

          <aside class="reading-cta">
            <h2>Envie d’en profiter ?</h2>
            <p>Réservez votre moment au salon, nous vous accueillons avec plaisir.</p>
            <NuxtLink to="/reservation" class="button button-primary">Prendre rendez-vous</NuxtLink>
          </aside>
        </article>
      </div>
    </section>
  </div>
</template>

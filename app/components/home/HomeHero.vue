<script setup lang="ts">
import { siteContent } from '~/data/site'

const heroText = siteContent.heroText
const facts = ['Style', 'Barbe', 'Élégance', 'Coupe']
</script>

<template>
  <section class="mh-hero">
    <img
      class="mh-hero-img"
      src="/images/masculin/accueil-1920.webp"
      srcset="/images/masculin/accueil-1320.webp 1320w, /images/masculin/accueil-1920.webp 1920w, /images/masculin/accueil-2560.webp 2560w"
      sizes="100vw"
      width="2560"
      height="942"
      alt="Le salon Le Masculin vu depuis l’accueil"
      fetchpriority="high"
      loading="eager"
    >
    <div class="mh-hero-veil" aria-hidden="true" />

    <div class="container mh-hero-inner reveal reveal-delay-1">
      <p class="eyebrow">{{ siteContent.eyebrow }}</p>

      <h1>
        L’élégance chez
        <em>Le Masculin</em>
      </h1>

      <p class="mh-lead">{{ heroText }}</p>

      <ul class="mh-facts" aria-label="Notre savoir-faire">
        <li v-for="fact in facts" :key="fact">{{ fact }}</li>
      </ul>

      <div class="mh-actions">
        <NuxtLink to="/reservation" class="button button-primary button-animated">
          <span>Prendre un rendez-vous</span>
          <span aria-hidden="true">→</span>
        </NuxtLink>
        <NuxtLink to="/a-propos" class="button button-ghost">
          À propos de nous
        </NuxtLink>
      </div>
    </div>
  </section>
</template>

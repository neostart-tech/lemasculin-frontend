<script setup lang="ts">
import type { Service } from '~/types/service'
const { services } = useServiceCatalog()
const selectedCategory = ref<string>('all')
const categories = computed<string[]>(() => ['Toutes', ...Array.from(new Set(services.value.map((service: Service) => service.categoryName)))])
const filteredServices = computed<Service[]>(() => selectedCategory.value === 'all' ? services.value : services.value.filter((service: Service) => service.categoryName === selectedCategory.value))
function selectCategory(category: string) { selectedCategory.value = category === 'Toutes' ? 'all' : category }
useSeoMeta({ title: 'Services', description: 'Les services du Masculin : coupe, barbe, rasage, soin du visage.' })
</script>
<template>
  <div>
    <section class="page-hero page-hero-compact">
      <div class="container page-hero-grid">
        <div><p class="eyebrow">Savoir-faire et excellence</p><h1>Nos services</h1><p>L’art du grooming masculin d’exception. Découvrez nos rituels de soins sur-mesure conçus pour l’homme moderne.</p></div>
        <div class="page-hero-frame"><img class="page-hero-photo" src="/images/masculin/fauteuils-1320.webp" alt="Postes de coiffure du salon Le Masculin"></div>
      </div>
    </section>
    <section class="section section-after-compact services-page"><div class="container">
      <div class="service-filters" aria-label="Filtrer les prestations">
        <button v-for="category in categories" :key="category" type="button" :class="{ active: selectedCategory === (category === 'Toutes' ? 'all' : category) }" @click="selectCategory(category)">{{ category }}</button>
      </div>
      <div class="services-showcase">
        <article v-for="(service,index) in filteredServices" :key="service.slug" class="service-showcase-card" :class="{ reverse: index % 2 === 1 }">
          <div class="service-showcase-visual"><img :src="service.image" :alt="service.imageAlt" :style="service.imagePosition ? { objectPosition: service.imagePosition } : undefined"></div>
          <div class="service-showcase-content"><p class="service-category">{{ service.categoryName }}</p><h2>{{ service.name }}</h2><p>{{ service.description }}</p><div class="service-showcase-meta"><span>{{ service.durationMinutes }} min</span><NuxtLink :to="{ path: '/reservation', query: { service: service.slug } }" class="button button-secondary button-animated"><span>Choisir ce soin</span><span aria-hidden="true">→</span></NuxtLink></div></div>
        </article>
      </div>
    </div></section>
    <HomePackages />
  </div>
</template>

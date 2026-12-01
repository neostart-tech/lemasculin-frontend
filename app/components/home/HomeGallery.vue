<script setup lang="ts">
import { galleryFilters, type GalleryStyle } from '~/data/gallery'

const { photos } = useGallery()

const active = ref<GalleryStyle | 'all'>('all')

// Seuls les styles qui ont au moins une photo sont proposés (une galerie réglée dans l'admin peut ne pas les avoir tous).
const filters = computed(() =>
  galleryFilters.filter(filter => filter.id === 'all' || photos.value.some(photo => photo.styles.includes(filter.id as GalleryStyle)))
)

// Si le style choisi n'existe plus (galerie modifiée), on revient à « Tout voir ».
watch(filters, (list) => {
  if (!list.some(filter => filter.id === active.value)) active.value = 'all'
})

const visiblePhotos = computed(() =>
  active.value === 'all'
    ? photos.value
    : photos.value.filter((photo) => photo.styles.includes(active.value as GalleryStyle))
)
</script>

<template>
  <section v-if="photos.length" id="galerie" class="sx-section sx-gallery">
    <div class="container">
      <div class="sx-head">
        <p class="eyebrow">Nos réalisations</p>
        <h2>Le travail de nos mains, <em>vu de près.</em></h2>
      </div>

      <div class="sx-filters" role="group" aria-label="Filtrer les réalisations">
        <button
          v-for="filter in filters"
          :key="filter.id"
          type="button"
          :class="{ 'is-on': active === filter.id }"
          :aria-pressed="active === filter.id"
          @click="active = filter.id"
        >
          {{ filter.label }}
        </button>
      </div>

      <ul class="sx-gallery-grid">
        <li v-for="photo in visiblePhotos" :key="photo.id">
          <img
            :src="photo.src"
            :srcset="photo.srcset || undefined"
            sizes="(max-width: 700px) 46vw, (max-width: 1100px) 31vw, 280px"
            :width="photo.width"
            :height="photo.height"
            :alt="photo.alt"
            loading="lazy"
          >
        </li>
      </ul>
    </div>

  </section>
</template>

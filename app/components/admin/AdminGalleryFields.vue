<script setup lang="ts">
import type { GalleryStyle } from '~/data/gallery'

type Values = { alt: string; styles: GalleryStyle[]; is_visible: boolean }

const form = defineModel<Values>({ required: true })

defineProps<{
  errors: { alt?: string; styles?: string }
}>()

function toggleStyle(id: GalleryStyle) {
  const list = form.value.styles
  form.value.styles = list.includes(id) ? list.filter(style => style !== id) : [...list, id]
}
</script>

<template>
  <div class="ad-gal-fields">
    <div class="ad-field" :class="{ 'has-error': errors.alt }">
      <label class="ad-label" for="g-alt">Description de la photo</label>
      <input
        id="g-alt"
        v-model="form.alt"
        class="ad-input"
        type="text"
        :maxlength="MAX_ALT_LENGTH + 20"
        autocomplete="off"
        :aria-invalid="Boolean(errors.alt)"
        :aria-describedby="errors.alt ? 'g-alt-error' : 'g-alt-hint'"
      >
      <p v-if="errors.alt" id="g-alt-error" class="ad-error" role="alert">{{ errors.alt }}</p>
      <p v-else id="g-alt-hint" class="ad-hint">
        Ce qu’on voit, en quelques mots.
        <span :class="{ 'ad-over': form.alt.trim().length > MAX_ALT_LENGTH }">{{ form.alt.trim().length }} / {{ MAX_ALT_LENGTH }}</span>
      </p>
    </div>

    <fieldset class="ad-field ad-fieldset" :class="{ 'has-error': errors.styles }">
      <legend class="ad-label">Styles <small>(facultatif, plusieurs possibles)</small></legend>
      <div class="ad-chips">
        <button
          v-for="style in GALLERY_STYLES"
          :id="`g-style-${style.id}`"
          :key="style.id"
          type="button"
          class="ad-chip"
          :class="{ 'is-active': form.styles.includes(style.id) }"
          :aria-pressed="form.styles.includes(style.id)"
          @click="toggleStyle(style.id)"
        >
          {{ style.label }}
        </button>
      </div>
      <p v-if="errors.styles" class="ad-error" role="alert">{{ errors.styles }}</p>
      <p v-else class="ad-hint">Sans style, la photo n’apparaît que dans « Tout voir ».</p>
    </fieldset>

    <label class="ad-switch">
      <span class="ad-switch-text">
        <strong>Afficher sur le site</strong>
        <small>{{ form.is_visible ? 'La photo s’affiche dans la galerie de l’accueil.' : 'La photo est gardée mais masquée sur le site.' }}</small>
      </span>
      <input v-model="form.is_visible" type="checkbox">
      <span class="ad-switch-track" aria-hidden="true" />
    </label>
  </div>
</template>

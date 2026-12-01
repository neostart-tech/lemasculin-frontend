<script setup lang="ts">
import { ACCEPTED_IMAGE_TYPES, AdminApiError, useAdminApi } from '~/services/admin-api'
import type { GalleryStyle } from '~/data/gallery'

definePageMeta({ layout: 'admin' })
useSeoMeta({ title: 'Ajouter une photo' })

/** Une photo de téléphone dépasse vite 5 Mo : on accepte plus large ici. Le serveur a le dernier mot (à confirmer avec le back). */
const MAX_GALLERY_IMAGE_MB = 10

const { user } = useAuth()
const { gallery } = useAdminApi()
const isAdmin = computed(() => user.value?.role === 'admin')

const form = ref<{ alt: string; styles: GalleryStyle[]; is_visible: boolean }>({ alt: '', styles: [], is_visible: true })
const file = ref<File | null>(null)
const previewUrl = ref('')
const dragOver = ref(false)
const errors = ref<{ file?: string; alt?: string; styles?: string }>({})
const formError = ref('')
const added = ref('')
const saving = ref(false)

function revokePreview() {
  if (previewUrl.value) URL.revokeObjectURL(previewUrl.value)
  previewUrl.value = ''
}

function chooseFile(chosen: File | undefined) {
  errors.value = { ...errors.value, file: undefined }
  if (!chosen) return

  if (!ACCEPTED_IMAGE_TYPES.includes(chosen.type)) {
    errors.value = { ...errors.value, file: 'Format non accepté. Utilisez une photo JPG, PNG ou WebP.' }
    return
  }

  if (chosen.size > MAX_GALLERY_IMAGE_MB * 1024 * 1024) {
    errors.value = { ...errors.value, file: `La photo est trop lourde (maximum ${MAX_GALLERY_IMAGE_MB} Mo).` }
    return
  }

  revokePreview()
  file.value = chosen
  previewUrl.value = URL.createObjectURL(chosen)
  added.value = ''
}

function onFileInput(event: Event) {
  const input = event.target as HTMLInputElement
  chooseFile(input.files?.[0])
  input.value = ''
}

function onDrop(event: DragEvent) {
  dragOver.value = false
  chooseFile(event.dataTransfer?.files?.[0])
}

function clearFile() {
  revokePreview()
  file.value = null
}

// Une erreur disparaît dès que le champ est modifié (elle revient à l'envoi s'il est toujours incorrect).
watch(() => form.value.alt, () => {
  if (errors.value.alt) errors.value = { ...errors.value, alt: undefined }
  if (!Object.values(errors.value).some(Boolean)) formError.value = ''
})
watch(() => form.value.styles, () => {
  if (errors.value.styles) errors.value = { ...errors.value, styles: undefined }
  if (!Object.values(errors.value).some(Boolean)) formError.value = ''
}, { deep: true })

const dirty = computed(() =>
  Boolean(file.value) || form.value.alt.trim() !== '' || form.value.styles.length > 0 || !form.value.is_visible
)
const { leaveOpen, stayButton, stay, leaveAnyway } = useLeaveGuard(dirty)

async function focusFirstError() {
  await nextTick()
  if (errors.value.file) {
    // Le champ de fichier est remplacé par l'aperçu quand une photo est choisie : on place alors le focus sur le message.
    ;(document.getElementById('g-file') ?? document.getElementById('g-file-error'))?.focus()
    return
  }
  document.getElementById(errors.value.alt ? 'g-alt' : 'g-style-nude')?.focus()
}

async function submit() {
  if (saving.value) return
  formError.value = ''
  added.value = ''

  const found = validateGalleryForm(form.value, { requireFile: true, hasFile: Boolean(file.value) })
  errors.value = found
  if (Object.values(errors.value).some(Boolean)) {
    formError.value = 'Vérifiez les champs signalés.'
    await focusFirstError()
    return
  }

  saving.value = true
  try {
    await gallery.create({ file: file.value as File, alt: form.value.alt, styles: form.value.styles, is_visible: form.value.is_visible })

    added.value = form.value.is_visible
      ? 'Photo ajoutée à la galerie. Vous pouvez en ajouter une autre.'
      : 'Photo ajoutée, mais masquée sur le site. Vous pouvez en ajouter une autre.'
    form.value = { alt: '', styles: [], is_visible: true }
    clearFile()
    errors.value = {}

    await nextTick()
    document.getElementById('g-file')?.focus()
  } catch (error) {
    if (error instanceof AdminApiError && error.status === 422 && Object.keys(error.fieldErrors).length > 0) {
      errors.value = mapGalleryApiErrors(error.fieldErrors)
      formError.value = error.message || 'Vérifiez les champs signalés.'
      await focusFirstError()
    } else if (error instanceof AdminApiError && error.status === 413) {
      errors.value = { file: 'La photo est trop lourde pour le serveur. Choisissez une photo plus légère.' }
      formError.value = 'La photo n’a pas été envoyée.'
      await focusFirstError()
    } else {
      formError.value = error instanceof Error ? error.message : 'La photo n’a pas pu être ajoutée.'
    }
  } finally {
    saving.value = false
  }
}

onBeforeUnmount(revokePreview)
</script>

<template>
  <div>
    <NuxtLink :to="adminPath('/galerie')" class="ad-back">
      <AdminIcon name="back" :size="18" />
      Toute la galerie
    </NuxtLink>

    <header class="ad-head">
      <div>
        <p class="ad-eyebrow">Galerie</p>
        <h1 class="ad-title">Ajouter une <em>photo.</em></h1>
        <p class="ad-lead">Une photo de vos réalisations, une à la fois.</p>
      </div>
    </header>

    <div v-if="!isAdmin" class="ad-card ad-empty">
      <h2>Réservé au gérant</h2>
      <p>Seul le gérant peut ajouter des photos à la galerie.</p>
      <NuxtLink :to="adminPath()" class="ad-btn ad-btn-secondary">Retour au tableau de bord</NuxtLink>
    </div>

    <form v-else class="ad-new" novalidate :aria-busy="saving" @submit.prevent="submit">
      <p v-if="added" class="ad-alert ad-alert-ok" role="status">
        {{ added }}
        <NuxtLink :to="adminPath('/galerie')" class="ad-inline-link">Voir la galerie</NuxtLink>
      </p>
      <p v-if="formError" class="ad-alert ad-alert-error" role="alert">{{ formError }}</p>

      <div class="ad-card ad-card-pad">
        <div class="ad-field" :class="{ 'has-error': errors.file }">
          <span class="ad-label" id="g-file-label">Photo</span>

          <template v-if="previewUrl">
            <div class="ad-preview ad-gal-preview">
              <img :src="previewUrl" :alt="form.alt || 'Aperçu de la photo choisie'">
            </div>
            <div class="ad-preview-actions">
              <label class="ad-btn ad-btn-secondary ad-btn-sm">
                <AdminIcon name="upload" :size="16" />
                Choisir une autre photo
                <input type="file" accept="image/jpeg,image/png,image/webp" @change="onFileInput">
              </label>
              <button type="button" class="ad-btn ad-btn-danger ad-btn-sm" @click="clearFile">
                <AdminIcon name="trash" :size="16" />
                Retirer
              </button>
            </div>
          </template>

          <label
            v-else
            class="ad-drop"
            :class="{ 'is-over': dragOver }"
            @dragover.prevent="dragOver = true"
            @dragleave="dragOver = false"
            @drop.prevent="onDrop"
          >
            <input
              id="g-file"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              aria-labelledby="g-file-label"
              :aria-invalid="Boolean(errors.file)"
              :aria-describedby="errors.file ? 'g-file-error' : 'g-file-hint'"
              @change="onFileInput"
            >
            <AdminIcon name="upload" :size="28" />
            <strong>Choisir une photo</strong>
            <small>ou la glisser ici · JPG, PNG ou WebP, {{ MAX_GALLERY_IMAGE_MB }} Mo maximum</small>
          </label>

          <p v-if="errors.file" id="g-file-error" class="ad-error" role="alert" tabindex="-1">{{ errors.file }}</p>
          <p v-else id="g-file-hint" class="ad-hint">De préférence verticale.</p>
        </div>

        <AdminGalleryFields v-model="form" :errors="errors" />
      </div>

      <div class="ad-new-actions">
        <button type="submit" class="ad-btn ad-btn-primary" :disabled="saving">
          {{ saving ? 'Envoi de la photo…' : 'Ajouter à la galerie' }}
        </button>
        <NuxtLink :to="adminPath('/galerie')" class="ad-btn ad-btn-secondary">Annuler</NuxtLink>
      </div>
    </form>

    <div v-if="leaveOpen" class="ad-modal-back" @click.self="stay">
      <div class="ad-modal" role="dialog" aria-modal="true" aria-labelledby="ad-leave-title">
        <h2 id="ad-leave-title">Quitter sans ajouter la photo ?</h2>
        <p>Cette photo n’est pas encore ajoutée à la galerie. Si vous quittez, elle sera perdue.</p>
        <div class="ad-modal-actions">
          <button ref="stayButton" type="button" class="ad-btn ad-btn-secondary" @click="stay">Rester ici</button>
          <button type="button" class="ad-btn ad-btn-danger" @click="leaveAnyway">Quitter sans ajouter</button>
        </div>
      </div>
    </div>
  </div>
</template>

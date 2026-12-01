<script setup lang="ts">
import { ACCEPTED_IMAGE_TYPES, MAX_IMAGE_MB } from '~/services/admin-api'
import type { ArticleFormErrors, ArticleFormValues } from '~/types/admin'

const form = defineModel<ArticleFormValues>({ required: true })

const props = defineProps<{
  errors: ArticleFormErrors
  /** Photo déjà enregistrée (page de modification). */
  existingImage: string | null
  /** Nouveau article : l'adresse de la page suit le titre tant qu'on ne la modifie pas. */
  isNew: boolean
}>()

/* ---------- Adresse de la page ---------- */

const slugTouched = ref(false)

watch(() => form.value.title, (title) => {
  if (props.isNew && !slugTouched.value) form.value.slug = slugifyTitle(title)
})

function onSlugInput() {
  slugTouched.value = true
}

/* ---------- Catégories ---------- */

const categories = computed(() => {
  const current = form.value.category.trim()
  return current && !ARTICLE_CATEGORIES.includes(current) ? [...ARTICLE_CATEGORIES, current] : ARTICLE_CATEGORIES
})

/* ---------- Texte ---------- */

const mode = ref<'write' | 'preview'>('write')
const textarea = ref<HTMLTextAreaElement | null>(null)
const bodyLength = computed(() => form.value.body.trim().length)

function selectAfterUpdate(start: number, end: number) {
  nextTick(() => {
    textarea.value?.focus()
    textarea.value?.setSelectionRange(start, end)
  })
}

/** Titre ou liste : met (ou retire) le signe « ## » ou « - » au début des lignes touchées. Gras : entoure la sélection de ** **. */
function format(kind: 'h2' | 'ul' | 'bold') {
  const element = textarea.value
  if (!element) return

  const value = form.value.body
  const start = element.selectionStart
  const end = element.selectionEnd

  if (kind === 'bold') {
    const selected = value.slice(start, end) || 'texte en gras'
    form.value.body = `${value.slice(0, start)}**${selected}**${value.slice(end)}`
    selectAfterUpdate(start + 2, start + 2 + selected.length)
    return
  }

  const prefix = kind === 'h2' ? '## ' : '- '
  const lineStart = value.lastIndexOf('\n', start - 1) + 1
  const nextBreak = value.indexOf('\n', end)
  const lineEnd = nextBreak === -1 ? value.length : nextBreak
  const lines = value.slice(lineStart, lineEnd).split('\n')
  const allMarked = lines.every(line => line.startsWith(prefix))
  const changed = lines
    .map(line => (allMarked ? line.slice(prefix.length) : `${prefix}${line.replace(/^(#{1,3}\s+|[-*•]\s+)/, '')}`))
    .join('\n')

  form.value.body = `${value.slice(0, lineStart)}${changed}${value.slice(lineEnd)}`
  selectAfterUpdate(lineStart, lineStart + changed.length)
}

/* ---------- Photo ---------- */

const previewUrl = ref('')
const dragOver = ref(false)
const fileError = ref('')

function revokePreview() {
  if (previewUrl.value) URL.revokeObjectURL(previewUrl.value)
  previewUrl.value = ''
}

const shownImage = computed(() => previewUrl.value || (form.value.remove_image ? '' : props.existingImage ?? ''))
const hasImage = computed(() => Boolean(shownImage.value))
const imageProblem = computed(() => props.errors.image || fileError.value)

function chooseFile(chosen: File | undefined) {
  fileError.value = ''
  if (!chosen) return

  if (!ACCEPTED_IMAGE_TYPES.includes(chosen.type)) {
    fileError.value = 'Format non accepté. Utilisez une photo JPG, PNG ou WebP.'
    return
  }

  if (chosen.size > MAX_IMAGE_MB * 1024 * 1024) {
    fileError.value = `La photo est trop lourde (maximum ${MAX_IMAGE_MB} Mo).`
    return
  }

  revokePreview()
  previewUrl.value = URL.createObjectURL(chosen)
  form.value.image_file = chosen
  form.value.remove_image = false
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

function removeImage() {
  revokePreview()
  fileError.value = ''
  form.value.image_file = null
  // Une photo déjà enregistrée sera retirée à l'enregistrement.
  form.value.remove_image = Boolean(props.existingImage)
  if (!props.existingImage) form.value.image_alt = ''
}

function restoreImage() {
  form.value.remove_image = false
}

onBeforeUnmount(revokePreview)

/** Un nouveau fichier ou un retrait déjà décidé par la page (par exemple après un enregistrement) vide l'aperçu. */
watch(() => form.value.image_file, (file) => {
  if (!file) revokePreview()
})

/* ---------- Publication ---------- */

const published = computed({
  get: () => form.value.status === 'published',
  set: (value: boolean) => {
    form.value.status = value ? 'published' : 'draft'
    if (value && !form.value.published_at) form.value.published_at = todayIso()
  }
})
</script>

<template>
  <div class="ad-article-form">
    <!-- L’article -->
    <div class="ad-card ad-card-pad">
      <h2 class="ad-card-title">L’article</h2>

      <div class="ad-field" :class="{ 'has-error': errors.title }">
        <label class="ad-label" for="a-title">Titre</label>
        <input
          id="a-title"
          v-model="form.title"
          class="ad-input"
          type="text"
          :maxlength="ARTICLE_LIMITS.title + 20"
          autocomplete="off"
          :aria-invalid="Boolean(errors.title)"
          :aria-describedby="errors.title ? 'a-title-error' : undefined"
        >
        <p v-if="errors.title" id="a-title-error" class="ad-error" role="alert">{{ errors.title }}</p>
      </div>

      <div class="ad-grid-2">
        <div class="ad-field" :class="{ 'has-error': errors.category }">
          <label class="ad-label" for="a-category">Catégorie</label>
          <select
            id="a-category"
            v-model="form.category"
            class="ad-select ad-select-full"
            :aria-invalid="Boolean(errors.category)"
            :aria-describedby="errors.category ? 'a-category-error' : undefined"
          >
            <option value="" disabled>Choisir…</option>
            <option v-for="category in categories" :key="category" :value="category">{{ category }}</option>
          </select>
          <p v-if="errors.category" id="a-category-error" class="ad-error" role="alert">{{ errors.category }}</p>
        </div>

        <div class="ad-field" :class="{ 'has-error': errors.slug }">
          <label class="ad-label" for="a-slug">Adresse de la page</label>
          <div class="ad-slug">
            <span aria-hidden="true">/conseils/</span>
            <input
              id="a-slug"
              v-model="form.slug"
              class="ad-input"
              type="text"
              autocomplete="off"
              autocapitalize="off"
              spellcheck="false"
              :aria-invalid="Boolean(errors.slug)"
              :aria-describedby="errors.slug ? 'a-slug-error' : 'a-slug-hint'"
              @input="onSlugInput"
            >
          </div>
          <p v-if="errors.slug" id="a-slug-error" class="ad-error" role="alert">{{ errors.slug }}</p>
          <p v-else id="a-slug-hint" class="ad-hint">
            {{ isNew ? 'Elle se remplit toute seule à partir du titre.' : 'La changer casse les anciens liens vers cet article.' }}
          </p>
        </div>
      </div>

      <div class="ad-field" :class="{ 'has-error': errors.excerpt }">
        <label class="ad-label" for="a-excerpt">Résumé</label>
        <textarea
          id="a-excerpt"
          v-model="form.excerpt"
          class="ad-textarea ad-textarea-short"
          rows="3"
          :aria-invalid="Boolean(errors.excerpt)"
          :aria-describedby="errors.excerpt ? 'a-excerpt-error' : 'a-excerpt-hint'"
        />
        <p v-if="errors.excerpt" id="a-excerpt-error" class="ad-error" role="alert">{{ errors.excerpt }}</p>
        <p v-else id="a-excerpt-hint" class="ad-hint">
          Affiché sur la carte.
          <span :class="{ 'ad-over': form.excerpt.trim().length > ARTICLE_LIMITS.excerpt }">{{ form.excerpt.trim().length }} / {{ ARTICLE_LIMITS.excerpt }}</span>
        </p>
      </div>
    </div>

    <!-- Le texte -->
    <div class="ad-card ad-card-pad">
      <h2 class="ad-card-title">Le texte</h2>

      <div class="ad-editor-bar">
        <div class="ad-chips" role="group" aria-label="Écrire ou voir l’aperçu">
          <button type="button" class="ad-chip" :class="{ 'is-active': mode === 'write' }" :aria-pressed="mode === 'write'" @click="mode = 'write'">Écrire</button>
          <button type="button" class="ad-chip" :class="{ 'is-active': mode === 'preview' }" :aria-pressed="mode === 'preview'" @click="mode = 'preview'">Aperçu</button>
        </div>

        <div v-if="mode === 'write'" class="ad-editor-tools" role="group" aria-label="Mise en forme">
          <button type="button" class="ad-btn ad-btn-secondary ad-btn-sm" @click="format('h2')">Titre</button>
          <button type="button" class="ad-btn ad-btn-secondary ad-btn-sm" @click="format('ul')">Liste</button>
          <button type="button" class="ad-btn ad-btn-secondary ad-btn-sm" @click="format('bold')"><strong>Gras</strong></button>
        </div>
      </div>

      <div class="ad-field" :class="{ 'has-error': errors.body }">
        <label class="ad-label ad-sr-label" for="a-body">Texte de l’article</label>

        <textarea
          v-show="mode === 'write'"
          id="a-body"
          ref="textarea"
          v-model="form.body"
          class="ad-textarea ad-body-input"
          rows="14"
          :aria-invalid="Boolean(errors.body)"
          :aria-describedby="errors.body ? 'a-body-error' : 'a-body-hint'"
        />

        <div v-if="mode === 'preview'" class="ad-article-preview" aria-live="polite">
          <ArticleBody v-if="form.body.trim()" :body="form.body" />
          <p v-else class="ad-hint">Rien à voir pour l’instant : écrivez le texte d’abord.</p>
        </div>

        <p v-if="errors.body" id="a-body-error" class="ad-error" role="alert">{{ errors.body }}</p>
        <p v-else id="a-body-hint" class="ad-hint">
          Une ligne vide entre deux paragraphes.
          <span :class="{ 'ad-over': bodyLength > ARTICLE_LIMITS.body }">{{ bodyLength }} / {{ ARTICLE_LIMITS.body }}</span>
        </p>
      </div>

      <details class="ad-help">
        <summary>Comment mettre en forme ?</summary>
        <ul>
          <li><code>## Un titre</code> : un titre de partie.</li>
          <li><code>### Un sous-titre</code> : un sous-titre.</li>
          <li><code>- Un point</code> : une liste à puces (un tiret par ligne). <code>1. Une étape</code> : une liste numérotée.</li>
          <li><code>**mot**</code> : du texte en gras.</li>
        </ul>
      </details>
    </div>

    <!-- Photo -->
    <div class="ad-card ad-card-pad">
      <h2 class="ad-card-title">Photo <small>(facultatif)</small></h2>

      <template v-if="hasImage">
        <div class="ad-preview ad-article-photo">
          <img :src="shownImage" :alt="form.image_alt || 'Aperçu de la photo de l’article'">
        </div>

        <div class="ad-preview-actions">
          <label class="ad-btn ad-btn-secondary ad-btn-sm">
            <AdminIcon name="upload" :size="16" />
            Changer la photo
            <input type="file" accept="image/jpeg,image/png,image/webp" @change="onFileInput">
          </label>
          <button type="button" class="ad-btn ad-btn-danger ad-btn-sm" @click="removeImage">
            <AdminIcon name="trash" :size="16" />
            Retirer
          </button>
        </div>

        <div class="ad-field" :class="{ 'has-error': errors.image_alt }">
          <label class="ad-label" for="a-alt">Description de la photo</label>
          <input
            id="a-alt"
            v-model="form.image_alt"
            class="ad-input"
            type="text"
            :maxlength="ARTICLE_LIMITS.alt + 20"
            autocomplete="off"
            :aria-invalid="Boolean(errors.image_alt)"
            :aria-describedby="errors.image_alt ? 'a-alt-error' : 'a-alt-hint'"
          >
          <p v-if="errors.image_alt" id="a-alt-error" class="ad-error" role="alert">{{ errors.image_alt }}</p>
          <p v-else id="a-alt-hint" class="ad-hint">Ce qu’on voit sur la photo, en quelques mots.</p>
        </div>
      </template>

      <template v-else>
        <label
          class="ad-drop"
          :class="{ 'is-over': dragOver }"
          @dragover.prevent="dragOver = true"
          @dragleave="dragOver = false"
          @drop.prevent="onDrop"
        >
          <input
            id="a-file"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            :aria-invalid="Boolean(imageProblem)"
            :aria-describedby="imageProblem ? 'a-file-error' : 'a-file-hint'"
            @change="onFileInput"
          >
          <AdminIcon name="upload" :size="28" />
          <strong>Choisir une photo</strong>
          <small>ou la glisser ici · JPG, PNG ou WebP, {{ MAX_IMAGE_MB }} Mo maximum</small>
        </label>
        <button v-if="form.remove_image && existingImage" type="button" class="ad-btn ad-btn-secondary ad-btn-sm" @click="restoreImage">
          Garder la photo actuelle
        </button>
        <p id="a-file-hint" class="ad-hint">Sans photo, le site affiche celle du salon.</p>
      </template>

      <p v-if="imageProblem" id="a-file-error" class="ad-error" role="alert" tabindex="-1">{{ imageProblem }}</p>
    </div>

    <!-- Publication -->
    <div class="ad-card ad-card-pad">
      <h2 class="ad-card-title">Affichage sur le site</h2>

      <label class="ad-switch">
        <span class="ad-switch-text">
          <strong>Afficher sur le site</strong>
          <small>{{ published ? 'Les clients peuvent lire cet article.' : 'Masqué : seule l’équipe le voit ici.' }}</small>
        </span>
        <input v-model="published" type="checkbox">
        <span class="ad-switch-track" aria-hidden="true" />
      </label>

      <div v-if="published" class="ad-field ad-date-field" :class="{ 'has-error': errors.published_at }">
        <label class="ad-label" for="a-date">Date de publication</label>
        <input
          id="a-date"
          v-model="form.published_at"
          class="ad-input"
          type="date"
          :aria-invalid="Boolean(errors.published_at)"
          :aria-describedby="errors.published_at ? 'a-date-error' : undefined"
        >
        <p v-if="errors.published_at" id="a-date-error" class="ad-error" role="alert">{{ errors.published_at }}</p>
      </div>
    </div>
  </div>
</template>

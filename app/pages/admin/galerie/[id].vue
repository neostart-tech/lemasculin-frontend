<script setup lang="ts">
import { AdminApiError, useAdminApi } from '~/services/admin-api'
import type { AdminGalleryPhoto } from '~/types/admin'
import type { GalleryStyle } from '~/data/gallery'

definePageMeta({ layout: 'admin' })
useSeoMeta({ title: 'Modifier une photo' })

const route = useRoute()
const router = useRouter()
const { user } = useAuth()
const { gallery } = useAdminApi()

const isAdmin = computed(() => user.value?.role === 'admin')
const flash = useState<string>('ad-flash', () => '')

const id = computed(() => Number(route.params.id))
const photo = ref<AdminGalleryPhoto | null>(null)
const form = ref<{ alt: string; styles: GalleryStyle[]; is_visible: boolean }>({ alt: '', styles: [], is_visible: true })
const loading = ref(true)
const notFound = ref(false)
const loadError = ref('')
const errors = ref<{ alt?: string; styles?: string }>({})
const formError = ref('')
const saving = ref(false)

function sameStyles(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every(style => b.includes(style))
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

const dirty = computed(() => {
  const current = photo.value
  if (!current) return false
  return form.value.alt.trim() !== current.alt || !sameStyles(form.value.styles, current.styles) || form.value.is_visible !== current.is_visible
})

async function load() {
  loading.value = true
  notFound.value = false
  loadError.value = ''

  if (!Number.isInteger(id.value) || id.value <= 0) {
    notFound.value = true
    loading.value = false
    return
  }

  try {
    // Le contrat n'a pas de route « une photo » : on la cherche dans la liste.
    const found = (await gallery.list()).find(item => item.id === id.value)
    if (!found) {
      notFound.value = true
    } else {
      photo.value = found
      form.value = { alt: found.alt, styles: [...found.styles], is_visible: found.is_visible }
    }
  } catch (error) {
    loadError.value = error instanceof Error ? error.message : 'La photo ne peut pas être chargée.'
  } finally {
    loading.value = false
  }
}

async function focusFirstError() {
  await nextTick()
  document.getElementById(errors.value.alt ? 'g-alt' : 'g-style-nude')?.focus()
}

async function submit() {
  const current = photo.value
  if (!current || saving.value) return
  formError.value = ''

  errors.value = validateGalleryForm(form.value, { requireFile: false, hasFile: true })
  if (Object.keys(errors.value).length > 0) {
    formError.value = 'Vérifiez les champs signalés.'
    await focusFirstError()
    return
  }

  // Seulement ce qui change.
  const patch: { alt?: string; styles?: GalleryStyle[]; is_visible?: boolean } = {}
  if (form.value.alt.trim() !== current.alt) patch.alt = form.value.alt.trim()
  if (!sameStyles(form.value.styles, current.styles)) patch.styles = form.value.styles
  if (form.value.is_visible !== current.is_visible) patch.is_visible = form.value.is_visible

  saving.value = true
  try {
    await gallery.update(current.id, patch)
    flash.value = 'Photo modifiée.'
    allowLeave()
    await router.push(adminPath('/galerie'))
  } catch (error) {
    if (error instanceof AdminApiError && error.status === 422 && Object.keys(error.fieldErrors).length > 0) {
      errors.value = mapGalleryApiErrors(error.fieldErrors)
      formError.value = error.message || 'Vérifiez les champs signalés.'
      await focusFirstError()
    } else {
      formError.value = error instanceof Error ? error.message : 'La photo n’a pas pu être modifiée.'
    }
  } finally {
    saving.value = false
  }
}

const { leaveOpen, stayButton, stay, leaveAnyway, allowLeave } = useLeaveGuard(dirty)

/* ---------- Supprimer ---------- */

const confirmRemove = ref(false)
const keepButton = ref<HTMLButtonElement | null>(null)

function askRemove() {
  confirmRemove.value = true
  nextTick(() => keepButton.value?.focus())
}

function closeRemove() {
  confirmRemove.value = false
  nextTick(() => document.getElementById('g-remove')?.focus())
}

async function doRemove() {
  const current = photo.value
  if (!current || saving.value) return

  saving.value = true
  confirmRemove.value = false
  try {
    await gallery.remove(current.id)
    flash.value = 'Photo supprimée de la galerie.'
    allowLeave()
    await router.push(adminPath('/galerie'))
  } catch (error) {
    formError.value = error instanceof Error ? error.message : 'La photo n’a pas pu être supprimée.'
  } finally {
    saving.value = false
  }
}

function closeOnEscape(event: KeyboardEvent) {
  if (event.key === 'Escape' && confirmRemove.value) closeRemove()
}

onMounted(() => {
  window.addEventListener('keydown', closeOnEscape)
  if (isAdmin.value) void load()
  else loading.value = false
})
onBeforeUnmount(() => window.removeEventListener('keydown', closeOnEscape))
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
        <h1 class="ad-title">Modifier la <em>photo.</em></h1>
      </div>
    </header>

    <div v-if="!isAdmin" class="ad-card ad-empty">
      <h2>Réservé au gérant</h2>
      <p>Seul le gérant peut modifier la galerie du site.</p>
      <NuxtLink :to="adminPath()" class="ad-btn ad-btn-secondary">Retour au tableau de bord</NuxtLink>
    </div>

    <p v-else-if="loading" class="ad-loading">Chargement de la photo…</p>

    <div v-else-if="loadError" class="ad-card ad-card-pad">
      <p class="ad-alert ad-alert-error" role="alert">{{ loadError }}</p>
      <div><button type="button" class="ad-btn ad-btn-secondary" @click="load">Réessayer</button></div>
    </div>

    <div v-else-if="notFound || !photo" class="ad-card ad-empty">
      <h2>Photo introuvable</h2>
      <p>Cette photo n’existe pas ou a été supprimée de la galerie.</p>
      <NuxtLink :to="adminPath('/galerie')" class="ad-btn ad-btn-secondary">Retour à la galerie</NuxtLink>
    </div>

    <form v-else class="ad-gal-edit" novalidate @submit.prevent="submit">
      <p v-if="formError" class="ad-alert ad-alert-error" role="alert">{{ formError }}</p>

      <div class="ad-card ad-card-pad ad-gal-edit-photo">
        <div class="ad-preview ad-gal-preview">
          <img
            :src="photo.src"
            :srcset="photo.srcset || undefined"
            sizes="(max-width: 900px) 90vw, 320px"
            :width="photo.width"
            :height="photo.height"
            :alt="photo.alt || 'Photo sans description'"
          >
        </div>
        <p class="ad-hint">Pour changer l’image, retirez la photo et ajoutez-en une autre.</p>
      </div>

      <div class="ad-card ad-card-pad">
        <AdminGalleryFields v-model="form" :errors="errors" />
      </div>

      <div class="ad-new-actions">
        <button type="submit" class="ad-btn ad-btn-primary" :disabled="saving || !dirty">
          {{ saving ? 'Enregistrement…' : 'Enregistrer' }}
        </button>
        <NuxtLink :to="adminPath('/galerie')" class="ad-btn ad-btn-secondary">Annuler</NuxtLink>
        <button id="g-remove" type="button" class="ad-btn ad-btn-danger ad-push" :disabled="saving" @click="askRemove">
          <AdminIcon name="trash" :size="18" />
          Supprimer de la galerie
        </button>
      </div>
    </form>

    <div v-if="confirmRemove && photo" class="ad-modal-back" @click.self="closeRemove">
      <div class="ad-modal" role="dialog" aria-modal="true" aria-labelledby="ad-remove-title">
        <h2 id="ad-remove-title">Supprimer cette photo de la galerie ?</h2>
        <img class="ad-modal-thumb" :src="photo.src" alt="">
        <p>La photo sera supprimée de la galerie. Si vous voulez seulement qu’elle ne s’affiche plus sur le site, décochez « Afficher sur le site » à la place.</p>
        <div class="ad-modal-actions">
          <button ref="keepButton" type="button" class="ad-btn ad-btn-secondary" @click="closeRemove">Garder la photo</button>
          <button type="button" class="ad-btn ad-btn-danger" @click="doRemove">Supprimer la photo</button>
        </div>
      </div>
    </div>

    <div v-if="leaveOpen" class="ad-modal-back" @click.self="stay">
      <div class="ad-modal" role="dialog" aria-modal="true" aria-labelledby="ad-leave-title">
        <h2 id="ad-leave-title">Quitter sans enregistrer ?</h2>
        <p>Vos modifications de cette photo ne sont pas enregistrées. Si vous quittez, elles seront perdues.</p>
        <div class="ad-modal-actions">
          <button ref="stayButton" type="button" class="ad-btn ad-btn-secondary" @click="stay">Rester ici</button>
          <button type="button" class="ad-btn ad-btn-danger" @click="leaveAnyway">Quitter sans enregistrer</button>
        </div>
      </div>
    </div>
  </div>
</template>

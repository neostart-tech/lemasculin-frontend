<script setup lang="ts">
import { useAdminApi } from '~/services/admin-api'
import type { AdminGalleryPhoto } from '~/types/admin'

definePageMeta({ layout: 'admin' })
useSeoMeta({ title: 'Galerie' })

type Visibility = '' | 'visibles' | 'masquees'

const route = useRoute()
const router = useRouter()
const { user } = useAuth()
const { gallery } = useAdminApi()

// Gérant seulement (tableau des rôles du contrat). La vraie protection reste côté API (403).
const isAdmin = computed(() => user.value?.role === 'admin')

// Message laissé par une autre page (par exemple « Photo modifiée »), affiché une seule fois.
const flash = useState<string>('ad-flash', () => '')
const notice = ref(flash.value)
flash.value = ''

const items = ref<AdminGalleryPhoto[]>([])
const loading = ref(true)
const errorMessage = ref('')
const actionError = ref('')
const busy = ref(false)

function queryValue(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

const visibility = computed<Visibility>(() => {
  const value = queryValue(route.query.affichage)
  return value === 'visibles' || value === 'masquees' ? value : ''
})

const filtered = computed(() =>
  items.value.filter((photo) => {
    if (visibility.value === 'visibles' && !photo.is_visible) return false
    if (visibility.value === 'masquees' && photo.is_visible) return false
    return true
  })
)

const hasFilter = computed(() => Boolean(visibility.value))
const visibleCount = computed(() => items.value.filter(photo => photo.is_visible).length)
const hiddenCount = computed(() => items.value.length - visibleCount.value)

function setFilter(next: { affichage: Visibility }) {
  router.replace({ query: next.affichage ? { affichage: next.affichage } : {} })
}

async function load() {
  loading.value = true
  errorMessage.value = ''

  try {
    items.value = await gallery.list()
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : 'La galerie ne peut pas être chargée.'
  } finally {
    loading.value = false
  }
}

function labelOf(photo: AdminGalleryPhoto): string {
  return `la photo n°${photo.position}`
}

/* ---------- Ordre ---------- */

// L'ordre est celui de toute la galerie : on ne le change que quand on la voit en entier.
const canMove = computed(() => !hasFilter.value)

async function move(photo: AdminGalleryPhoto, step: -1 | 1) {
  const index = items.value.findIndex(item => item.id === photo.id)
  const target = index + step
  if (busy.value || index === -1 || target < 0 || target >= items.value.length) return

  const previous = items.value.map(item => item.id)
  const next = [...previous]
  next.splice(index, 1)
  next.splice(target, 0, photo.id)

  busy.value = true
  actionError.value = ''
  notice.value = ''
  try {
    await gallery.reorder(next, previous)
    // On relit la galerie : c'est le serveur qui décide de l'ordre final.
    items.value = await gallery.list()
    notice.value = `${capitalize(labelOf(photo))} est maintenant en position ${target + 1}.`
  } catch (error) {
    actionError.value = error instanceof Error ? error.message : 'L’ordre n’a pas pu être changé.'
    try { items.value = await gallery.list() } catch { /* on garde l'affichage actuel */ }
  } finally {
    busy.value = false
  }

  await nextTick()
  document.querySelector<HTMLButtonElement>(`[data-move="${photo.id}-${step === -1 ? 'before' : 'after'}"]:not(:disabled)`)?.focus()
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

/* ---------- Visibilité ---------- */

async function toggleVisible(photo: AdminGalleryPhoto) {
  if (busy.value) return

  busy.value = true
  actionError.value = ''
  notice.value = ''
  const makeVisible = !photo.is_visible

  try {
    const updated = await gallery.update(photo.id, { is_visible: makeVisible })
    if (updated) items.value = items.value.map(item => (item.id === photo.id ? updated : item))
    else items.value = await gallery.list()
    notice.value = makeVisible ? `${capitalize(labelOf(photo))} s’affiche de nouveau sur le site.` : `${capitalize(labelOf(photo))} est masquée sur le site.`
  } catch (error) {
    actionError.value = error instanceof Error ? error.message : 'La photo n’a pas pu être modifiée.'
  } finally {
    busy.value = false
  }

  await nextTick()
  document.querySelector<HTMLButtonElement>(`[data-toggle="${photo.id}"]`)?.focus()
}

/* ---------- Supprimer ---------- */

const removing = ref<AdminGalleryPhoto | null>(null)
const keepButton = ref<HTMLButtonElement | null>(null)
let removeTrigger: HTMLElement | null = null

function askRemove(photo: AdminGalleryPhoto, event: Event) {
  removeTrigger = event.currentTarget as HTMLElement
  removing.value = photo
  nextTick(() => keepButton.value?.focus())
}

function closeRemove() {
  removing.value = null
  nextTick(() => removeTrigger?.focus())
}

async function doRemove() {
  const photo = removing.value
  if (!photo || busy.value) return

  busy.value = true
  actionError.value = ''
  notice.value = ''
  removing.value = null

  try {
    await gallery.remove(photo.id)
    items.value = await gallery.list()
    notice.value = `${capitalize(labelOf(photo))} est supprimée de la galerie.`
  } catch (error) {
    actionError.value = error instanceof Error ? error.message : 'La photo n’a pas pu être supprimée.'
  } finally {
    busy.value = false
  }

  await nextTick()
  document.getElementById('gal-title')?.focus()
}

function closeOnEscape(event: KeyboardEvent) {
  if (event.key === 'Escape' && removing.value) closeRemove()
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
    <header class="ad-head">
      <div>
        <p class="ad-eyebrow">Contenu du site</p>
        <h1 id="gal-title" class="ad-title" tabindex="-1">Notre <em>galerie.</em></h1>
        <p class="ad-lead">Les photos affichées sur l’accueil du site.</p>
      </div>
      <NuxtLink v-if="isAdmin" :to="adminPath('/galerie/nouveau')" class="ad-btn ad-btn-primary">
        <AdminIcon name="plus" :size="18" />
        Ajouter une photo
      </NuxtLink>
    </header>

    <div v-if="!isAdmin" class="ad-card ad-empty">
      <h2>Réservé au gérant</h2>
      <p>Seul le gérant peut modifier la galerie du site.</p>
      <NuxtLink :to="adminPath()" class="ad-btn ad-btn-secondary">Retour au tableau de bord</NuxtLink>
    </div>

    <p v-else-if="loading" class="ad-loading">Chargement de la galerie…</p>

    <div v-else-if="errorMessage" class="ad-card ad-card-pad">
      <p class="ad-alert ad-alert-error" role="alert">{{ errorMessage }}</p>
      <div>
        <button type="button" class="ad-btn ad-btn-secondary" @click="load">Réessayer</button>
      </div>
    </div>

    <template v-else>
      <p v-if="notice" class="ad-alert ad-alert-ok" role="status">{{ notice }}</p>
      <p v-if="actionError" class="ad-alert ad-alert-error" role="alert">{{ actionError }}</p>

      <div v-if="items.length === 0" class="ad-card ad-empty">
        <h2>La galerie est vide</h2>
        <p>Aucune photo n’est enregistrée. Le site n’affiche pas la section « Nos réalisations » tant qu’il n’y en a pas.</p>
        <NuxtLink :to="adminPath('/galerie/nouveau')" class="ad-btn ad-btn-primary">
          <AdminIcon name="plus" :size="18" />
          Ajouter la première photo
        </NuxtLink>
      </div>

      <template v-else>
        <div class="ad-card ad-card-pad ad-gal-filters">
          <p class="ad-hint" role="status">
            {{ items.length }} photo{{ items.length > 1 ? 's' : '' }} · {{ visibleCount }} affichée{{ visibleCount > 1 ? 's' : '' }} sur le site<template v-if="hiddenCount"> · {{ hiddenCount }} masquée{{ hiddenCount > 1 ? 's' : '' }}</template>
          </p>

          <div v-if="hiddenCount > 0 || visibility" class="ad-chips" role="group" aria-label="Quelles photos afficher">
            <button type="button" class="ad-chip" :class="{ 'is-active': !visibility }" :aria-pressed="!visibility" @click="setFilter({ affichage: '' })">
              Toutes ({{ items.length }})
            </button>
            <button type="button" class="ad-chip" :class="{ 'is-active': visibility === 'masquees' }" :aria-pressed="visibility === 'masquees'" @click="setFilter({ affichage: 'masquees' })">
              Masquées ({{ hiddenCount }})
            </button>
          </div>

          <p v-if="hasFilter" class="ad-hint">Pour changer l’ordre des photos, affichez-les toutes (sans filtre).</p>
        </div>

        <div v-if="filtered.length === 0" class="ad-card ad-empty">
          <h2>Aucune photo pour ce filtre</h2>
          <p>Affichez toute la galerie pour les voir.</p>
          <button type="button" class="ad-btn ad-btn-secondary" @click="router.replace({ query: {} })">Voir toutes les photos</button>
        </div>

        <ul v-else class="ad-gal-grid">
          <li v-for="photo in filtered" :key="photo.id" class="ad-gal-card" :class="{ 'is-hidden': !photo.is_visible }">
            <div class="ad-gal-thumb">
              <img
                :src="photo.src"
                :srcset="photo.srcset || undefined"
                sizes="(max-width: 700px) 46vw, 220px"
                :width="photo.width"
                :height="photo.height"
                :alt="photo.alt || 'Photo sans description'"
                loading="lazy"
              >
              <span class="ad-gal-pos" aria-hidden="true">{{ photo.position }}</span>
              <span v-if="!photo.is_visible" class="ad-badge ad-badge-off ad-gal-badge">Masquée</span>
            </div>

            <div class="ad-gal-body">
              <p class="ad-gal-alt">{{ photo.alt || 'Sans description' }}</p>
              <p v-if="photo.styles.length" class="ad-gal-tags">
                <span v-for="style in photo.styles" :key="style" class="ad-tag">{{ styleLabel(style) }}</span>
              </p>
            </div>

            <div class="ad-gal-actions">
              <div v-if="canMove" class="ad-gal-move">
                <button
                  type="button"
                  class="ad-btn ad-btn-secondary ad-btn-icon"
                  :data-move="`${photo.id}-before`"
                  :disabled="busy || photo.position === 1"
                  :aria-label="`Déplacer ${labelOf(photo)} avant`"
                  @click="move(photo, -1)"
                >
                  <AdminIcon name="chevron-left" :size="18" />
                </button>
                <button
                  type="button"
                  class="ad-btn ad-btn-secondary ad-btn-icon"
                  :data-move="`${photo.id}-after`"
                  :disabled="busy || photo.position === items.length"
                  :aria-label="`Déplacer ${labelOf(photo)} après`"
                  @click="move(photo, 1)"
                >
                  <AdminIcon name="chevron-right" :size="18" />
                </button>
              </div>

              <NuxtLink :to="adminPath(`/galerie/${photo.id}`)" class="ad-btn ad-btn-secondary ad-btn-sm" :aria-label="`Modifier ${labelOf(photo)}`">
                <AdminIcon name="edit" :size="16" />
                <span class="ad-gal-edit-label">Modifier</span>
              </NuxtLink>

              <button
                type="button"
                class="ad-btn ad-btn-secondary ad-btn-icon"
                :data-toggle="photo.id"
                :disabled="busy"
                :aria-label="photo.is_visible ? `Masquer ${labelOf(photo)} du site` : `Afficher ${labelOf(photo)} sur le site`"
                @click="toggleVisible(photo)"
              >
                <AdminIcon :name="photo.is_visible ? 'eyeoff' : 'eye'" :size="18" />
              </button>

              <button
                type="button"
                class="ad-btn ad-btn-secondary ad-btn-icon"
                :disabled="busy"
                :aria-label="`Supprimer ${labelOf(photo)} de la galerie`"
                @click="askRemove(photo, $event)"
              >
                <AdminIcon name="trash" :size="18" />
              </button>
            </div>
          </li>
        </ul>
      </template>
    </template>

    <div v-if="removing" class="ad-modal-back" @click.self="closeRemove">
      <div class="ad-modal" role="dialog" aria-modal="true" aria-labelledby="ad-remove-title">
        <h2 id="ad-remove-title">Supprimer cette photo de la galerie ?</h2>
        <img class="ad-modal-thumb" :src="removing.src" alt="">
        <p>
          {{ capitalize(labelOf(removing)) }} sera supprimée de la galerie. Si vous voulez seulement qu’elle ne s’affiche plus sur le site, masquez-la plutôt : vous pourrez l’afficher de nouveau plus tard.
        </p>
        <div class="ad-modal-actions">
          <button ref="keepButton" type="button" class="ad-btn ad-btn-secondary" @click="closeRemove">Garder la photo</button>
          <button type="button" class="ad-btn ad-btn-danger" @click="doRemove">Supprimer la photo</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { AdminApiError, useAdminApi } from '~/services/admin-api'
import type { AdminReview } from '~/types/admin'
import { formatReviewDate } from '~/utils/reviews'
import { markReviewsSeen, readSeenReviewId } from '~/composables/useReviewsSeen'

definePageMeta({ layout: 'admin' })
useSeoMeta({ title: 'Avis' })

const { user } = useAuth()
const { reviews } = useAdminApi()

// Gérant seulement. La vraie protection reste côté API (403).
const isAdmin = computed(() => user.value?.role === 'admin')

const items = ref<AdminReview[]>([])
const loading = ref(true)
const errorMessage = ref('')
const notice = ref('')
const actionError = ref('')
const busyId = ref<number | null>(null)

// Avis arrivés depuis la dernière visite (retenu dans ce navigateur).
const lastSeen = ref(0)
const isNew = (review: AdminReview) => review.id > lastSeen.value
const newCount = computed(() => items.value.filter(isNew).length)

async function load() {
  loading.value = true
  errorMessage.value = ''

  try {
    lastSeen.value = readSeenReviewId()
    items.value = await reviews.list()
    markReviewsSeen(items.value.map(review => review.id))
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : 'Les avis ne peuvent pas être chargés.'
  } finally {
    loading.value = false
  }
}

/* ---------- Supprimer ---------- */

const removing = ref<AdminReview | null>(null)
const keepButton = ref<HTMLButtonElement | null>(null)
let removeTrigger: HTMLElement | null = null

function askRemove(review: AdminReview, event: Event) {
  removeTrigger = event.currentTarget as HTMLElement
  removing.value = review
  nextTick(() => keepButton.value?.focus())
}

function closeRemove() {
  removing.value = null
  nextTick(() => removeTrigger?.focus())
}

async function doRemove() {
  const review = removing.value
  if (!review || busyId.value !== null) return

  busyId.value = review.id
  actionError.value = ''
  notice.value = ''
  removing.value = null

  try {
    await reviews.remove(review.id)
    items.value = await reviews.list()
    notice.value = `L’avis de ${review.author} est supprimé.`
  } catch (error) {
    actionError.value = `L’avis de ${review.author} n’a pas pu être supprimé. ${error instanceof AdminApiError ? error.message : ''}`.trim()
  } finally {
    busyId.value = null
  }

  await nextTick()
  document.getElementById('rev-title')?.focus()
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
        <h1 id="rev-title" class="ad-title" tabindex="-1">Vos <em>avis.</em></h1>
        <p class="ad-lead">Écrits par les visiteuses, affichés sur l’accueil.</p>
      </div>
    </header>

    <div v-if="!isAdmin" class="ad-card ad-empty">
      <h2>Réservé au gérant</h2>
      <p>Seul le gérant peut relire et supprimer les avis du site.</p>
      <NuxtLink :to="adminPath()" class="ad-btn ad-btn-secondary">Retour au tableau de bord</NuxtLink>
    </div>

    <p v-else-if="loading" class="ad-loading">Chargement des avis…</p>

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
        <h2>Aucun avis pour l’instant</h2>
        <p>Les avis écrits sur le site apparaîtront ici.</p>
      </div>

      <section v-else class="ad-card ad-reviews" aria-label="Liste des avis">
        <p class="ad-hint ad-count" role="status">
          {{ items.length }} avis<template v-if="newCount > 0"> · {{ newCount }} nouveau{{ newCount > 1 ? 'x' : '' }}</template>
        </p>

        <div class="ad-table-wrap">
          <table class="ad-table">
            <thead>
              <tr>
                <th scope="col">Avis</th>
                <th scope="col">Reçu le</th>
                <th scope="col" class="ad-right">Action</th>
              </tr>
            </thead>

            <tbody>
              <tr v-for="review in items" :key="review.id">
                <td class="ad-cell-full">
                  <div class="ad-review-cell">
                    <strong>
                      {{ review.author }}<small v-if="review.service"> · {{ review.service }}</small>
                      <span v-if="isNew(review)" class="ad-tag">Nouveau</span>
                    </strong>
                    <p class="ad-review-quote">{{ review.quote }}</p>
                  </div>
                </td>

                <td data-label="Reçu le">
                  <span class="ad-hint">{{ formatReviewDate(review.created_at) || '—' }}</span>
                </td>

                <td class="ad-cell-full ad-right">
                  <div class="ad-actions">
                    <button
                      type="button"
                      class="ad-btn ad-btn-secondary ad-btn-sm"
                      :disabled="busyId !== null"
                      :aria-label="`Supprimer l’avis de ${review.author}`"
                      @click="askRemove(review, $event)"
                    >
                      <AdminIcon name="trash" :size="16" />
                      Supprimer
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </template>

    <div v-if="removing" class="ad-modal-back" @click.self="closeRemove">
      <div class="ad-modal" role="dialog" aria-modal="true" aria-labelledby="ad-remove-title">
        <h2 id="ad-remove-title">Supprimer cet avis ?</h2>
        <p>L’avis de {{ removing.author }} disparaîtra du site. Cette action est définitive.</p>
        <div class="ad-modal-actions">
          <button ref="keepButton" type="button" class="ad-btn ad-btn-secondary" @click="closeRemove">Garder l’avis</button>
          <button type="button" class="ad-btn ad-btn-danger" @click="doRemove">Supprimer</button>
        </div>
      </div>
    </div>
  </div>
</template>

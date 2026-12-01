<script setup lang="ts">
import { AdminApiError, useAdminApi } from '~/services/admin-api'
import type { AdminArticle } from '~/types/admin'

definePageMeta({ layout: 'admin' })
useSeoMeta({ title: 'Articles' })

type StatusFilter = '' | 'publies' | 'brouillons'

const route = useRoute()
const router = useRouter()
const { user } = useAuth()
const { articles } = useAdminApi()

// Gérant seulement (tableau des rôles du contrat). La vraie protection reste côté API (403).
const isAdmin = computed(() => user.value?.role === 'admin')

// Message laissé par une autre page (par exemple « Article enregistré »), affiché une seule fois.
const flash = useState<string>('ad-flash', () => '')
const notice = ref(flash.value)
flash.value = ''

const items = ref<AdminArticle[]>([])
const loading = ref(true)
const errorMessage = ref('')
const actionError = ref('')
const busyId = ref<number | null>(null)
const search = ref('')

const statusFilter = computed<StatusFilter>(() => {
  const value = typeof route.query.etat === 'string' ? route.query.etat : ''
  return value === 'publies' || value === 'brouillons' ? value : ''
})

const FILTERS: { id: StatusFilter; label: string }[] = [
  { id: '', label: 'Tous' },
  { id: 'publies', label: 'Affichés' },
  { id: 'brouillons', label: 'Masqués' }
]

function setFilter(id: StatusFilter) {
  router.replace({ query: id ? { etat: id } : {} })
}

function normalize(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
}

const filtered = computed(() => {
  const needle = normalize(search.value.trim())

  return items.value.filter((article) => {
    if (statusFilter.value === 'publies' && article.status !== 'published') return false
    if (statusFilter.value === 'brouillons' && article.status !== 'draft') return false
    if (needle && !normalize(`${article.title} ${article.category}`).includes(needle)) return false
    return true
  })
})

const hasFilter = computed(() => Boolean(statusFilter.value || search.value.trim()))
const publishedCount = computed(() => items.value.filter(article => article.status === 'published').length)
// Peu d’articles : pas besoin de recherche. Le filtre d'état n'apparaît que s'il y a des brouillons.
const showSearch = computed(() => items.value.length > 6 || Boolean(search.value.trim()))
const showStatus = computed(() => (items.value.length > 0 && publishedCount.value < items.value.length) || Boolean(statusFilter.value))

async function load() {
  loading.value = true
  errorMessage.value = ''

  try {
    items.value = await articles.list()
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : 'Les articles ne peuvent pas être chargés.'
  } finally {
    loading.value = false
  }
}

function canRead(article: AdminArticle): boolean {
  return article.status === 'published' && article.body.trim().length > 0
}

/** Premier message d'erreur utile d'une réponse 422 (sinon le message général). */
function readableError(error: unknown, fallback: string): string {
  if (error instanceof AdminApiError) {
    const first = Object.values(error.fieldErrors).flat()[0]
    return first || error.message || fallback
  }
  return error instanceof Error ? error.message : fallback
}

/* ---------- Afficher / masquer ---------- */

async function toggleStatus(article: AdminArticle) {
  if (busyId.value !== null) return

  busyId.value = article.id
  actionError.value = ''
  notice.value = ''
  const publish = article.status !== 'published'

  try {
    const updated = await articles.update(article.id, {
      status: publish ? 'published' : 'draft',
      published_at: publish ? (article.published_at ?? todayIso()) : article.published_at
    })
    if (updated) items.value = items.value.map(item => (item.id === article.id ? updated : item))
    else items.value = await articles.list()
    notice.value = publish ? `« ${article.title} » est affiché sur le site.` : `« ${article.title} » est masqué : il n’apparaît plus sur le site.`
  } catch (error) {
    actionError.value = `« ${article.title} » n’a pas pu être modifié. ${readableError(error, '')}`.trim()
  } finally {
    busyId.value = null
  }

  await nextTick()
  document.querySelector<HTMLButtonElement>(`[data-publish="${article.id}"]`)?.focus()
}

/* ---------- Supprimer ---------- */

const removing = ref<AdminArticle | null>(null)
const keepButton = ref<HTMLButtonElement | null>(null)
let removeTrigger: HTMLElement | null = null

function askRemove(article: AdminArticle, event: Event) {
  removeTrigger = event.currentTarget as HTMLElement
  removing.value = article
  nextTick(() => keepButton.value?.focus())
}

function closeRemove() {
  removing.value = null
  nextTick(() => removeTrigger?.focus())
}

async function doRemove() {
  const article = removing.value
  if (!article || busyId.value !== null) return

  busyId.value = article.id
  actionError.value = ''
  notice.value = ''
  removing.value = null

  try {
    await articles.remove(article.id)
    items.value = await articles.list()
    notice.value = `« ${article.title} » est supprimé.`
  } catch (error) {
    actionError.value = `« ${article.title} » n’a pas pu être supprimé. ${readableError(error, '')}`.trim()
  } finally {
    busyId.value = null
  }

  await nextTick()
  document.getElementById('art-title')?.focus()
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
        <h1 id="art-title" class="ad-title" tabindex="-1">Vos <em>articles.</em></h1>
        <p class="ad-lead">Les articles de la page Articles du site.</p>
      </div>
      <NuxtLink v-if="isAdmin" :to="adminPath('/conseils/nouveau')" class="ad-btn ad-btn-primary">
        <AdminIcon name="plus" :size="18" />
        Nouveau article
      </NuxtLink>
    </header>

    <div v-if="!isAdmin" class="ad-card ad-empty">
      <h2>Réservé au gérant</h2>
      <p>Seul le gérant peut modifier les articles du site.</p>
      <NuxtLink :to="adminPath()" class="ad-btn ad-btn-secondary">Retour au tableau de bord</NuxtLink>
    </div>

    <p v-else-if="loading" class="ad-loading">Chargement des articles…</p>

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
        <h2>Aucun article pour l’instant</h2>
        <p>Écrivez votre premier article : il s’affichera sur la page Articles dès que vous l’affichez.</p>
        <NuxtLink :to="adminPath('/conseils/nouveau')" class="ad-btn ad-btn-primary">
          <AdminIcon name="plus" :size="18" />
          Écrire le premier article
        </NuxtLink>
      </div>

      <section v-else class="ad-card ad-articles" aria-label="Liste des articles">
        <div v-if="showSearch || showStatus" class="ad-toolbar">
          <div v-if="showSearch" class="ad-search">
            <AdminIcon name="search" :size="18" />
            <input v-model="search" type="search" class="ad-input" placeholder="Rechercher un article" aria-label="Rechercher un article">
          </div>

          <div v-if="showStatus" class="ad-chips" role="group" aria-label="Quels articles afficher">
            <button
              v-for="filter in FILTERS"
              :key="filter.id"
              type="button"
              class="ad-chip"
              :class="{ 'is-active': statusFilter === filter.id }"
              :aria-pressed="statusFilter === filter.id"
              @click="setFilter(filter.id)"
            >
              {{ filter.label }}
            </button>
          </div>
        </div>

        <p class="ad-hint ad-count" role="status">
          {{ items.length }} article{{ items.length > 1 ? 's' : '' }} · {{ publishedCount }} affiché{{ publishedCount > 1 ? 's' : '' }} sur le site
        </p>

        <div v-if="filtered.length === 0" class="ad-empty">
          <h2>Aucun article à afficher.</h2>
          <p>Aucun article ne correspond à cette recherche. Essayez d’autres mots ou retirez le filtre.</p>
          <button v-if="hasFilter" type="button" class="ad-btn ad-btn-secondary" @click="search = ''; setFilter('')">Voir tous les articles</button>
        </div>

        <div v-else class="ad-table-wrap">
          <table class="ad-table">
            <thead>
              <tr>
                <th scope="col">Article</th>
                <th scope="col">État</th>
                <th scope="col" class="ad-right">Actions</th>
              </tr>
            </thead>

            <tbody>
              <tr v-for="article in filtered" :key="article.id">
                <td class="ad-cell-full">
                  <div class="ad-prod">
                    <img v-if="article.image" class="ad-thumb" :src="article.image" alt="" width="52" height="52" loading="lazy">
                    <span v-else class="ad-thumb ad-thumb-empty" aria-hidden="true">
                      <AdminIcon name="book" :size="22" />
                    </span>
                    <div>
                      <strong>{{ article.title }}</strong>
                      <small>{{ article.category || 'Sans catégorie' }}</small>
                    </div>
                  </div>
                </td>

                <td data-label="État">
                  <span class="ad-state">
                    <span class="ad-badge" :class="article.status === 'published' ? 'ad-badge-ok' : 'ad-badge-off'">
                      {{ articleStatusLabel(article.status) }}
                    </span>
                    <span v-if="article.published_at" class="ad-hint">{{ formatArticleDate(article.published_at) }}</span>
                    <span v-if="!article.body.trim()" class="ad-tag" title="Sans texte, la carte de l’article n’a pas de lien sur le site.">Texte à écrire</span>
                  </span>
                </td>

                <td class="ad-cell-full ad-right">
                  <div class="ad-actions">
                    <NuxtLink :to="adminPath(`/conseils/${article.id}`)" class="ad-btn ad-btn-secondary ad-btn-sm" :aria-label="`Modifier « ${article.title} »`">
                      <AdminIcon name="edit" :size="16" />
                      Modifier
                    </NuxtLink>
                    <button
                      type="button"
                      class="ad-btn ad-btn-secondary ad-btn-sm"
                      :data-publish="article.id"
                      :disabled="busyId !== null"
                      :aria-label="article.status === 'published' ? `Masquer « ${article.title} » du site` : `Afficher « ${article.title} » sur le site`"
                      @click="toggleStatus(article)"
                    >
                      <AdminIcon :name="article.status === 'published' ? 'eyeoff' : 'eye'" :size="16" />
                      {{ article.status === 'published' ? 'Masquer' : 'Afficher' }}
                    </button>
                    <NuxtLink
                      v-if="canRead(article)"
                      :to="`/conseils/${article.slug}`"
                      target="_blank"
                      class="ad-btn ad-btn-secondary ad-btn-sm ad-btn-icon"
                      :aria-label="`Voir « ${article.title} » sur le site (nouvel onglet)`"
                      :title="`Voir « ${article.title} » sur le site`"
                    >
                      <AdminIcon name="external" :size="16" />
                    </NuxtLink>
                    <button
                      type="button"
                      class="ad-btn ad-btn-secondary ad-btn-sm ad-btn-icon"
                      :disabled="busyId !== null"
                      :aria-label="`Supprimer « ${article.title} »`"
                      :title="`Supprimer « ${article.title} »`"
                      @click="askRemove(article, $event)"
                    >
                      <AdminIcon name="trash" :size="16" />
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
        <h2 id="ad-remove-title">Supprimer cet article ?</h2>
        <p>« {{ removing.title }} » sera supprimé définitivement. Si vous voulez seulement qu’il ne s’affiche plus sur le site, masquez-le plutôt.</p>
        <div class="ad-modal-actions">
          <button ref="keepButton" type="button" class="ad-btn ad-btn-secondary" @click="closeRemove">Garder l’article</button>
          <button type="button" class="ad-btn ad-btn-danger" @click="doRemove">Supprimer</button>
        </div>
      </div>
    </div>
  </div>
</template>

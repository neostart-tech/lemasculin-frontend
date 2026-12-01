<script setup lang="ts">
import { AdminApiError, useAdminApi } from '~/services/admin-api'
import type { AdminArticle, AdminArticleInput, ArticleFormErrors, ArticleFormValues } from '~/types/admin'

definePageMeta({ layout: 'admin' })
useSeoMeta({ title: 'Modifier un article' })

const route = useRoute()
const router = useRouter()
const { user } = useAuth()
const { articles } = useAdminApi()

const isAdmin = computed(() => user.value?.role === 'admin')
const flash = useState<string>('ad-flash', () => '')

const id = computed(() => Number(route.params.id))
const article = ref<AdminArticle | null>(null)
const form = ref<ArticleFormValues | null>(null)
const loading = ref(true)
const notFound = ref(false)
const loadError = ref('')
const errors = ref<ArticleFormErrors>({})
const formError = ref('')
const saving = ref(false)

function toForm(source: AdminArticle): ArticleFormValues {
  return {
    title: source.title,
    slug: source.slug,
    category: source.category,
    excerpt: source.excerpt,
    body: source.body,
    image_alt: source.image_alt,
    status: source.status,
    published_at: source.published_at ?? '',
    image_file: null,
    remove_image: false
  }
}

/** Ce qui a changé depuis l'ouverture de la page (seulement cela est envoyé). */
const changes = computed(() => {
  const current = article.value
  const value = form.value
  if (!current || !value) return []

  const changed: string[] = []
  if (value.title.trim() !== current.title) changed.push('title')
  if (value.slug.trim() !== current.slug) changed.push('slug')
  if (value.category.trim() !== current.category) changed.push('category')
  if (value.excerpt.trim() !== current.excerpt) changed.push('excerpt')
  if (value.body.trim() !== current.body.trim()) changed.push('body')
  if (value.status !== current.status) changed.push('status')
  if (value.published_at !== (current.published_at ?? '')) changed.push('published_at')
  if (value.image_file) changed.push('image')
  if (value.remove_image) changed.push('remove_image')
  if (current.image && !value.remove_image && !value.image_file && value.image_alt.trim() !== current.image_alt) changed.push('image_alt')
  if (value.image_file && value.image_alt.trim() !== current.image_alt) changed.push('image_alt')
  return changed
})
const dirty = computed(() => changes.value.length > 0)
const { leaveOpen, stayButton, stay, leaveAnyway, allowLeave } = useLeaveGuard(dirty)

const canRead = computed(() => article.value?.status === 'published' && Boolean(article.value.body.trim()))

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
    // Le contrat n'a pas de route « un seul article » : on le cherche dans la liste.
    const found = (await articles.list()).find(item => item.id === id.value)
    if (!found) {
      notFound.value = true
    } else {
      article.value = found
      form.value = toForm(found)
    }
  } catch (error) {
    loadError.value = error instanceof Error ? error.message : 'L’article ne peut pas être chargé.'
  } finally {
    loading.value = false
  }
}

// Une erreur disparaît dès que le champ est modifié.
for (const key of ['title', 'slug', 'category', 'excerpt', 'body', 'image_alt', 'published_at'] as const) {
  watch(() => form.value?.[key], () => {
    if (errors.value[key]) errors.value = { ...errors.value, [key]: undefined }
    if (!Object.values(errors.value).some(Boolean)) formError.value = ''
  })
}
watch(() => form.value?.image_file, () => {
  if (errors.value.image) errors.value = { ...errors.value, image: undefined }
})

const FOCUS_ORDER: { key: keyof ArticleFormErrors; id: string }[] = [
  { key: 'title', id: 'a-title' },
  { key: 'slug', id: 'a-slug' },
  { key: 'category', id: 'a-category' },
  { key: 'excerpt', id: 'a-excerpt' },
  { key: 'body', id: 'a-body' },
  { key: 'image', id: 'a-file-error' },
  { key: 'image_alt', id: 'a-alt' },
  { key: 'published_at', id: 'a-date' }
]

async function focusFirstError() {
  await nextTick()
  const first = FOCUS_ORDER.find(entry => errors.value[entry.key])
  if (first) document.getElementById(first.id)?.focus()
}

async function submit() {
  const current = article.value
  const value = form.value
  if (!current || !value || saving.value) return
  formError.value = ''

  const hasImage = Boolean(value.image_file) || (Boolean(current.image) && !value.remove_image)
  errors.value = validateArticleForm(value, hasImage)
  if (Object.values(errors.value).some(Boolean)) {
    formError.value = 'Vérifiez les champs signalés.'
    await focusFirstError()
    return
  }

  // Seulement ce qui change.
  const patch: Partial<AdminArticleInput> = {}
  const has = (key: string) => changes.value.includes(key)
  if (has('title')) patch.title = value.title
  if (has('slug')) patch.slug = value.slug
  if (has('category')) patch.category = value.category
  if (has('excerpt')) patch.excerpt = value.excerpt
  if (has('body')) patch.body = value.body
  if (has('status')) patch.status = value.status
  if (has('published_at') || (has('status') && value.status === 'published')) patch.published_at = value.published_at || null
  if (has('image') && value.image_file) patch.image = value.image_file
  if (has('remove_image')) patch.remove_image = true
  if (has('image_alt') || (has('image') && value.image_file)) patch.image_alt = hasImage ? value.image_alt : ''

  saving.value = true
  try {
    await articles.update(current.id, patch)
    flash.value = 'Article modifié.'
    allowLeave()
    await router.push(adminPath('/conseils'))
  } catch (error) {
    if (error instanceof AdminApiError && error.status === 422 && Object.keys(error.fieldErrors).length > 0) {
      errors.value = mapArticleApiErrors(error.fieldErrors)
      formError.value = error.message || 'Vérifiez les champs signalés.'
      await focusFirstError()
    } else if (error instanceof AdminApiError && error.status === 413) {
      errors.value = { image: 'La photo est trop lourde pour le serveur. Choisissez une photo plus légère.' }
      formError.value = 'L’article n’a pas été modifié.'
      await focusFirstError()
    } else {
      formError.value = error instanceof Error ? error.message : 'L’article n’a pas pu être modifié.'
    }
  } finally {
    saving.value = false
  }
}

function cancelChanges() {
  if (article.value) {
    form.value = toForm(article.value)
    errors.value = {}
    formError.value = ''
  }
}

/* ---------- Supprimer ---------- */

const confirmRemove = ref(false)
const keepButton = ref<HTMLButtonElement | null>(null)

function askRemove() {
  confirmRemove.value = true
  nextTick(() => keepButton.value?.focus())
}

function closeRemove() {
  confirmRemove.value = false
  nextTick(() => document.getElementById('a-remove')?.focus())
}

async function doRemove() {
  const current = article.value
  if (!current || saving.value) return

  saving.value = true
  confirmRemove.value = false
  try {
    await articles.remove(current.id)
    flash.value = 'Article supprimé.'
    allowLeave()
    await router.push(adminPath('/conseils'))
  } catch (error) {
    formError.value = error instanceof Error ? error.message : 'L’article n’a pas pu être supprimé.'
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
    <NuxtLink :to="adminPath('/conseils')" class="ad-back">
      <AdminIcon name="back" :size="18" />
      Tous les articles
    </NuxtLink>

    <header class="ad-head">
      <div>
        <p class="ad-eyebrow">Articles</p>
        <h1 class="ad-title">Modifier le <em>article.</em></h1>
        <p v-if="article" class="ad-lead">{{ article.title }}</p>
      </div>
      <NuxtLink v-if="canRead && article" :to="`/conseils/${article.slug}`" target="_blank" class="ad-btn ad-btn-secondary">
        <AdminIcon name="external" :size="16" />
        Voir sur le site
      </NuxtLink>
    </header>

    <div v-if="!isAdmin" class="ad-card ad-empty">
      <h2>Réservé au gérant</h2>
      <p>Seul le gérant peut modifier les articles du site.</p>
      <NuxtLink :to="adminPath()" class="ad-btn ad-btn-secondary">Retour au tableau de bord</NuxtLink>
    </div>

    <p v-else-if="loading" class="ad-loading">Chargement de l’article…</p>

    <div v-else-if="loadError" class="ad-card ad-card-pad">
      <p class="ad-alert ad-alert-error" role="alert">{{ loadError }}</p>
      <div><button type="button" class="ad-btn ad-btn-secondary" @click="load">Réessayer</button></div>
    </div>

    <div v-else-if="notFound || !article || !form" class="ad-card ad-empty">
      <h2>Article introuvable</h2>
      <p>Cet article n’existe pas ou a été supprimé.</p>
      <NuxtLink :to="adminPath('/conseils')" class="ad-btn ad-btn-secondary">Retour aux articles</NuxtLink>
    </div>

    <form v-else class="ad-new" novalidate :aria-busy="saving" @submit.prevent="submit">
      <p v-if="formError" class="ad-alert ad-alert-error" role="alert">{{ formError }}</p>

      <AdminArticleForm v-model="form" :errors="errors" :existing-image="article.image" :is-new="false" />

      <div class="ad-new-actions">
        <button type="submit" class="ad-btn ad-btn-primary" :disabled="saving || !dirty">
          {{ saving ? 'Enregistrement…' : 'Enregistrer' }}
        </button>
        <button v-if="dirty" type="button" class="ad-btn ad-btn-secondary" :disabled="saving" @click="cancelChanges">Annuler les changements</button>
        <NuxtLink v-else :to="adminPath('/conseils')" class="ad-btn ad-btn-secondary">Retour</NuxtLink>
        <button id="a-remove" type="button" class="ad-btn ad-btn-danger ad-push" :disabled="saving" @click="askRemove">
          <AdminIcon name="trash" :size="18" />
          Supprimer
        </button>
      </div>
    </form>

    <div v-if="confirmRemove && article" class="ad-modal-back" @click.self="closeRemove">
      <div class="ad-modal" role="dialog" aria-modal="true" aria-labelledby="ad-remove-title">
        <h2 id="ad-remove-title">Supprimer cet article ?</h2>
        <p>« {{ article.title }} » sera supprimé définitivement. Si vous voulez seulement qu’il ne s’affiche plus sur le site, masquez-le plutôt.</p>
        <div class="ad-modal-actions">
          <button ref="keepButton" type="button" class="ad-btn ad-btn-secondary" @click="closeRemove">Garder l’article</button>
          <button type="button" class="ad-btn ad-btn-danger" @click="doRemove">Supprimer</button>
        </div>
      </div>
    </div>

    <div v-if="leaveOpen" class="ad-modal-back" @click.self="stay">
      <div class="ad-modal" role="dialog" aria-modal="true" aria-labelledby="ad-leave-title">
        <h2 id="ad-leave-title">Quitter sans enregistrer ?</h2>
        <p>Vos modifications de cet article ne sont pas enregistrées. Si vous quittez, elles seront perdues.</p>
        <div class="ad-modal-actions">
          <button ref="stayButton" type="button" class="ad-btn ad-btn-secondary" @click="stay">Rester ici</button>
          <button type="button" class="ad-btn ad-btn-danger" @click="leaveAnyway">Quitter sans enregistrer</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { AdminApiError, useAdminApi } from '~/services/admin-api'
import type { AdminArticleInput, ArticleFormErrors, ArticleFormValues } from '~/types/admin'

definePageMeta({ layout: 'admin' })
useSeoMeta({ title: 'Nouveau article' })

const router = useRouter()
const { user } = useAuth()
const { articles } = useAdminApi()
const flash = useState<string>('ad-flash', () => '')

const isAdmin = computed(() => user.value?.role === 'admin')

function emptyForm(): ArticleFormValues {
  return {
    title: '',
    slug: '',
    category: '',
    excerpt: '',
    body: '',
    image_alt: '',
    status: 'draft',
    published_at: '',
    image_file: null,
    remove_image: false
  }
}

const form = ref<ArticleFormValues>(emptyForm())
const errors = ref<ArticleFormErrors>({})
const formError = ref('')
const saving = ref(false)

const dirty = computed(() => {
  const value = form.value
  return Boolean(
    value.title.trim() || value.excerpt.trim() || value.body.trim() || value.category || value.image_file || value.status === 'published'
  )
})
const { leaveOpen, stayButton, stay, leaveAnyway, allowLeave } = useLeaveGuard(dirty)

// Une erreur disparaît dès que le champ est modifié (elle revient à l'envoi s'il est toujours incorrect).
for (const key of ['title', 'slug', 'category', 'excerpt', 'body', 'image_alt', 'published_at'] as const) {
  watch(() => form.value[key], () => {
    if (errors.value[key]) errors.value = { ...errors.value, [key]: undefined }
    if (!Object.values(errors.value).some(Boolean)) formError.value = ''
  })
}
watch(() => form.value.image_file, () => {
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
  if (!first) return

  // Le texte peut être caché si l'aperçu est ouvert : on laisse le navigateur gérer, le champ reste dans la page.
  document.getElementById(first.id)?.focus()
}

async function submit() {
  if (saving.value) return
  formError.value = ''

  errors.value = validateArticleForm(form.value, Boolean(form.value.image_file))
  if (Object.values(errors.value).some(Boolean)) {
    formError.value = 'Vérifiez les champs signalés.'
    await focusFirstError()
    return
  }

  const value = form.value
  const input: AdminArticleInput = {
    title: value.title,
    slug: value.slug,
    category: value.category,
    excerpt: value.excerpt,
    body: value.body,
    image: value.image_file,
    remove_image: false,
    image_alt: value.image_file ? value.image_alt : '',
    status: value.status,
    published_at: value.status === 'published' ? value.published_at : (value.published_at || null)
  }

  saving.value = true
  try {
    await articles.create(input)
    flash.value = value.status === 'published' ? 'Article enregistré et affiché sur le site.' : 'Article enregistré, masqué sur le site.'
    allowLeave()
    await router.push(adminPath('/conseils'))
  } catch (error) {
    if (error instanceof AdminApiError && error.status === 422 && Object.keys(error.fieldErrors).length > 0) {
      errors.value = mapArticleApiErrors(error.fieldErrors)
      formError.value = error.message || 'Vérifiez les champs signalés.'
      await focusFirstError()
    } else if (error instanceof AdminApiError && error.status === 413) {
      errors.value = { image: 'La photo est trop lourde pour le serveur. Choisissez une photo plus légère.' }
      formError.value = 'L’article n’a pas été enregistré.'
      await focusFirstError()
    } else {
      formError.value = error instanceof Error ? error.message : 'L’article n’a pas pu être enregistré.'
    }
  } finally {
    saving.value = false
  }
}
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
        <h1 class="ad-title">Nouveau <em>article.</em></h1>
        <p class="ad-lead">Écrivez-le, puis publiez-le quand il est prêt.</p>
      </div>
    </header>

    <div v-if="!isAdmin" class="ad-card ad-empty">
      <h2>Réservé au gérant</h2>
      <p>Seul le gérant peut écrire des articles.</p>
      <NuxtLink :to="adminPath()" class="ad-btn ad-btn-secondary">Retour au tableau de bord</NuxtLink>
    </div>

    <form v-else class="ad-new" novalidate :aria-busy="saving" @submit.prevent="submit">
      <p v-if="formError" class="ad-alert ad-alert-error" role="alert">{{ formError }}</p>

      <AdminArticleForm v-model="form" :errors="errors" :existing-image="null" is-new />

      <div class="ad-new-actions">
        <button type="submit" class="ad-btn ad-btn-primary" :disabled="saving">
          {{ saving ? 'Enregistrement…' : form.status === 'published' ? 'Enregistrer et afficher' : 'Enregistrer sans afficher' }}
        </button>
        <NuxtLink :to="adminPath('/conseils')" class="ad-btn ad-btn-secondary">Annuler</NuxtLink>
      </div>
    </form>

    <div v-if="leaveOpen" class="ad-modal-back" @click.self="stay">
      <div class="ad-modal" role="dialog" aria-modal="true" aria-labelledby="ad-leave-title">
        <h2 id="ad-leave-title">Quitter sans enregistrer ?</h2>
        <p>Cet article n’est pas encore enregistré. Si vous quittez, il sera perdu.</p>
        <div class="ad-modal-actions">
          <button ref="stayButton" type="button" class="ad-btn ad-btn-secondary" @click="stay">Rester ici</button>
          <button type="button" class="ad-btn ad-btn-danger" @click="leaveAnyway">Quitter sans enregistrer</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ACCEPTED_IMAGE_TYPES, AdminApiError, MAX_IMAGE_MB, useAdminApi } from '~/services/admin-api'
import { SERVICE_CATEGORIES } from '~/types/admin'
import type { AdminServiceInput } from '~/types/admin'
import type { ServiceCategory } from '~/types/service'

definePageMeta({ layout: 'admin' })

const route = useRoute()
const router = useRouter()
const { user } = useAuth()
const { services } = useAdminApi()

// Message affiché sur la liste après l'enregistrement.
const flash = useState<string>('ad-flash', () => '')

const rawId = String(route.params.id)
const isNew = rawId === 'nouveau'
const serviceId = isNew ? null : Number(rawId)
const invalidId = !isNew && (!Number.isInteger(serviceId) || (serviceId ?? 0) < 1)

useSeoMeta({ title: isNew ? 'Nouveau soin' : 'Modifier un soin' })

// Seul le gérant crée et modifie les soins (l'équipe les consulte en lecture seule).
if (user.value?.role !== 'admin') {
  await navigateTo(adminPath('/soins'))
}

const form = reactive({
  name: '',
  description: '',
  category: '' as ServiceCategory | '',
  price: '',
  duration_minutes: '60',
  featured: false,
  is_active: true,
  image_alt: ''
})

// Cadrage de la photo dans la carte du soin (0 % = haut ou gauche, 100 % = bas ou droite).
const posX = ref(50)
const posY = ref(50)
const imagePosition = computed(() => `${posX.value}% ${posY.value}%`)

const errors = reactive<Record<string, string[]>>({})
const formError = ref('')
const loading = ref(!isNew && !invalidId)
const loadFailed = ref(invalidId)
const saving = ref(false)

const imageFile = ref<File | null>(null)
const previewUrl = ref<string | null>(null)
const existingImage = ref<string | null>(null)
const removeImage = ref(false)
const imageError = ref('')
const dragOver = ref(false)

const serviceName = ref('')
const shownImage = computed(() => previewUrl.value ?? (removeImage.value ? null : existingImage.value))

function firstError(field: string): string {
  return errors[field]?.[0] ?? ''
}

function clearErrors() {
  for (const key of Object.keys(errors)) {
    delete errors[key]
  }
  formError.value = ''
}

// Dès qu'on corrige un champ, son message d'erreur disparaît.
for (const field of ['name', 'description', 'category', 'price', 'duration_minutes'] as const) {
  watch(() => form[field], () => {
    delete errors[field]

    if (Object.keys(errors).length === 0) {
      formError.value = ''
    }
  })
}

function revokePreview() {
  if (previewUrl.value) {
    URL.revokeObjectURL(previewUrl.value)
    previewUrl.value = null
  }
}

function chooseFile(file: File | undefined) {
  imageError.value = ''
  if (!file) return

  if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
    imageError.value = 'Format non accepté. Utilisez une photo JPG, PNG ou WebP.'
    return
  }

  if (file.size > MAX_IMAGE_MB * 1024 * 1024) {
    imageError.value = `La photo est trop lourde (maximum ${MAX_IMAGE_MB} Mo).`
    return
  }

  revokePreview()
  imageFile.value = file
  previewUrl.value = URL.createObjectURL(file)
  removeImage.value = false
  posX.value = 50
  posY.value = 50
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

function clearImage() {
  revokePreview()
  imageFile.value = null
  imageError.value = ''
  if (existingImage.value) {
    removeImage.value = true
  }
}

function restoreImage() {
  removeImage.value = false
}

function parsePosition(value: string | null) {
  const match = /^(\d{1,3})% (\d{1,3})%$/.exec(value ?? '')

  if (match) {
    posX.value = Math.min(100, Number(match[1]))
    posY.value = Math.min(100, Number(match[2]))
  }
}

onMounted(async () => {
  if (isNew || invalidId || serviceId === null) return

  try {
    const service = await services.get(serviceId)
    serviceName.value = service.name
    form.name = service.name
    form.description = service.description
    form.category = service.category
    form.price = service.price === null ? '' : String(Number(service.price))
    form.duration_minutes = String(service.duration_minutes)
    form.featured = service.featured
    form.is_active = service.is_active
    form.image_alt = service.image_alt ?? ''
    existingImage.value = service.image
    parsePosition(service.image_position)
  } catch (error) {
    loadFailed.value = true
    formError.value = errorText(error, 'Ce soin est introuvable.')
  } finally {
    loading.value = false
  }
})

onBeforeUnmount(revokePreview)

function validate(): boolean {
  clearErrors()

  if (!form.name.trim()) {
    errors.name = ['Le nom du soin est obligatoire.']
  }

  if (!form.description.trim()) {
    errors.description = ['Ajoutez une description (une ou deux phrases).']
  }

  if (!form.category) {
    errors.category = ['Choisissez une catégorie.']
  }

  // Un champ « number » donne un nombre à Vue (v-model), pas du texte : on repasse toujours par String().
  const priceText = String(form.price ?? '').trim()
  if (priceText !== '' && (!Number.isFinite(Number(priceText)) || Number(priceText) <= 0)) {
    errors.price = ['Indiquez un prix supérieur à 0, ou laissez vide pour « Tarif sur demande ».']
  }

  const durationText = String(form.duration_minutes ?? '').trim()
  const duration = Number(durationText)
  if (durationText === '' || !Number.isInteger(duration) || duration < 5 || duration > 600) {
    errors.duration_minutes = ['Indiquez une durée en minutes, entre 5 et 600.']
  }

  return Object.keys(errors).length === 0
}

async function submit() {
  if (!validate()) {
    formError.value = 'Corrigez les champs signalés avant d’enregistrer.'
    return
  }

  saving.value = true

  const payload: AdminServiceInput = {
    name: form.name,
    description: form.description,
    category: form.category as ServiceCategory,
    price: String(form.price ?? '').trim(),
    duration_minutes: Number(form.duration_minutes),
    featured: form.featured,
    is_active: form.is_active,
    image_alt: form.image_alt,
    image_position: imagePosition.value,
    image: imageFile.value,
    remove_image: removeImage.value && !imageFile.value
  }

  try {
    const saved = isNew || serviceId === null
      ? await services.create(payload)
      : await services.update(serviceId, payload)

    flash.value = isNew
      ? `« ${saved.name} » a été ajouté à vos soins.`
      : `« ${saved.name} » a été enregistré.`

    await router.push(adminPath('/soins'))
  } catch (error) {
    if (error instanceof AdminApiError) {
      Object.assign(errors, error.fieldErrors)
      formError.value = error.message
    } else {
      formError.value = errorText(error)
    }
  } finally {
    saving.value = false
  }
}

/* ---------- Suppression ---------- */

const confirmDelete = ref(false)
const deleting = ref(false)
const cancelButton = ref<HTMLButtonElement | null>(null)

async function openDelete() {
  confirmDelete.value = true
  await nextTick()
  cancelButton.value?.focus()
}

function closeOnEscape(event: KeyboardEvent) {
  if (event.key === 'Escape') confirmDelete.value = false
}

onMounted(() => window.addEventListener('keydown', closeOnEscape))
onBeforeUnmount(() => window.removeEventListener('keydown', closeOnEscape))

async function removeService() {
  if (serviceId === null) return
  deleting.value = true

  try {
    await services.remove(serviceId)
    flash.value = `« ${serviceName.value || 'Le soin'} » a été supprimé.`
    await router.push(adminPath('/soins'))
  } catch (error) {
    confirmDelete.value = false
    formError.value = errorText(error)
  } finally {
    deleting.value = false
  }
}
</script>

<template>
  <div>
    <header class="ad-head">
      <div>
        <NuxtLink :to="adminPath('/soins')" class="ad-eyebrow">← Retour aux soins</NuxtLink>
        <h1 class="ad-title">
          <template v-if="isNew">Nouveau <em>soin.</em></template>
          <template v-else>Modifier <em>le soin.</em></template>
        </h1>
        <p v-if="!isNew && serviceName" class="ad-lead">{{ serviceName }}</p>
      </div>
    </header>

    <p v-if="loading" class="ad-loading">Chargement du soin…</p>

    <div v-else-if="loadFailed" class="ad-card ad-empty">
      <h2>Soin introuvable.</h2>
      <p>{{ formError || 'Ce soin n’existe pas ou a été supprimé.' }}</p>
      <NuxtLink :to="adminPath('/soins')" class="ad-btn ad-btn-secondary">Retour à la liste</NuxtLink>
    </div>

    <form v-else class="ad-form" novalidate @submit.prevent="submit">
      <div class="ad-card ad-card-pad">
        <p v-if="formError" class="ad-alert ad-alert-error" role="alert">{{ formError }}</p>

        <div class="ad-field" :class="{ 'has-error': firstError('name') }">
          <label class="ad-label" for="s-name">Nom du soin</label>
          <input
            id="s-name"
            v-model="form.name"
            class="ad-input"
            type="text"
            maxlength="120"
            autocomplete="off"
            :aria-invalid="Boolean(firstError('name'))"
            :aria-describedby="firstError('name') ? 's-name-error' : undefined"
          >
          <p v-if="firstError('name')" id="s-name-error" class="ad-error">{{ firstError('name') }}</p>
        </div>

        <div class="ad-field" :class="{ 'has-error': firstError('category') }">
          <label class="ad-label" for="s-category">Catégorie</label>
          <select
            id="s-category"
            v-model="form.category"
            class="ad-select ad-select-full"
            :aria-invalid="Boolean(firstError('category'))"
            :aria-describedby="firstError('category') ? 's-category-error' : undefined"
          >
            <option value="" disabled>Choisir une catégorie</option>
            <option v-for="item in SERVICE_CATEGORIES" :key="item.id" :value="item.id">{{ item.label }}</option>
          </select>
          <p v-if="firstError('category')" id="s-category-error" class="ad-error">{{ firstError('category') }}</p>
        </div>

        <div class="ad-field" :class="{ 'has-error': firstError('description') }">
          <label class="ad-label" for="s-description">Description</label>
          <textarea
            id="s-description"
            v-model="form.description"
            class="ad-textarea"
            maxlength="600"
            :aria-invalid="Boolean(firstError('description'))"
            :aria-describedby="firstError('description') ? 's-description-error' : 's-description-hint'"
          />
          <p v-if="firstError('description')" id="s-description-error" class="ad-error">{{ firstError('description') }}</p>
          <p v-else id="s-description-hint" class="ad-hint">Une ou deux phrases, affichées sur la carte du soin.</p>
        </div>

        <div class="ad-grid-2">
          <div class="ad-field" :class="{ 'has-error': firstError('price') }">
            <label class="ad-label" for="s-price">Prix <small>(facultatif)</small></label>
            <div class="ad-input-wrap">
              <input
                id="s-price"
                v-model="form.price"
                class="ad-input"
                type="number"
                min="0"
                step="1"
                inputmode="numeric"
                :aria-invalid="Boolean(firstError('price'))"
                :aria-describedby="firstError('price') ? 's-price-error' : 's-price-hint'"
              >
              <span class="ad-suffix" aria-hidden="true">F CFA</span>
            </div>
            <p v-if="firstError('price')" id="s-price-error" class="ad-error">{{ firstError('price') }}</p>
            <p v-else id="s-price-hint" class="ad-hint">Vide : le site affiche « Tarif sur demande ».</p>
          </div>

          <div class="ad-field" :class="{ 'has-error': firstError('duration_minutes') }">
            <label class="ad-label" for="s-duration">Durée</label>
            <div class="ad-input-wrap">
              <input
                id="s-duration"
                v-model="form.duration_minutes"
                class="ad-input"
                type="number"
                min="5"
                max="600"
                step="5"
                inputmode="numeric"
                :aria-invalid="Boolean(firstError('duration_minutes'))"
                :aria-describedby="firstError('duration_minutes') ? 's-duration-error' : 's-duration-hint'"
              >
              <span class="ad-suffix" aria-hidden="true">min</span>
            </div>
            <p v-if="firstError('duration_minutes')" id="s-duration-error" class="ad-error">{{ firstError('duration_minutes') }}</p>
            <p v-else id="s-duration-hint" class="ad-hint">Sert à calculer les créneaux de rendez-vous.</p>
          </div>
        </div>
      </div>

      <div class="ad-form-side">
        <div class="ad-card ad-card-pad">
          <h2 class="ad-card-title">Photo</h2>

          <template v-if="shownImage">
            <div class="ad-crop">
              <img :src="shownImage" :alt="form.image_alt || 'Aperçu de la photo du soin'" :style="{ objectPosition: imagePosition }">
            </div>
            <p class="ad-hint">Aperçu de la carte du soin sur le site.</p>

            <div class="ad-field">
              <label class="ad-label" for="s-pos-x">Cadrage horizontal</label>
              <input id="s-pos-x" v-model.number="posX" class="ad-range" type="range" min="0" max="100" step="1">
            </div>
            <div class="ad-field">
              <label class="ad-label" for="s-pos-y">Cadrage vertical</label>
              <input id="s-pos-y" v-model.number="posY" class="ad-range" type="range" min="0" max="100" step="1">
              <p class="ad-hint">Faites glisser pour choisir la partie visible.</p>
            </div>

            <div class="ad-field">
              <label class="ad-label" for="s-alt">Description de la photo <small>(facultatif)</small></label>
              <input id="s-alt" v-model="form.image_alt" class="ad-input" type="text" maxlength="160" autocomplete="off">
              <p class="ad-hint">Par exemple « Fauteuils de coiffure du salon ».</p>
            </div>

            <div class="ad-preview-actions">
              <label class="ad-btn ad-btn-secondary ad-btn-sm">
                <AdminIcon name="upload" :size="16" />
                Changer la photo
                <input type="file" accept="image/jpeg,image/png,image/webp" @change="onFileInput">
              </label>
              <button type="button" class="ad-btn ad-btn-danger ad-btn-sm" @click="clearImage">
                <AdminIcon name="trash" :size="16" />
                Retirer
              </button>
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
              <input type="file" accept="image/jpeg,image/png,image/webp" @change="onFileInput">
              <AdminIcon name="upload" :size="28" />
              <strong>Choisir une photo</strong>
              <small>ou la glisser ici · JPG, PNG ou WebP, {{ MAX_IMAGE_MB }} Mo maximum</small>
            </label>
            <button v-if="removeImage" type="button" class="ad-btn ad-btn-secondary ad-btn-sm" @click="restoreImage">
              Garder la photo actuelle
            </button>
            <p class="ad-hint">Une vraie photo, en paysage sur la carte.</p>
          </template>

          <p v-if="imageError" class="ad-error" role="alert">{{ imageError }}</p>
        </div>

        <div class="ad-card ad-card-pad">
          <h2 class="ad-card-title">Visibilité</h2>

          <label class="ad-switch">
            <span class="ad-switch-text">
              <strong>Afficher sur le site</strong>
              <small>{{ form.is_active ? 'Les clients voient ce soin et peuvent le réserver.' : 'Le soin est masqué sur le site.' }}</small>
            </span>
            <input v-model="form.is_active" type="checkbox">
            <span class="ad-switch-track" aria-hidden="true" />
          </label>

          <label class="ad-switch">
            <span class="ad-switch-text">
              <strong>Mis en avant sur l’accueil</strong>
              <small>{{ form.featured ? 'Ce soin figure parmi ceux de l’accueil.' : 'Il reste dans la page des prestations.' }}</small>
            </span>
            <input v-model="form.featured" type="checkbox">
            <span class="ad-switch-track" aria-hidden="true" />
          </label>
        </div>
      </div>

      <div class="ad-form-actions">
        <button type="submit" class="ad-btn ad-btn-primary" :disabled="saving">
          {{ saving ? 'Enregistrement…' : isNew ? 'Ajouter le soin' : 'Enregistrer' }}
        </button>
        <NuxtLink :to="adminPath('/soins')" class="ad-btn ad-btn-secondary">Annuler</NuxtLink>
        <button v-if="!isNew" type="button" class="ad-btn ad-btn-danger ad-spacer" @click="openDelete">
          <AdminIcon name="trash" :size="16" />
          Supprimer
        </button>
      </div>
    </form>

    <div v-if="confirmDelete" class="ad-modal-back" @click.self="confirmDelete = false">
      <div class="ad-modal" role="dialog" aria-modal="true" aria-labelledby="ad-delete-title">
        <h2 id="ad-delete-title">Supprimer ce soin ?</h2>
        <p>
          « {{ serviceName }} » sera supprimé de vos soins. S’il a déjà des rendez-vous, il sera seulement masqué
          pour garder l’historique.
        </p>
        <div class="ad-modal-actions">
          <button ref="cancelButton" type="button" class="ad-btn ad-btn-secondary" @click="confirmDelete = false">Annuler</button>
          <button type="button" class="ad-btn ad-btn-danger" :disabled="deleting" @click="removeService">
            {{ deleting ? 'Suppression…' : 'Supprimer' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

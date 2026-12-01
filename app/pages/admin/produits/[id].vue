<script setup lang="ts">
import { ACCEPTED_IMAGE_TYPES, AdminApiError, MAX_IMAGE_MB, useAdminApi } from '~/services/admin-api'
import type { AdminProductInput } from '~/types/admin'

definePageMeta({ layout: 'admin' })

const route = useRoute()
const router = useRouter()
const { user } = useAuth()
const { products } = useAdminApi()

// Message affiché sur la liste après l'enregistrement.
const flash = useState<string>('ad-flash', () => '')

const rawId = String(route.params.id)
const isNew = rawId === 'nouveau'
const productId = isNew ? null : Number(rawId)
const invalidId = !isNew && (!Number.isInteger(productId) || (productId ?? 0) < 1)

useSeoMeta({ title: isNew ? 'Nouveau produit' : 'Modifier un produit' })

// Seul le gérant crée et modifie les produits (les employés règlent seulement le stock, depuis la liste).
if (user.value?.role !== 'admin') {
  await navigateTo(adminPath('/produits'))
}

const form = reactive({
  name: '',
  category: '',
  brand: '',
  description: '',
  unit_price: '',
  current_stock: '0',
  is_active: true
})

const errors = reactive<Record<string, string[]>>({})
const formError = ref('')
const loading = ref(!isNew && !invalidId)
const loadFailed = ref(invalidId)
const saving = ref(false)
const categories = ref<string[]>([])

const imageFile = ref<File | null>(null)
const previewUrl = ref<string | null>(null)
const existingImage = ref<string | null>(null)
const removeImage = ref(false)
const imageError = ref('')
const dragOver = ref(false)

const productName = ref('')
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
for (const field of ['name', 'unit_price', 'current_stock'] as const) {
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

onMounted(async () => {
  try {
    const all = await products.list({ per_page: 100 })
    categories.value = [...new Set(
      all.data.map(item => item.category).filter((value): value is string => Boolean(value))
    )].sort((a, b) => a.localeCompare(b, 'fr'))
  } catch {
    categories.value = []
  }

  if (isNew || invalidId || productId === null) return

  try {
    const product = await products.get(productId)
    productName.value = product.name
    form.name = product.name
    form.category = product.category ?? ''
    form.brand = product.brand ?? ''
    form.description = product.description ?? ''
    form.unit_price = String(Number(product.unit_price))
    form.current_stock = String(product.current_stock)
    form.is_active = product.is_active
    existingImage.value = product.image
  } catch (error) {
    loadFailed.value = true
    formError.value = errorText(error, 'Ce produit est introuvable.')
  } finally {
    loading.value = false
  }
})

onBeforeUnmount(revokePreview)

function validate(): boolean {
  clearErrors()

  if (!form.name.trim()) {
    errors.name = ['Le nom du produit est obligatoire.']
  }

  // Un champ « number » donne un nombre à Vue (v-model), pas du texte : on repasse toujours par String().
  const priceText = String(form.unit_price ?? '').trim()
  const price = Number(priceText)
  if (priceText === '' || !Number.isFinite(price) || price < 0) {
    errors.unit_price = ['Indiquez un prix égal ou supérieur à 0.']
  }

  const stockText = String(form.current_stock ?? '').trim()
  const stock = Number(stockText)
  if (stockText === '' || !Number.isInteger(stock) || stock < 0) {
    errors.current_stock = ['Indiquez un nombre entier égal ou supérieur à 0.']
  }

  return Object.keys(errors).length === 0
}

async function submit() {
  if (!validate()) {
    formError.value = 'Corrigez les champs signalés avant d’enregistrer.'
    return
  }

  saving.value = true

  const payload: AdminProductInput = {
    name: form.name,
    category: form.category,
    brand: form.brand,
    description: form.description,
    unit_price: String(form.unit_price ?? '').trim(),
    current_stock: Number(form.current_stock),
    is_active: form.is_active,
    image: imageFile.value,
    remove_image: removeImage.value && !imageFile.value
  }

  try {
    const saved = isNew || productId === null
      ? await products.create(payload)
      : await products.update(productId, payload)

    flash.value = isNew
      ? `« ${saved.name} » a été ajouté à la boutique.`
      : `« ${saved.name} » a été enregistré.`

    await router.push(adminPath('/produits'))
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

async function removeProduct() {
  if (productId === null) return
  deleting.value = true

  try {
    await products.remove(productId)
    flash.value = `« ${productName.value || 'Le produit'} » a été supprimé.`
    await router.push(adminPath('/produits'))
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
        <NuxtLink :to="adminPath('/produits')" class="ad-eyebrow">← Retour aux produits</NuxtLink>
        <h1 class="ad-title">
          <template v-if="isNew">Nouveau <em>produit.</em></template>
          <template v-else>Modifier <em>le produit.</em></template>
        </h1>
        <p v-if="!isNew && productName" class="ad-lead">{{ productName }}</p>
      </div>
    </header>

    <p v-if="loading" class="ad-loading">Chargement du produit…</p>

    <div v-else-if="loadFailed" class="ad-card ad-empty">
      <h2>Produit introuvable.</h2>
      <p>{{ formError || 'Ce produit n’existe pas ou a été supprimé.' }}</p>
      <NuxtLink :to="adminPath('/produits')" class="ad-btn ad-btn-secondary">Retour à la liste</NuxtLink>
    </div>

    <form v-else class="ad-form" novalidate @submit.prevent="submit">
      <div class="ad-card ad-card-pad">
        <p v-if="formError" class="ad-alert ad-alert-error" role="alert" style="margin: 0">{{ formError }}</p>

        <div class="ad-field" :class="{ 'has-error': firstError('name') }">
          <label class="ad-label" for="p-name">Nom du produit</label>
          <input
            id="p-name"
            v-model="form.name"
            class="ad-input"
            type="text"
            maxlength="120"
            autocomplete="off"
            :aria-invalid="Boolean(firstError('name'))"
            :aria-describedby="firstError('name') ? 'p-name-error' : undefined"
          >
          <p v-if="firstError('name')" id="p-name-error" class="ad-error">{{ firstError('name') }}</p>
        </div>

        <div class="ad-grid-2">
          <div class="ad-field">
            <label class="ad-label" for="p-category">Catégorie <small>(facultatif)</small></label>
            <input id="p-category" v-model="form.category" class="ad-input" type="text" list="p-categories" maxlength="60" autocomplete="off">
            <datalist id="p-categories">
              <option v-for="item in categories" :key="item" :value="item" />
            </datalist>
          </div>

          <div class="ad-field">
            <label class="ad-label" for="p-brand">Marque <small>(facultatif)</small></label>
            <input id="p-brand" v-model="form.brand" class="ad-input" type="text" maxlength="60" autocomplete="off">
          </div>
        </div>

        <div class="ad-field">
          <label class="ad-label" for="p-description">Description <small>(facultatif)</small></label>
          <textarea id="p-description" v-model="form.description" class="ad-textarea" maxlength="600" />
          <p class="ad-hint">Une ou deux phrases, affichées sur la carte du produit.</p>
        </div>

        <div class="ad-grid-2">
          <div class="ad-field" :class="{ 'has-error': firstError('unit_price') }">
            <label class="ad-label" for="p-price">Prix</label>
            <div class="ad-input-wrap">
              <input
                id="p-price"
                v-model="form.unit_price"
                class="ad-input"
                type="number"
                min="0"
                step="1"
                inputmode="numeric"
                :aria-invalid="Boolean(firstError('unit_price'))"
                :aria-describedby="firstError('unit_price') ? 'p-price-error' : undefined"
              >
              <span class="ad-suffix" aria-hidden="true">F CFA</span>
            </div>
            <p v-if="firstError('unit_price')" id="p-price-error" class="ad-error">{{ firstError('unit_price') }}</p>
          </div>

          <div class="ad-field" :class="{ 'has-error': firstError('current_stock') }">
            <label class="ad-label" for="p-stock">Quantité en stock</label>
            <input
              id="p-stock"
              v-model="form.current_stock"
              class="ad-input"
              type="number"
              min="0"
              step="1"
              inputmode="numeric"
              :aria-invalid="Boolean(firstError('current_stock'))"
              :aria-describedby="firstError('current_stock') ? 'p-stock-error' : undefined"
            >
            <p v-if="firstError('current_stock')" id="p-stock-error" class="ad-error">{{ firstError('current_stock') }}</p>
          </div>
        </div>
      </div>

      <div class="ad-form-side">
        <div class="ad-card ad-card-pad">
          <h2 class="ad-card-title">Photo</h2>

          <template v-if="shownImage">
            <div class="ad-preview">
              <img :src="shownImage" alt="Aperçu de la photo du produit">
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
          </template>

          <p v-if="imageError" class="ad-error" role="alert">{{ imageError }}</p>
          <p class="ad-hint">Une photo claire, sur fond simple, rend le produit plus attirant.</p>
        </div>

        <div class="ad-card ad-card-pad">
          <h2 class="ad-card-title">Visibilité</h2>
          <label class="ad-switch">
            <span class="ad-switch-text">
              <strong>Afficher sur le site</strong>
              <small>{{ form.is_active ? 'Les clients voient ce produit.' : 'Le produit est masqué.' }}</small>
            </span>
            <input v-model="form.is_active" type="checkbox">
            <span class="ad-switch-track" aria-hidden="true" />
          </label>
          <p class="ad-hint">Un produit affiché sans stock s’affiche comme indisponible.</p>
        </div>
      </div>

      <div class="ad-form-actions">
        <button type="submit" class="ad-btn ad-btn-primary" :disabled="saving">
          {{ saving ? 'Enregistrement…' : isNew ? 'Ajouter le produit' : 'Enregistrer' }}
        </button>
        <NuxtLink :to="adminPath('/produits')" class="ad-btn ad-btn-secondary">Annuler</NuxtLink>
        <button v-if="!isNew" type="button" class="ad-btn ad-btn-danger ad-spacer" @click="openDelete">
          <AdminIcon name="trash" :size="16" />
          Supprimer
        </button>
      </div>
    </form>

    <div v-if="confirmDelete" class="ad-modal-back" @click.self="confirmDelete = false">
      <div class="ad-modal" role="dialog" aria-modal="true" aria-labelledby="ad-delete-title">
        <h2 id="ad-delete-title">Supprimer ce produit ?</h2>
        <p>
          « {{ productName }} » sera supprimé de la boutique. S’il a déjà été commandé, il sera seulement masqué
          pour garder l’historique.
        </p>
        <div class="ad-modal-actions">
          <button ref="cancelButton" type="button" class="ad-btn ad-btn-secondary" @click="confirmDelete = false">Annuler</button>
          <button type="button" class="ad-btn ad-btn-danger" :disabled="deleting" @click="removeProduct">
            {{ deleting ? 'Suppression…' : 'Supprimer' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

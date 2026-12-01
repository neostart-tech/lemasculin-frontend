<script setup lang="ts">
import { AdminApiError, useAdminApi } from '~/services/admin-api'
import type { SiteSettings, SiteSettingsErrors } from '~/types/siteSettings'
import { normalizeSocialUrl } from '~/utils/safeSocialUrl'
import { normalizeWhatsAppUrl } from '~/utils/safeContactUrl'
import {
  MAX_ADDRESS_LENGTH,
  MAX_SHORT_ADDRESS_LENGTH,
  SOCIAL_PLATFORMS,
  firstSiteErrorKey,
  mapSiteApiErrors,
  siteSettingsEqual,
  validateSiteSettings
} from '~/utils/siteSettings'

definePageMeta({ layout: 'admin' })
useSeoMeta({ title: 'Infos du site' })

type Message = { kind: 'ok' | 'error'; text: string }

const { user } = useAuth()
const { site } = useAdminApi()

// Gérant seulement (tableau des rôles du contrat). La vraie protection reste côté API (403).
const isAdmin = computed(() => user.value?.role === 'admin')

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

const loading = ref(true)
const loadError = ref('')
const saved = ref<SiteSettings | null>(null)
const form = ref<SiteSettings | null>(null)
const errors = ref<SiteSettingsErrors>({})
const message = ref<Message | null>(null)
const saving = ref(false)

const dirty = computed(() => Boolean(form.value && saved.value && !siteSettingsEqual(form.value, saved.value)))

/** « short_address » → « site-short_address » : identifiant du champ, pour y placer le clavier. */
function fieldId(key: string): string {
  return `site-${key.replace(/\./g, '-')}`
}

function errorOf(key: string): string {
  return errors.value[key] ?? ''
}

function clearError(...keys: string[]) {
  if (!keys.some(key => errors.value[key])) return
  const next = { ...errors.value }
  for (const key of keys) delete next[key]
  errors.value = next
}

async function load() {
  loading.value = true
  loadError.value = ''

  try {
    const settings = await site.get()
    saved.value = settings
    form.value = clone(settings)
  } catch (error) {
    loadError.value = error instanceof Error ? error.message : 'Les informations ne peuvent pas être chargées.'
  } finally {
    loading.value = false
  }
}

/* ---------- Deux étapes : 1 Coordonnées → 2 Réseaux sociaux ---------- */

const STEPS = [
  { id: 1, label: 'Coordonnées' },
  { id: 2, label: 'Réseaux sociaux' }
] as const

type Step = 1 | 2

const STEP_ONE_KEYS = ['address', 'short_address', 'phone', 'whatsapp_phone']

const step = ref<Step>(1)
const direction = ref<'next' | 'back'>('next')
const animating = ref(false)
/** Champ où poser le clavier quand la nouvelle étape est affichée (après une erreur venue de l'autre étape). */
const pendingFocus = ref('')

function stepOf(key: string): Step {
  return STEP_ONE_KEYS.includes(key) ? 1 : 2
}

function setStep(target: Step) {
  if (target === step.value) return
  direction.value = target > step.value ? 'next' : 'back'
  animating.value = true
  step.value = target
}

/** Dès que la nouvelle étape est posée : le clavier va sur le champ en erreur, sinon sur le titre de l'étape. */
function onStepEnter() {
  const id = pendingFocus.value || (step.value === 1 ? 'ad-contact-title' : 'ad-social-title')
  pendingFocus.value = ''
  document.getElementById(id)?.focus()
}

function onStepDone() {
  animating.value = false
}

async function focusFirstError() {
  const key = firstSiteErrorKey(errors.value)
  if (!key) return

  // L'erreur est sur l'autre étape : on y va, le clavier suivra à l'arrivée.
  if (stepOf(key) !== step.value) {
    pendingFocus.value = fieldId(key)
    setStep(stepOf(key))
    return
  }

  await nextTick()
  document.getElementById(fieldId(key))?.focus()
}

/** « Suivant » : on vérifie seulement les champs de l'étape 1 avant de passer à l'étape 2. */
async function next() {
  if (!form.value) return
  message.value = null

  const own = Object.fromEntries(Object.entries(validateSiteSettings(form.value)).filter(([key]) => stepOf(key) === 1))
  if (Object.keys(own).length > 0) {
    errors.value = { ...errors.value, ...own }
    message.value = { kind: 'error', text: 'Vérifiez les champs signalés.' }
    await focusFirstError()
    return
  }

  setStep(2)
}

function goToStep(target: Step) {
  if (target === 2) void next()
  else setStep(1)
}

/** Touche Entrée dans un champ : « Suivant » à l'étape 1, « Enregistrer » à l'étape 2. */
function onSubmit() {
  if (step.value === 1) void next()
  else void save()
}

async function save() {
  if (!form.value || saving.value) return
  message.value = null

  errors.value = validateSiteSettings(form.value)
  if (Object.keys(errors.value).length > 0) {
    message.value = { kind: 'error', text: 'Vérifiez les champs signalés.' }
    await focusFirstError()
    return
  }

  saving.value = true
  try {
    const result = await site.save(form.value)
    saved.value = result
    form.value = clone(result)
    message.value = { kind: 'ok', text: 'Infos enregistrées. Le site affiche maintenant ces informations.' }
  } catch (error) {
    if (error instanceof AdminApiError && error.status === 422 && Object.keys(error.fieldErrors).length > 0) {
      errors.value = mapSiteApiErrors(error.fieldErrors)
      message.value = { kind: 'error', text: error.message || 'Vérifiez les champs signalés.' }
      await focusFirstError()
    } else {
      message.value = { kind: 'error', text: error instanceof Error ? error.message : 'Enregistrement impossible pour le moment.' }
    }
  } finally {
    saving.value = false
  }
}

function cancelChanges() {
  if (!saved.value) return
  form.value = clone(saved.value)
  errors.value = {}
  message.value = null
}

/* ---------- Liens à tester ---------- */

const whatsappTest = computed(() => (form.value ? normalizeWhatsAppUrl(form.value.whatsapp_phone) : ''))

function socialTest(platform: 'instagram' | 'facebook' | 'tiktok'): string {
  return form.value ? normalizeSocialUrl(form.value.social[platform], platform) : ''
}

/* ---------- Quitter la page avec des changements non enregistrés ---------- */

const leaveOpen = ref(false)
const stayButton = ref<HTMLButtonElement | null>(null)
let pendingPath = ''
let leaveAllowed = false

onBeforeRouteLeave((to) => {
  if (!dirty.value || leaveAllowed) return true

  pendingPath = to.fullPath
  leaveOpen.value = true
  nextTick(() => stayButton.value?.focus())
  return false
})

function stay() {
  leaveOpen.value = false
}

async function leaveAnyway() {
  leaveAllowed = true
  leaveOpen.value = false
  await navigateTo(pendingPath)
}

function warnBeforeUnload(event: BeforeUnloadEvent) {
  if (!dirty.value) return
  event.preventDefault()
}

function closeOnEscape(event: KeyboardEvent) {
  if (event.key === 'Escape' && leaveOpen.value) stay()
}

onMounted(() => {
  window.addEventListener('beforeunload', warnBeforeUnload)
  window.addEventListener('keydown', closeOnEscape)
  if (isAdmin.value) void load()
  else loading.value = false
})

onBeforeUnmount(() => {
  window.removeEventListener('beforeunload', warnBeforeUnload)
  window.removeEventListener('keydown', closeOnEscape)
})
</script>

<template>
  <div>
    <header class="ad-head">
      <div>
        <p class="ad-eyebrow">Contenu du site</p>
        <h1 class="ad-title">Infos du <em>site.</em></h1>
        <p class="ad-lead">
          Adresse, numéros et réseaux sociaux. Les horaires sont dans
          <NuxtLink :to="adminPath('/disponibilites')" class="ad-inline-link">Disponibilités</NuxtLink>.
        </p>
      </div>
      <a href="/" target="_blank" rel="noopener" class="ad-btn ad-btn-secondary">
        <AdminIcon name="external" :size="18" />
        Voir le site
      </a>
    </header>

    <div v-if="!isAdmin" class="ad-card ad-empty">
      <h2>Réservé au gérant</h2>
      <p>Seul le gérant peut modifier les informations du site. Pour une correction, parlez-lui ou écrivez-lui.</p>
      <NuxtLink :to="adminPath()" class="ad-btn ad-btn-secondary">Retour au tableau de bord</NuxtLink>
    </div>

    <p v-else-if="loading" class="ad-loading">Chargement des informations…</p>

    <div v-else-if="loadError || !form" class="ad-card ad-card-pad">
      <p class="ad-alert ad-alert-error" role="alert">{{ loadError || 'Les informations ne peuvent pas être chargées.' }}</p>
      <div>
        <button type="button" class="ad-btn ad-btn-secondary" @click="load">Réessayer</button>
      </div>
    </div>

    <form v-else class="ad-site-form" :class="{ 'is-animating': animating }" novalidate @submit.prevent="onSubmit">
      <!-- Indicateur d'étapes -->
      <ol class="ad-steps" aria-label="Étapes">
        <li v-for="item in STEPS" :key="item.id" class="ad-step" :class="{ 'is-current': step === item.id, 'is-done': step > item.id }">
          <button
            type="button"
            class="ad-step-btn"
            :aria-current="step === item.id ? 'step' : undefined"
            @click="goToStep(item.id)"
          >
            <span class="ad-step-num" aria-hidden="true">
              <AdminIcon v-if="step > item.id" name="check" :size="16" />
              <template v-else>{{ item.id }}</template>
            </span>
            <span class="ad-step-label">{{ item.label }}</span>
          </button>
        </li>
      </ol>
      <p class="ad-sr-label" aria-live="polite">Étape {{ step }} sur 2 : {{ STEPS[step - 1]?.label }}</p>

      <Transition :name="`ad-step-${direction}`" mode="out-in" @enter="onStepEnter" @after-enter="onStepDone" @enter-cancelled="onStepDone">
      <!-- Étape 1 : coordonnées -->
      <section v-if="step === 1" key="contact" class="ad-card ad-card-pad" aria-labelledby="ad-contact-title">
        <div>
          <h2 id="ad-contact-title" class="ad-card-title" tabindex="-1">Coordonnées</h2>
          <p class="ad-hint">Affichées dans le pied de page, l’accueil et la page Contact.</p>
        </div>

        <div class="ad-field" :class="{ 'has-error': errorOf('address') }">
          <label class="ad-label" for="site-address">Adresse complète</label>
          <textarea
            id="site-address"
            v-model="form.address"
            class="ad-textarea ad-textarea-short"
            :maxlength="MAX_ADDRESS_LENGTH + 20"
            autocomplete="street-address"
            :aria-invalid="Boolean(errorOf('address'))"
            :aria-describedby="errorOf('address') ? 'site-address-error' : 'site-address-hint'"
            @input="clearError('address')"
          />
          <p v-if="errorOf('address')" id="site-address-error" class="ad-error" role="alert">{{ errorOf('address') }}</p>
          <p v-else id="site-address-hint" class="ad-hint">Comme on l’écrirait sur une enveloppe, avec un repère si besoin.</p>
        </div>

        <div class="ad-field" :class="{ 'has-error': errorOf('short_address') }">
          <label class="ad-label" for="site-short_address">Adresse courte</label>
          <input
            id="site-short_address"
            v-model="form.short_address"
            class="ad-input"
            type="text"
            :maxlength="MAX_SHORT_ADDRESS_LENGTH + 20"
            autocomplete="off"
            :aria-invalid="Boolean(errorOf('short_address'))"
            :aria-describedby="errorOf('short_address') ? 'site-short_address-error' : 'site-short_address-hint'"
            @input="clearError('short_address')"
          >
          <p v-if="errorOf('short_address')" id="site-short_address-error" class="ad-error" role="alert">{{ errorOf('short_address') }}</p>
          <p v-else id="site-short_address-hint" class="ad-hint">Affichée en haut de l’accueil, par exemple « Quartier, Lomé ».</p>
        </div>

        <div class="ad-grid-2">
          <div class="ad-field" :class="{ 'has-error': errorOf('phone') }">
            <label class="ad-label" for="site-phone">Téléphone</label>
            <input
              id="site-phone"
              v-model="form.phone"
              class="ad-input"
              type="tel"
              inputmode="tel"
              autocomplete="off"
              :aria-invalid="Boolean(errorOf('phone'))"
              :aria-describedby="errorOf('phone') ? 'site-phone-error' : 'site-phone-hint'"
              @input="clearError('phone')"
            >
            <p v-if="errorOf('phone')" id="site-phone-error" class="ad-error" role="alert">{{ errorOf('phone') }}</p>
            <p v-else id="site-phone-hint" class="ad-hint">Avec l’indicatif : +228 91 49 46 50.</p>
          </div>

          <div class="ad-field" :class="{ 'has-error': errorOf('whatsapp_phone') }">
            <label class="ad-label" for="site-whatsapp_phone">Numéro WhatsApp</label>
            <input
              id="site-whatsapp_phone"
              v-model="form.whatsapp_phone"
              class="ad-input"
              type="tel"
              inputmode="tel"
              autocomplete="off"
              :aria-invalid="Boolean(errorOf('whatsapp_phone'))"
              :aria-describedby="errorOf('whatsapp_phone') ? 'site-whatsapp_phone-error' : 'site-whatsapp_phone-hint'"
              @input="clearError('whatsapp_phone')"
            >
            <p v-if="errorOf('whatsapp_phone')" id="site-whatsapp_phone-error" class="ad-error" role="alert">{{ errorOf('whatsapp_phone') }}</p>
            <p v-else id="site-whatsapp_phone-hint" class="ad-hint">
              Numéro du bouton « WhatsApp ».
              <a v-if="whatsappTest" :href="whatsappTest" target="_blank" rel="noopener noreferrer" class="ad-inline-link">Tester le lien</a>
            </p>
          </div>
        </div>
      </section>

      <!-- Étape 2 : réseaux sociaux -->
      <section v-else key="social" class="ad-card ad-card-pad" aria-labelledby="ad-social-title">
        <div>
          <h2 id="ad-social-title" class="ad-card-title" tabindex="-1">Réseaux sociaux</h2>
          <p class="ad-hint">Collez l’adresse de la page. Vide : pas d’icône.</p>
        </div>

        <div v-for="platform in SOCIAL_PLATFORMS" :key="platform.id" class="ad-field" :class="{ 'has-error': errorOf(platform.id) }">
          <label class="ad-label" :for="`site-${platform.id}`">{{ platform.label }} <small>(facultatif)</small></label>
          <input
            :id="`site-${platform.id}`"
            v-model="form.social[platform.id]"
            class="ad-input"
            type="url"
            inputmode="url"
            autocomplete="off"
            :placeholder="platform.example"
            :aria-invalid="Boolean(errorOf(platform.id))"
            :aria-describedby="errorOf(platform.id) ? `site-${platform.id}-error` : undefined"
            @input="clearError(platform.id)"
          >
          <p v-if="errorOf(platform.id)" :id="`site-${platform.id}-error`" class="ad-error" role="alert">{{ errorOf(platform.id) }}</p>
          <p v-else-if="socialTest(platform.id)" class="ad-hint">
            <a :href="socialTest(platform.id)" target="_blank" rel="noopener noreferrer" class="ad-inline-link">Ouvrir la page</a>
          </p>
        </div>
      </section>
      </Transition>

      <p
        v-if="message"
        class="ad-alert"
        :class="message.kind === 'ok' ? 'ad-alert-ok' : 'ad-alert-error'"
        :role="message.kind === 'ok' ? 'status' : 'alert'"
      >
        {{ message.text }}
      </p>

      <div class="ad-hours-actions">
        <template v-if="step === 1">
          <button type="submit" class="ad-btn ad-btn-primary">
            Suivant
            <AdminIcon name="chevron-right" :size="18" />
          </button>
        </template>
        <template v-else>
          <button type="button" class="ad-btn ad-btn-secondary" :disabled="saving" @click="setStep(1)">
            <AdminIcon name="chevron-left" :size="18" />
            Retour
          </button>
          <button type="submit" class="ad-btn ad-btn-primary" :disabled="saving || !dirty">
            {{ saving ? 'Enregistrement…' : 'Enregistrer les infos' }}
          </button>
        </template>
        <button v-if="dirty" type="button" class="ad-btn ad-btn-secondary" :disabled="saving" @click="cancelChanges">
          Annuler les changements
        </button>
        <span v-if="dirty && !saving" class="ad-hint">Modifications non enregistrées.</span>
      </div>
    </form>

    <AdminDeliveryZones v-if="isAdmin && !loading && form" />

    <div v-if="leaveOpen" class="ad-modal-back" @click.self="stay">
      <div class="ad-modal" role="dialog" aria-modal="true" aria-labelledby="ad-leave-title">
        <h2 id="ad-leave-title">Quitter sans enregistrer ?</h2>
        <p>Vos modifications des infos du site ne sont pas enregistrées. Si vous quittez, elles seront perdues.</p>
        <div class="ad-modal-actions">
          <button ref="stayButton" type="button" class="ad-btn ad-btn-secondary" @click="stay">Rester ici</button>
          <button type="button" class="ad-btn ad-btn-danger" @click="leaveAnyway">Quitter sans enregistrer</button>
        </div>
      </div>
    </div>
  </div>
</template>

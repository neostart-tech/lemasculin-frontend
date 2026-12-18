<script setup lang="ts">
import { AdminApiError, useAdminApi } from '~/services/admin-api'
import type { AdminIntegration, IntegrationFormErrors, IntegrationFormValues, IntegrationTestResult } from '~/types/admin'
import {
  integrationChanges,
  integrationFlat,
  integrationFocusTarget,
  integrationTestBody,
  integrationToForm,
  mapIntegrationApiErrors,
  validateIntegrationForm
} from '~/utils/integrations'

definePageMeta({ layout: 'admin' })
useSeoMeta({ title: 'Modifier un service' })

const route = useRoute()
const router = useRouter()
const { can } = useAuth()
const { integrations } = useAdminApi()
const flash = useState<string>('ad-flash', () => '')

const allowed = computed(() => can('integrations'))

const id = computed(() => Number(route.params.id))
const item = ref<AdminIntegration | null>(null)
const form = ref<IntegrationFormValues | null>(null)
const loading = ref(true)
const notFound = ref(false)
const loadError = ref('')
const errors = ref<IntegrationFormErrors>({})
const formError = ref('')
const saving = ref(false)
const testing = ref(false)
const testResult = ref<IntegrationTestResult | null>(null)

const changes = computed(() => (item.value && form.value ? integrationChanges(item.value, form.value) : {}))
const dirty = computed(() => Object.keys(changes.value).length > 0)
const { leaveOpen, stayButton, stay, leaveAnyway, allowLeave } = useLeaveGuard(dirty)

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
    // Pas de route « un seul service » dans la proposition : on le cherche dans la liste.
    const found = (await integrations.list()).find(entry => entry.id === id.value)
    if (!found) {
      notFound.value = true
    } else {
      item.value = found
      form.value = integrationToForm(found)
    }
  } catch (error) {
    loadError.value = error instanceof Error ? error.message : 'Le service ne peut pas être chargé.'
  } finally {
    loading.value = false
  }
}

watch(() => (form.value ? integrationFlat(form.value) : null), (next, previous) => {
  if (!next || !previous) return

  for (const key of Object.keys(errors.value)) {
    if (errors.value[key] && next[key] !== previous[key]) errors.value = { ...errors.value, [key]: undefined }
  }
  if (!Object.values(errors.value).some(Boolean)) formError.value = ''
  testResult.value = null
})

async function focusFirstError() {
  await nextTick()
  if (!form.value) return
  const target = integrationFocusTarget(errors.value, form.value.category)
  if (target) document.querySelector<HTMLElement>(target)?.focus()
}

function showErrors(found: IntegrationFormErrors, message = 'Vérifiez les champs signalés.') {
  errors.value = found
  formError.value = message
  return focusFirstError()
}

async function submit() {
  const current = item.value
  const values = form.value
  if (!current || !values || saving.value || !dirty.value) return
  formError.value = ''
  testResult.value = null

  const found = validateIntegrationForm(values, current.secret_hints)
  if (Object.values(found).some(Boolean)) {
    await showErrors(found)
    return
  }

  saving.value = true
  try {
    await integrations.update(current.id, changes.value)
    flash.value = `Le service « ${values.name.trim()} » est modifié.`
    values.secrets = {}
    allowLeave()
    await router.push(adminPath('/integrations'))
  } catch (error) {
    if (error instanceof AdminApiError && error.status === 422 && Object.keys(error.fieldErrors).length > 0) {
      await showErrors(mapIntegrationApiErrors(error.fieldErrors, values.category), error.message || 'Vérifiez les champs signalés.')
    } else {
      formError.value = error instanceof Error ? error.message : 'Le service n’a pas pu être modifié.'
    }
  } finally {
    saving.value = false
  }
}

async function runTest() {
  const current = item.value
  const values = form.value
  if (!current || !values || testing.value || saving.value) return
  formError.value = ''
  testResult.value = null

  const found = validateIntegrationForm(values, current.secret_hints)
  if (Object.values(found).some(Boolean)) {
    await showErrors(found)
    return
  }

  testing.value = true
  try {
    testResult.value = await integrations.test(integrationTestBody(values, current.id))
    // Le serveur a noté le résultat : on relit la « dernière vérification » (sans toucher à ce qui est en cours de saisie).
    if (!testResult.value.demo) {
      const fresh = (await integrations.list().catch(() => [])).find(entry => entry.id === current.id)
      if (fresh) item.value = { ...current, last_check_at: fresh.last_check_at, last_check_status: fresh.last_check_status, last_check_message: fresh.last_check_message }
    }
  } catch (error) {
    if (error instanceof AdminApiError && error.status === 422 && Object.keys(error.fieldErrors).length > 0) {
      await showErrors(mapIntegrationApiErrors(error.fieldErrors, values.category), error.message || 'Vérifiez les champs signalés.')
    } else {
      formError.value = error instanceof Error ? error.message : 'Le test n’a pas pu être fait.'
    }
  } finally {
    testing.value = false
  }
}

function cancelChanges() {
  if (item.value) {
    form.value = integrationToForm(item.value)
    errors.value = {}
    formError.value = ''
    testResult.value = null
  }
}

onMounted(() => {
  if (allowed.value) void load()
  else loading.value = false
})

// Une clé tapée ne reste pas en mémoire quand on quitte la page.
onBeforeUnmount(() => { if (form.value) form.value.secrets = {} })
</script>

<template>
  <div>
    <NuxtLink :to="adminPath('/integrations')" class="ad-back">
      <AdminIcon name="back" :size="18" />
      Retour à la liste
    </NuxtLink>

    <header class="ad-head">
      <div>
        <p class="ad-eyebrow">Équipe</p>
        <h1 class="ad-title">Modifier le <em>service.</em></h1>
        <p v-if="item" class="ad-lead">{{ item.name }}</p>
      </div>
    </header>

    <div v-if="!allowed" class="ad-card ad-empty">
      <h2>Réservé au super administrateur</h2>
      <NuxtLink :to="adminPath()" class="ad-btn ad-btn-secondary">Retour au tableau de bord</NuxtLink>
    </div>

    <p v-else-if="loading" class="ad-loading">Chargement du service…</p>

    <div v-else-if="loadError" class="ad-card ad-card-pad">
      <p class="ad-alert ad-alert-error" role="alert">{{ loadError }}</p>
      <div><button type="button" class="ad-btn ad-btn-secondary" @click="load">Réessayer</button></div>
    </div>

    <div v-else-if="notFound || !item || !form" class="ad-card ad-empty">
      <h2>Service introuvable</h2>
      <p>Ce service n’existe pas ou a été supprimé.</p>
      <NuxtLink :to="adminPath('/integrations')" class="ad-btn ad-btn-secondary">Retour aux services</NuxtLink>
    </div>

    <form v-else class="ad-int-page" novalidate :aria-busy="saving || testing" @submit.prevent="submit">
      <p v-if="formError" class="ad-alert ad-alert-error" role="alert">{{ formError }}</p>

      <AdminIntegrationForm v-model="form" :errors="errors" :is-new="false" :hints="item.secret_hints" :current="item" />

      <p
        v-if="testResult"
        class="ad-alert"
        :class="testResult.demo ? 'ad-alert-ok' : testResult.ok ? 'ad-alert-ok' : 'ad-alert-error'"
        :role="testResult.ok || testResult.demo ? 'status' : 'alert'"
        data-testid="int-test-result"
      >
        {{ testResult.message }}
      </p>

      <div class="ad-new-actions">
        <button type="submit" class="ad-btn ad-btn-primary" :disabled="saving || testing || !dirty">
          <AdminIcon name="check" :size="18" />
          {{ saving ? 'Enregistrement…' : 'Enregistrer le service' }}
        </button>
        <button type="button" class="ad-btn ad-btn-secondary" :disabled="saving || testing" @click="runTest">
          <AdminIcon name="plug" :size="18" />
          {{ testing ? 'Test en cours…' : 'Tester la connexion' }}
        </button>
        <button v-if="dirty" type="button" class="ad-btn ad-btn-secondary" :disabled="saving" @click="cancelChanges">Annuler les changements</button>
        <NuxtLink v-else :to="adminPath('/integrations')" class="ad-btn ad-btn-secondary">Annuler</NuxtLink>
      </div>
    </form>

    <div v-if="leaveOpen" class="ad-modal-back" @click.self="stay">
      <div class="ad-modal" role="dialog" aria-modal="true" aria-labelledby="ad-leave-title">
        <h2 id="ad-leave-title">Quitter sans enregistrer ?</h2>
        <p>Vos changements ne sont pas enregistrés. Si vous quittez, ils seront perdus.</p>
        <div class="ad-modal-actions">
          <button ref="stayButton" type="button" class="ad-btn ad-btn-secondary" @click="stay">Rester ici</button>
          <button type="button" class="ad-btn ad-btn-danger" @click="leaveAnyway">Quitter sans enregistrer</button>
        </div>
      </div>
    </div>
  </div>
</template>

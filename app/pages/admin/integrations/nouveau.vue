<script setup lang="ts">
import { AdminApiError, useAdminApi } from '~/services/admin-api'
import type { IntegrationFormErrors, IntegrationTestResult } from '~/types/admin'
import {
  blankIntegration,
  integrationFlat,
  integrationFocusTarget,
  integrationTestBody,
  mapIntegrationApiErrors,
  validateIntegrationForm
} from '~/utils/integrations'

definePageMeta({ layout: 'admin' })
useSeoMeta({ title: 'Ajouter un service' })

const router = useRouter()
const { can } = useAuth()
const { integrations } = useAdminApi()
const flash = useState<string>('ad-flash', () => '')

// Super administrateur seulement. La vraie protection reste côté API (403).
const allowed = computed(() => can('integrations'))

const form = ref(blankIntegration('sms'))
const initial = JSON.stringify(form.value)
const errors = ref<IntegrationFormErrors>({})
const formError = ref('')
const saving = ref(false)
const testing = ref(false)
const testResult = ref<IntegrationTestResult | null>(null)

const dirty = computed(() => JSON.stringify(form.value) !== initial)
const { leaveOpen, stayButton, stay, leaveAnyway, allowLeave } = useLeaveGuard(dirty)

// Une erreur disparaît dès que son champ est modifié ; un résultat de test devient caduc dès qu'on change quoi que ce soit.
watch(() => integrationFlat(form.value), (next, previous) => {
  for (const key of Object.keys(errors.value)) {
    if (errors.value[key] && next[key] !== previous[key]) errors.value = { ...errors.value, [key]: undefined }
  }
  if (!Object.values(errors.value).some(Boolean)) formError.value = ''
  testResult.value = null
})

async function focusFirstError() {
  await nextTick()
  const target = integrationFocusTarget(errors.value, form.value.category)
  if (target) document.querySelector<HTMLElement>(target)?.focus()
}

function showErrors(found: IntegrationFormErrors, message = 'Vérifiez les champs signalés.') {
  errors.value = found
  formError.value = message
  return focusFirstError()
}

async function submit() {
  if (saving.value) return
  formError.value = ''
  testResult.value = null

  const found = validateIntegrationForm(form.value)
  if (Object.values(found).some(Boolean)) {
    await showErrors(found)
    return
  }

  saving.value = true
  try {
    await integrations.create(form.value)
    flash.value = `Le service « ${form.value.name.trim()} » est enregistré.`
    // Les clés saisies ne restent nulle part une fois parties.
    form.value.secrets = {}
    allowLeave()
    await router.push(adminPath('/integrations'))
  } catch (error) {
    if (error instanceof AdminApiError && error.status === 422 && Object.keys(error.fieldErrors).length > 0) {
      await showErrors(mapIntegrationApiErrors(error.fieldErrors, form.value.category), error.message || 'Vérifiez les champs signalés.')
    } else {
      formError.value = error instanceof Error ? error.message : 'Le service n’a pas pu être enregistré.'
    }
  } finally {
    saving.value = false
  }
}

async function runTest() {
  if (testing.value || saving.value) return
  formError.value = ''
  testResult.value = null

  const found = validateIntegrationForm(form.value)
  if (Object.values(found).some(Boolean)) {
    await showErrors(found)
    return
  }

  testing.value = true
  try {
    testResult.value = await integrations.test(integrationTestBody(form.value))
  } catch (error) {
    if (error instanceof AdminApiError && error.status === 422 && Object.keys(error.fieldErrors).length > 0) {
      await showErrors(mapIntegrationApiErrors(error.fieldErrors, form.value.category), error.message || 'Vérifiez les champs signalés.')
    } else {
      formError.value = error instanceof Error ? error.message : 'Le test n’a pas pu être fait.'
    }
  } finally {
    testing.value = false
  }
}

// Une clé tapée ne reste pas en mémoire quand on quitte la page.
onBeforeUnmount(() => { form.value.secrets = {} })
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
        <h1 class="ad-title">Ajouter un service <em>externe.</em></h1>
      </div>
    </header>

    <div v-if="!allowed" class="ad-card ad-empty">
      <h2>Réservé au super administrateur</h2>
      <NuxtLink :to="adminPath()" class="ad-btn ad-btn-secondary">Retour au tableau de bord</NuxtLink>
    </div>

    <form v-else class="ad-int-page" novalidate :aria-busy="saving || testing" @submit.prevent="submit">
      <p v-if="formError" class="ad-alert ad-alert-error" role="alert">{{ formError }}</p>

      <AdminIntegrationForm v-model="form" :errors="errors" is-new />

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
        <button type="submit" class="ad-btn ad-btn-primary" :disabled="saving || testing">
          <AdminIcon name="check" :size="18" />
          {{ saving ? 'Enregistrement…' : 'Enregistrer le service' }}
        </button>
        <button type="button" class="ad-btn ad-btn-secondary" :disabled="saving || testing" @click="runTest">
          <AdminIcon name="plug" :size="18" />
          {{ testing ? 'Test en cours…' : 'Tester la connexion' }}
        </button>
        <NuxtLink :to="adminPath('/integrations')" class="ad-btn ad-btn-secondary">Annuler</NuxtLink>
      </div>
    </form>

    <div v-if="leaveOpen" class="ad-modal-back" @click.self="stay">
      <div class="ad-modal" role="dialog" aria-modal="true" aria-labelledby="ad-leave-title">
        <h2 id="ad-leave-title">Quitter sans enregistrer ?</h2>
        <p>Ce service n’est pas encore enregistré. Si vous quittez, ce que vous avez écrit sera perdu.</p>
        <div class="ad-modal-actions">
          <button ref="stayButton" type="button" class="ad-btn ad-btn-secondary" @click="stay">Rester ici</button>
          <button type="button" class="ad-btn ad-btn-danger" @click="leaveAnyway">Quitter sans enregistrer</button>
        </div>
      </div>
    </div>
  </div>
</template>

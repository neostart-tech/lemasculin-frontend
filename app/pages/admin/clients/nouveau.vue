<script setup lang="ts">
import { AdminApiError, useAdminApi } from '~/services/admin-api'
import type { AdminClientInput, ClientFormErrors, ClientReferrer } from '~/types/admin'
import { mapClientApiErrors, validateClientForm } from '~/utils/clients'

definePageMeta({ layout: 'admin' })
useSeoMeta({ title: 'Nouveau client' })

const router = useRouter()
const { clients } = useAdminApi()
const flash = useState<string>('ad-flash', () => '')

const form = ref<AdminClientInput>({ name: '', phone: '', note: '' })
const referrer = ref<ClientReferrer | null>(null)
const errors = ref<ClientFormErrors>({})
const formError = ref('')
const saving = ref(false)

const dirty = computed(() => Boolean(form.value.name.trim() || form.value.phone.trim() || form.value.note.trim() || referrer.value))
const { leaveOpen, stayButton, stay, leaveAnyway, allowLeave } = useLeaveGuard(dirty)

// Une erreur disparaît dès que le champ est modifié (elle revient à l'envoi s'il est toujours incorrect).
for (const key of ['name', 'phone', 'note'] as const) {
  watch(() => form.value[key], () => {
    if (errors.value[key]) errors.value = { ...errors.value, [key]: undefined }
    if (!Object.values(errors.value).some(Boolean)) formError.value = ''
  })
}

watch(referrer, () => {
  if (errors.value.referrer_id) errors.value = { ...errors.value, referrer_id: undefined }
})

const FOCUS_ORDER: { key: keyof ClientFormErrors; id: string }[] = [
  { key: 'name', id: 'c-name' },
  { key: 'phone', id: 'c-phone' },
  { key: 'note', id: 'c-note' },
  { key: 'referrer_id', id: 'c-referrer' }
]

async function focusFirstError() {
  await nextTick()
  const first = FOCUS_ORDER.find(entry => errors.value[entry.key])
  if (first) document.getElementById(first.id)?.focus()
}

async function submit() {
  if (saving.value) return
  formError.value = ''

  errors.value = validateClientForm(form.value)
  if (Object.values(errors.value).some(Boolean)) {
    formError.value = 'Vérifiez les champs signalés.'
    await focusFirstError()
    return
  }

  saving.value = true
  try {
    const created = await clients.create({ ...form.value, referrer_id: referrer.value?.id ?? null })
    flash.value = `La fiche de ${created.name} est créée.`
    allowLeave()
    await router.push(adminPath('/clients'))
  } catch (error) {
    if (error instanceof AdminApiError && error.status === 422 && Object.keys(error.fieldErrors).length > 0) {
      errors.value = mapClientApiErrors(error.fieldErrors)
      formError.value = error.message || 'Vérifiez les champs signalés.'
      await focusFirstError()
    } else {
      formError.value = errorText(error, 'La fiche n’a pas pu être créée.')
    }
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div>
    <NuxtLink :to="adminPath('/clients')" class="ad-back">
      <AdminIcon name="back" :size="18" />
      Tous les clients
    </NuxtLink>

    <header class="ad-head">
      <div>
        <p class="ad-eyebrow">Au quotidien</p>
        <h1 class="ad-title">Nouveau <em>client.</em></h1>
        <p class="ad-lead">Son nom et son numéro suffisent. Le badge se calcule tout seul avec ses passages.</p>
      </div>
    </header>

    <form class="ad-new" novalidate :aria-busy="saving" @submit.prevent="submit">
      <p v-if="formError" class="ad-alert ad-alert-error" role="alert">{{ formError }}</p>

      <AdminClientForm v-model="form" :errors="errors">
        <AdminReferrerPicker v-model="referrer" input-id="c-referrer" :error="errors.referrer_id" />
      </AdminClientForm>

      <div class="ad-new-actions">
        <button type="submit" class="ad-btn ad-btn-primary" :disabled="saving">
          {{ saving ? 'Création…' : 'Créer la fiche' }}
        </button>
        <NuxtLink :to="adminPath('/clients')" class="ad-btn ad-btn-secondary">Annuler</NuxtLink>
      </div>
    </form>

    <div v-if="leaveOpen" class="ad-modal-back" @click.self="stay">
      <div class="ad-modal" role="dialog" aria-modal="true" aria-labelledby="ad-leave-title">
        <h2 id="ad-leave-title">Quitter sans enregistrer ?</h2>
        <p>Cette fiche n’est pas encore créée. Si vous quittez, ce que vous avez écrit sera perdu.</p>
        <div class="ad-modal-actions">
          <button ref="stayButton" type="button" class="ad-btn ad-btn-secondary" @click="stay">Rester ici</button>
          <button type="button" class="ad-btn ad-btn-danger" @click="leaveAnyway">Quitter sans enregistrer</button>
        </div>
      </div>
    </div>
  </div>
</template>

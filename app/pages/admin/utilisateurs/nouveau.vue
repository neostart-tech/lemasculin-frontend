<script setup lang="ts">
import { AdminApiError, useAdminApi } from '~/services/admin-api'
import type { UserFormErrors, UserFormValues } from '~/types/admin'
import { mapUserApiErrors, validateUserForm } from '~/utils/users'

definePageMeta({ layout: 'admin' })
useSeoMeta({ title: 'Nouveau compte' })

const router = useRouter()
const { user } = useAuth()
const { users } = useAdminApi()
const flash = useState<string>('ad-flash', () => '')

const { can } = useAuth()
const isAdmin = computed(() => user.value?.role === 'admin' && can('users'))

const form = ref<UserFormValues>({ name: '', email: '', role: 'employee', role_id: null, job_title: '', service_ids: [], password: '' })
const errors = ref<UserFormErrors>({})
const formError = ref('')
const saving = ref(false)

const dirty = computed(() => Boolean(form.value.name.trim() || form.value.email.trim() || form.value.password || form.value.role !== 'employee' || form.value.job_title.trim() || form.value.service_ids.length))
const { leaveOpen, stayButton, stay, leaveAnyway, allowLeave } = useLeaveGuard(dirty)

// Une erreur disparaît dès que le champ est modifié (elle revient à l'envoi s'il est toujours incorrect).
for (const key of ['name', 'email', 'role', 'role_id', 'job_title', 'service_ids', 'password'] as const) {
  watch(() => form.value[key], () => {
    if (errors.value[key]) errors.value = { ...errors.value, [key]: undefined }
    if (!Object.values(errors.value).some(Boolean)) formError.value = ''
  })
}

const FOCUS_ORDER: { key: keyof UserFormErrors; id: string }[] = [
  { key: 'name', id: 'u-name' },
  { key: 'email', id: 'u-email' },
  { key: 'role', id: 'u-role' },
  { key: 'role_id', id: 'u-role' },
  { key: 'job_title', id: 'u-job' },
  { key: 'password', id: 'u-password' }
]

async function focusFirstError() {
  await nextTick()
  const first = FOCUS_ORDER.find(entry => errors.value[entry.key])
  if (first) document.getElementById(first.id)?.focus()
}

async function submit() {
  if (saving.value) return
  formError.value = ''

  errors.value = validateUserForm(form.value, true)
  if (Object.values(errors.value).some(Boolean)) {
    formError.value = 'Vérifiez les champs signalés.'
    await focusFirstError()
    return
  }

  saving.value = true
  try {
    const value = form.value
    await users.create({ name: value.name, email: value.email, role: value.role, role_id: value.role_id, job_title: value.job_title, service_ids: value.service_ids, password: value.password })
    flash.value = `Le compte de ${value.name.trim()} est créé.`
    allowLeave()
    await router.push(adminPath('/utilisateurs'))
  } catch (error) {
    if (error instanceof AdminApiError && error.status === 422 && Object.keys(error.fieldErrors).length > 0) {
      errors.value = mapUserApiErrors(error.fieldErrors)
      formError.value = error.message || 'Vérifiez les champs signalés.'
      await focusFirstError()
    } else {
      formError.value = error instanceof Error ? error.message : 'Le compte n’a pas pu être créé.'
    }
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div>
    <NuxtLink :to="adminPath('/utilisateurs')" class="ad-back">
      <AdminIcon name="back" :size="18" />
      Tous les comptes
    </NuxtLink>

    <header class="ad-head">
      <div>
        <p class="ad-eyebrow">Équipe</p>
        <h1 class="ad-title">Nouveau <em>compte.</em></h1>
        <p class="ad-lead">La personne se connecte avec son e-mail et ce mot de passe.</p>
      </div>
    </header>

    <div v-if="!isAdmin" class="ad-card ad-empty">
      <h2>Réservé au gérant</h2>
      <p>Seul le gérant peut créer des comptes.</p>
      <NuxtLink :to="adminPath()" class="ad-btn ad-btn-secondary">Retour au tableau de bord</NuxtLink>
    </div>

    <form v-else class="ad-new" novalidate :aria-busy="saving" @submit.prevent="submit">
      <p v-if="formError" class="ad-alert ad-alert-error" role="alert">{{ formError }}</p>

      <AdminUserForm v-model="form" :errors="errors" is-new />

      <div class="ad-new-actions">
        <button type="submit" class="ad-btn ad-btn-primary" :disabled="saving">
          {{ saving ? 'Création…' : 'Créer le compte' }}
        </button>
        <NuxtLink :to="adminPath('/utilisateurs')" class="ad-btn ad-btn-secondary">Annuler</NuxtLink>
      </div>
    </form>

    <div v-if="leaveOpen" class="ad-modal-back" @click.self="stay">
      <div class="ad-modal" role="dialog" aria-modal="true" aria-labelledby="ad-leave-title">
        <h2 id="ad-leave-title">Quitter sans enregistrer ?</h2>
        <p>Ce compte n’est pas encore créé. Si vous quittez, ce que vous avez écrit sera perdu.</p>
        <div class="ad-modal-actions">
          <button ref="stayButton" type="button" class="ad-btn ad-btn-secondary" @click="stay">Rester ici</button>
          <button type="button" class="ad-btn ad-btn-danger" @click="leaveAnyway">Quitter sans enregistrer</button>
        </div>
      </div>
    </div>
  </div>
</template>

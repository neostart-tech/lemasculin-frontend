<script setup lang="ts">
import { AdminApiError, useAdminApi } from '~/services/admin-api'
import type { AdminUser, AdminUserInput, UserFormErrors, UserFormValues } from '~/types/admin'
import { mapUserApiErrors, sameEmail, userRoleName, validateUserForm } from '~/utils/users'

definePageMeta({ layout: 'admin' })
useSeoMeta({ title: 'Modifier un compte' })

const route = useRoute()
const router = useRouter()
const { user } = useAuth()
const { users } = useAdminApi()

const { can } = useAuth()
const isAdmin = computed(() => user.value?.role === 'admin' && can('users'))
const flash = useState<string>('ad-flash', () => '')

const id = computed(() => Number(route.params.id))
const account = ref<AdminUser | null>(null)
const form = ref<UserFormValues | null>(null)
const loading = ref(true)
const notFound = ref(false)
const loadError = ref('')
const errors = ref<UserFormErrors>({})
const formError = ref('')
const saving = ref(false)

/** C'est le compte de la personne connecté. */
const isSelf = computed(() => {
  const me = user.value
  const current = account.value
  if (!me || !current) return false
  return (me.id > 0 && current.id === me.id) || sameEmail(current.email, me.email)
})

function toForm(source: AdminUser): UserFormValues {
  return { name: source.name, email: source.email, role: source.role, role_id: source.role_id ?? null, job_title: source.job_title, service_ids: [...source.service_ids], password: '' }
}

/** Ce qui a changé depuis l'ouverture de la page (seulement cela est envoyé). */
const changes = computed<(keyof UserFormValues)[]>(() => {
  const current = account.value
  const value = form.value
  if (!current || !value) return []

  const changed: (keyof UserFormValues)[] = []
  if (value.name.trim() !== current.name) changed.push('name')
  if (value.email.trim() !== current.email) changed.push('email')
  if (value.role_id !== (current.role_id ?? null)) changed.push('role_id')
  if (value.job_title.trim() !== current.job_title) changed.push('job_title')
  if ([...value.service_ids].sort().join(',') !== [...current.service_ids].sort().join(',')) changed.push('service_ids')
  if (value.password) changed.push('password')
  return changed
})
const dirty = computed(() => changes.value.length > 0)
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
    // Le contrat n'a pas de route « un seul compte » : on le cherche dans la liste.
    const found = (await users.list()).find(item => item.id === id.value)
    if (!found) {
      notFound.value = true
    } else {
      account.value = found
      form.value = toForm(found)
    }
  } catch (error) {
    loadError.value = error instanceof Error ? error.message : 'Le compte ne peut pas être chargé.'
  } finally {
    loading.value = false
  }
}

// Une erreur disparaît dès que le champ est modifié.
for (const key of ['name', 'email', 'role', 'role_id', 'job_title', 'service_ids', 'password'] as const) {
  watch(() => form.value?.[key], () => {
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
  const current = account.value
  const value = form.value
  if (!current || !value || saving.value) return
  formError.value = ''

  errors.value = validateUserForm(value, false)
  if (Object.values(errors.value).some(Boolean)) {
    formError.value = 'Vérifiez les champs signalés.'
    await focusFirstError()
    return
  }

  // Seulement ce qui change.
  const patch: Partial<AdminUserInput> = {}
  if (changes.value.includes('name')) patch.name = value.name
  if (changes.value.includes('email')) patch.email = value.email
  if (changes.value.includes('role_id')) {
    patch.role_id = value.role_id
    patch.role = value.role
  }
  if (changes.value.includes('job_title')) patch.job_title = value.job_title
  if (changes.value.includes('service_ids')) patch.service_ids = value.service_ids
  if (changes.value.includes('password')) patch.password = value.password

  saving.value = true
  try {
    await users.update(current.id, patch)
    flash.value = `Le compte de ${value.name.trim()} est modifié.`
    allowLeave()
    await router.push(adminPath('/utilisateurs'))
  } catch (error) {
    if (error instanceof AdminApiError && error.status === 422 && Object.keys(error.fieldErrors).length > 0) {
      errors.value = mapUserApiErrors(error.fieldErrors)
      formError.value = error.message || 'Vérifiez les champs signalés.'
      await focusFirstError()
    } else {
      formError.value = error instanceof Error ? error.message : 'Le compte n’a pas pu être modifié.'
    }
  } finally {
    saving.value = false
  }
}

function cancelChanges() {
  if (account.value) {
    form.value = toForm(account.value)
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
  nextTick(() => document.getElementById('u-remove')?.focus())
}

async function doRemove() {
  const current = account.value
  if (!current || saving.value) return

  saving.value = true
  confirmRemove.value = false
  try {
    await users.remove(current.id)
    flash.value = `Le compte de ${current.name} est supprimé.`
    allowLeave()
    await router.push(adminPath('/utilisateurs'))
  } catch (error) {
    formError.value = error instanceof Error ? error.message : 'Le compte n’a pas pu être supprimé.'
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
    <NuxtLink :to="adminPath('/utilisateurs')" class="ad-back">
      <AdminIcon name="back" :size="18" />
      Tous les comptes
    </NuxtLink>

    <header class="ad-head">
      <div>
        <p class="ad-eyebrow">Équipe</p>
        <h1 class="ad-title">Modifier le <em>compte.</em></h1>
        <p v-if="account" class="ad-lead">{{ account.name }}</p>
      </div>
    </header>

    <div v-if="!isAdmin" class="ad-card ad-empty">
      <h2>Réservé au gérant</h2>
      <p>Seul le gérant peut modifier les comptes.</p>
      <NuxtLink :to="adminPath()" class="ad-btn ad-btn-secondary">Retour au tableau de bord</NuxtLink>
    </div>

    <p v-else-if="loading" class="ad-loading">Chargement du compte…</p>

    <div v-else-if="loadError" class="ad-card ad-card-pad">
      <p class="ad-alert ad-alert-error" role="alert">{{ loadError }}</p>
      <div><button type="button" class="ad-btn ad-btn-secondary" @click="load">Réessayer</button></div>
    </div>

    <div v-else-if="notFound || !account || !form" class="ad-card ad-empty">
      <h2>Compte introuvable</h2>
      <p>Ce compte n’existe pas ou a été supprimé.</p>
      <NuxtLink :to="adminPath('/utilisateurs')" class="ad-btn ad-btn-secondary">Retour aux comptes</NuxtLink>
    </div>

    <form v-else class="ad-new" novalidate :aria-busy="saving" @submit.prevent="submit">
      <p v-if="formError" class="ad-alert ad-alert-error" role="alert">{{ formError }}</p>

      <AdminUserForm
        v-model="form"
        :errors="errors"
        :is-new="false"
        :is-self="isSelf"
        :target-is-super-admin="account.is_super_admin === true"
        :current-role-name="userRoleName(account)"
      />

      <div class="ad-new-actions">
        <button type="submit" class="ad-btn ad-btn-primary" :disabled="saving || !dirty">
          {{ saving ? 'Enregistrement…' : 'Enregistrer' }}
        </button>
        <button v-if="dirty" type="button" class="ad-btn ad-btn-secondary" :disabled="saving" @click="cancelChanges">Annuler les changements</button>
        <NuxtLink v-else :to="adminPath('/utilisateurs')" class="ad-btn ad-btn-secondary">Retour</NuxtLink>
        <button v-if="!isSelf && !account.is_super_admin" id="u-remove" type="button" class="ad-btn ad-btn-danger ad-push" :disabled="saving" @click="askRemove">
          <AdminIcon name="trash" :size="18" />
          Supprimer
        </button>
      </div>
    </form>

    <div v-if="confirmRemove && account" class="ad-modal-back" @click.self="closeRemove">
      <div class="ad-modal" role="dialog" aria-modal="true" aria-labelledby="ad-remove-title">
        <h2 id="ad-remove-title">Supprimer ce compte ?</h2>
        <p>{{ account.name }} ne pourra plus se connecter. Cette action est définitive.</p>
        <div class="ad-modal-actions">
          <button ref="keepButton" type="button" class="ad-btn ad-btn-secondary" @click="closeRemove">Garder le compte</button>
          <button type="button" class="ad-btn ad-btn-danger" @click="doRemove">Supprimer</button>
        </div>
      </div>
    </div>

    <div v-if="leaveOpen" class="ad-modal-back" @click.self="stay">
      <div class="ad-modal" role="dialog" aria-modal="true" aria-labelledby="ad-leave-title">
        <h2 id="ad-leave-title">Quitter sans enregistrer ?</h2>
        <p>Vos modifications de ce compte ne sont pas enregistrées. Si vous quittez, elles seront perdues.</p>
        <div class="ad-modal-actions">
          <button ref="stayButton" type="button" class="ad-btn ad-btn-secondary" @click="stay">Rester ici</button>
          <button type="button" class="ad-btn ad-btn-danger" @click="leaveAnyway">Quitter sans enregistrer</button>
        </div>
      </div>
    </div>
  </div>
</template>
